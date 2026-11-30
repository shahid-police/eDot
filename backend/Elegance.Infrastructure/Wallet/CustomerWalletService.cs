using Elegance.Application.Common;
using Elegance.Application.Wallet;
using Elegance.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Elegance.Infrastructure.Wallet;

public class CustomerWalletService(EleganceDbContext dbContext) : ICustomerWalletService
{
    public async Task<CustomerWalletDto> GetWalletAsync(long customerId, CancellationToken cancellationToken = default)
    {
        var wallet = await dbContext.CustomerWallets.AsNoTracking().FirstOrDefaultAsync(w => w.CustomerId == customerId, cancellationToken);
        var settings = await WalletHelpers.GetSettingsAsync(dbContext, cancellationToken);

        if (wallet is null)
        {
            return new CustomerWalletDto
            {
                AvailableBalance = 0,
                TotalCredited = 0,
                TotalRedeemed = 0,
                Currency = "PKR",
                Status = Domain.Wallet.WalletStatus.Active.ToString(),
                RewardPercentage = settings.RewardPercentage,
            };
        }

        return new CustomerWalletDto
        {
            AvailableBalance = wallet.AvailableBalance,
            TotalCredited = wallet.TotalCredited,
            TotalRedeemed = wallet.TotalRedeemed,
            Currency = wallet.Currency,
            Status = wallet.Status.ToString(),
            RewardPercentage = settings.RewardPercentage,
        };
    }

    public async Task<PagedResult<WalletTransactionDto>> ListTransactionsAsync(long customerId, int page, int pageSize, CancellationToken cancellationToken = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = dbContext.CustomerWalletTransactions.AsNoTracking().Where(t => t.CustomerId == customerId);
        var total = await query.CountAsync(cancellationToken);
        var rows = await query
            .OrderByDescending(t => t.CreatedAt)
            .ThenByDescending(t => t.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(t => new
            {
                t.Id,
                t.TransactionReference,
                t.TransactionType,
                t.Amount,
                t.BalanceBefore,
                t.BalanceAfter,
                t.RelatedOrderId,
                RelatedOrderNumber = t.RelatedOrder != null ? t.RelatedOrder.OrderNumber : null,
                t.Description,
                t.Status,
                t.CreatedAt,
            })
            .ToListAsync(cancellationToken);

        var items = rows.Select(t => new WalletTransactionDto
        {
            Id = t.Id,
            TransactionReference = t.TransactionReference,
            TransactionType = t.TransactionType.ToString(),
            Amount = t.Amount,
            BalanceBefore = t.BalanceBefore,
            BalanceAfter = t.BalanceAfter,
            RelatedOrderId = t.RelatedOrderId,
            RelatedOrderNumber = t.RelatedOrderNumber,
            Description = t.Description,
            Status = t.Status.ToString(),
            CreatedAt = t.CreatedAt,
        }).ToList();

        return new PagedResult<WalletTransactionDto> { Items = items, Page = page, PageSize = pageSize, TotalCount = total };
    }
}
