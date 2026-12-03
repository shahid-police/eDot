using Elegance.Domain.Wallet;
using Elegance.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Elegance.Infrastructure.Wallet;

// Shared by CheckoutService (reward credit / redemption, inline in the checkout transaction -
// same pattern as PromoterCommission, not behind a service interface), CustomerWalletService
// (customer-facing read), and AdminWalletService (admin adjustments). A wallet is created lazily,
// the first time anything needs one, rather than at registration - most customers never need the
// concept materialized until their first eligible purchase or redemption attempt.
public static class WalletHelpers
{
    public static async Task<CustomerWallet> EnsureWalletAsync(EleganceDbContext dbContext, long customerId, string currency, CancellationToken cancellationToken)
    {
        var wallet = await dbContext.CustomerWallets.FirstOrDefaultAsync(w => w.CustomerId == customerId, cancellationToken);
        if (wallet is not null)
        {
            return wallet;
        }

        var now = DateTime.UtcNow;
        wallet = new CustomerWallet
        {
            CustomerId = customerId,
            Currency = currency,
            Status = WalletStatus.Active,
            CreatedAt = now,
            UpdatedAt = now,
        };
        dbContext.CustomerWallets.Add(wallet);
        await dbContext.SaveChangesAsync(cancellationToken);
        return wallet;
    }

    public static async Task<WalletSettings> GetSettingsAsync(EleganceDbContext dbContext, CancellationToken cancellationToken) =>
        await dbContext.WalletSettings.FirstOrDefaultAsync(cancellationToken)
            ?? new WalletSettings { Id = 1, UpdatedAt = DateTime.UtcNow };

    public static string NewTransactionReference(string prefix) => $"{prefix}-{Guid.NewGuid():N}";

    // Promotes a single Pending wallet transaction (currently only ever a PurchaseRewardCredit) to
    // Completed, applying its Amount onto the wallet's cached AvailableBalance/TotalCredited under
    // the wallet's optimistic-concurrency Version. Shared by WalletRewardWorker (the normal
    // Delivered+ReturnWindowDays path) and CheckoutService.AcknowledgeDeliveryAsync (the customer's
    // own early-release confirmation), so both paths apply the exact same concurrency-safe credit
    // logic instead of each re-implementing it.
    public static async Task PromotePendingTransactionAsync(
        EleganceDbContext dbContext, long transactionId, long walletId, decimal amount, DateTime now, CancellationToken cancellationToken)
    {
        for (var attempt = 0; attempt < 2; attempt++)
        {
            var wallet = await dbContext.CustomerWallets.FirstOrDefaultAsync(w => w.Id == walletId, cancellationToken);
            var transaction = await dbContext.CustomerWalletTransactions.FirstOrDefaultAsync(t => t.Id == transactionId, cancellationToken);
            if (wallet is null || transaction is null || transaction.Status != WalletTransactionStatus.Pending)
            {
                return;
            }

            var before = wallet.AvailableBalance;
            var after = before + amount;
            wallet.AvailableBalance = after;
            wallet.TotalCredited += amount;
            wallet.Version++;
            wallet.UpdatedAt = now;

            transaction.Status = WalletTransactionStatus.Completed;
            transaction.BalanceBefore = before;
            transaction.BalanceAfter = after;

            try
            {
                await dbContext.SaveChangesAsync(cancellationToken);
                return;
            }
            catch (DbUpdateConcurrencyException) when (attempt == 0)
            {
                dbContext.ChangeTracker.Clear();
            }
        }
    }
}
