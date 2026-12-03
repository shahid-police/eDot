using Elegance.Domain.Wallet;
using Elegance.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Elegance.Infrastructure.Wallet;

// Sibling of Elegance.Infrastructure.Marketing.PromoterCommissionWorker - same polling
// BackgroundService shape, same "Delivered (or whatever WalletSettings.RewardTriggerStatus says)
// for at least ReturnWindowDays" gate. Unlike the commission worker (a pure bulk
// ExecuteUpdateAsync, since a commission has no second table to touch), promoting a reward also
// has to add its Amount onto the wallet's cached AvailableBalance/TotalCredited, so each eligible
// transaction is applied one at a time with the wallet's optimistic-concurrency Version checked.
public class WalletRewardWorker(
    IServiceScopeFactory scopeFactory, IOptions<WalletWorkerOptions> options, ILogger<WalletRewardWorker> logger) : BackgroundService
{
    private const int BatchSize = 200;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var interval = TimeSpan.FromSeconds(Math.Max(5, options.Value.PollIntervalSeconds));

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = scopeFactory.CreateScope();
                var dbContext = scope.ServiceProvider.GetRequiredService<EleganceDbContext>();
                await PromoteEligibleRewardsAsync(dbContext, stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Wallet reward worker tick failed");
            }

            try
            {
                await Task.Delay(interval, stoppingToken);
            }
            catch (OperationCanceledException)
            {
            }
        }
    }

    // Public so tests can drive one tick deterministically instead of waiting on the real
    // BackgroundService interval.
    public static async Task PromoteEligibleRewardsAsync(EleganceDbContext dbContext, CancellationToken cancellationToken)
    {
        var settings = await WalletHelpers.GetSettingsAsync(dbContext, cancellationToken);
        if (!settings.IsWalletActive)
        {
            return;
        }

        var now = DateTime.UtcNow;
        var windowCutoff = now.AddDays(-settings.ReturnWindowDays);

        var candidates = await dbContext.CustomerWalletTransactions
            .Where(t => t.TransactionType == WalletTransactionType.PurchaseRewardCredit && t.Status == WalletTransactionStatus.Pending)
            .Where(t => t.RelatedOrder != null && t.RelatedOrder.Status == settings.RewardTriggerStatus)
            .OrderBy(t => t.Id)
            .Take(BatchSize)
            .Select(t => new { t.Id, t.WalletId, t.RelatedOrderId, t.Amount })
            .ToListAsync(cancellationToken);

        if (candidates.Count == 0)
        {
            return;
        }

        var orderIds = candidates.Select(c => c.RelatedOrderId!.Value).Distinct().ToList();
        var reachedAtByOrder = await dbContext.OrderStatusHistory
            .Where(h => orderIds.Contains(h.OrderId) && h.Status == settings.RewardTriggerStatus)
            .GroupBy(h => h.OrderId)
            .Select(g => new { OrderId = g.Key, ReachedAt = g.Max(h => h.CreatedAt) })
            .ToDictionaryAsync(x => x.OrderId, x => x.ReachedAt, cancellationToken);

        foreach (var candidate in candidates)
        {
            if (!reachedAtByOrder.TryGetValue(candidate.RelatedOrderId!.Value, out var reachedAt) || reachedAt > windowCutoff)
            {
                continue;
            }

            await WalletHelpers.PromotePendingTransactionAsync(dbContext, candidate.Id, candidate.WalletId, candidate.Amount, now, cancellationToken);
        }
    }
}
