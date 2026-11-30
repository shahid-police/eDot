using Elegance.Application.Admin;
using Elegance.Application.Common;
using Elegance.Application.Wallet;
using Elegance.Domain.Wallet;
using Elegance.Infrastructure.Admin;
using Elegance.Infrastructure.Checkout;
using Elegance.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Elegance.Infrastructure.Wallet;

public class AdminWalletService(EleganceDbContext dbContext, IAuditLogService auditLog, IOptions<CheckoutOptions> checkoutOptions) : IAdminWalletService
{
    public async Task<WalletSettingsDto> GetSettingsAsync(CancellationToken cancellationToken = default)
    {
        var settings = await WalletHelpers.GetSettingsAsync(dbContext, cancellationToken);
        return ToDto(settings);
    }

    public async Task<WalletSettingsDto> UpdateSettingsAsync(AdminActor actor, UpdateWalletSettingsRequest request, CancellationToken cancellationToken = default)
    {
        if (request.RewardPercentage < 0 || request.RewardPercentage > 100)
        {
            throw new ApplicationFailure(FailureKind.Validation, "Reward percentage must be between 0 and 100.");
        }
        if (request.ReturnWindowDays < 0)
        {
            throw new ApplicationFailure(FailureKind.Validation, "Return window days cannot be negative.");
        }

        var settings = await dbContext.WalletSettings.FirstOrDefaultAsync(cancellationToken);
        if (settings is null)
        {
            settings = new WalletSettings { Id = 1 };
            dbContext.WalletSettings.Add(settings);
        }

        settings.RewardPercentage = request.RewardPercentage;
        settings.MinimumEligiblePurchaseAmount = request.MinimumEligiblePurchaseAmount;
        settings.MaximumRewardPerOrder = request.MaximumRewardPerOrder;
        settings.MaximumRedemptionPercentagePerOrder = request.MaximumRedemptionPercentagePerOrder;
        settings.ReturnWindowDays = request.ReturnWindowDays;
        settings.IsWalletActive = request.IsWalletActive;
        settings.UpdatedByAdminUserId = actor.Id;
        settings.UpdatedAt = DateTime.UtcNow;
        await dbContext.SaveChangesAsync(cancellationToken);

        await auditLog.RecordAsync(actor, "wallet.settings.update", "WalletSettings", "1",
            $"Set reward rate to {settings.RewardPercentage}%, active={settings.IsWalletActive}", cancellationToken);

        return ToDto(settings);
    }

    public async Task<PagedResult<AdminWalletBalanceDto>> ListWalletsAsync(AdminWalletQuery query, CancellationToken cancellationToken = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var wallets = dbContext.CustomerWallets.AsNoTracking()
            .Where(w => w.AvailableBalance != 0 || w.TotalCredited != 0 || w.TotalRedeemed != 0)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            wallets = wallets.Where(w => w.Customer.Email.Contains(term) || w.Customer.FirstName.Contains(term) || w.Customer.LastName.Contains(term));
        }

        var total = await wallets.CountAsync(cancellationToken);
        var rows = await wallets
            .OrderByDescending(w => w.AvailableBalance)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(w => new
            {
                w.CustomerId,
                w.Customer.Email,
                w.Customer.FirstName,
                w.Customer.LastName,
                w.AvailableBalance,
                w.TotalCredited,
                w.TotalRedeemed,
                w.Status,
            })
            .ToListAsync(cancellationToken);

        var items = rows.Select(w => new AdminWalletBalanceDto
        {
            CustomerId = w.CustomerId,
            CustomerEmail = w.Email,
            CustomerName = $"{w.FirstName} {w.LastName}".Trim(),
            AvailableBalance = w.AvailableBalance,
            TotalCredited = w.TotalCredited,
            TotalRedeemed = w.TotalRedeemed,
            Status = w.Status.ToString(),
        }).ToList();

        return new PagedResult<AdminWalletBalanceDto> { Items = items, Page = page, PageSize = pageSize, TotalCount = total };
    }

    public async Task<AdminWalletBalanceDto> GetWalletAsync(long customerId, CancellationToken cancellationToken = default)
    {
        var customer = await dbContext.Customers.AsNoTracking().FirstOrDefaultAsync(c => c.Id == customerId, cancellationToken)
            ?? throw new ApplicationFailure(FailureKind.NotFound, "The requested customer was not found.");
        var wallet = await dbContext.CustomerWallets.AsNoTracking().FirstOrDefaultAsync(w => w.CustomerId == customerId, cancellationToken);

        return new AdminWalletBalanceDto
        {
            CustomerId = customer.Id,
            CustomerEmail = customer.Email,
            CustomerName = $"{customer.FirstName} {customer.LastName}".Trim(),
            AvailableBalance = wallet?.AvailableBalance ?? 0,
            TotalCredited = wallet?.TotalCredited ?? 0,
            TotalRedeemed = wallet?.TotalRedeemed ?? 0,
            Status = (wallet?.Status ?? WalletStatus.Active).ToString(),
        };
    }

    public Task<AdminWalletBalanceDto> CreditWalletAsync(AdminActor actor, long customerId, AdminWalletAdjustmentRequest request, CancellationToken cancellationToken = default) =>
        AdjustAsync(actor, customerId, request, isCredit: true, cancellationToken);

    public Task<AdminWalletBalanceDto> DebitWalletAsync(AdminActor actor, long customerId, AdminWalletAdjustmentRequest request, CancellationToken cancellationToken = default) =>
        AdjustAsync(actor, customerId, request, isCredit: false, cancellationToken);

    private async Task<AdminWalletBalanceDto> AdjustAsync(AdminActor actor, long customerId, AdminWalletAdjustmentRequest request, bool isCredit, CancellationToken cancellationToken)
    {
        if (request.Amount <= 0)
        {
            throw new ApplicationFailure(FailureKind.Validation, "Enter an amount greater than zero.");
        }
        if (string.IsNullOrWhiteSpace(request.Reason))
        {
            throw new ApplicationFailure(FailureKind.Validation, "Enter a reason for this adjustment.");
        }

        var customerExists = await dbContext.Customers.AnyAsync(c => c.Id == customerId, cancellationToken);
        if (!customerExists)
        {
            throw new ApplicationFailure(FailureKind.NotFound, "The requested customer was not found.");
        }

        // Retried once on an optimistic-concurrency conflict (another request touched the same
        // wallet between read and write) - this is a low-frequency admin action, not a hot path,
        // so a single retry is enough; a genuinely repeated conflict surfaces as a normal 409.
        for (var attempt = 0; attempt < 2; attempt++)
        {
            var wallet = await WalletHelpers.EnsureWalletAsync(dbContext, customerId, checkoutOptions.Value.Currency, cancellationToken);
            var before = wallet.AvailableBalance;

            if (!isCredit && wallet.AvailableBalance < request.Amount)
            {
                throw new ApplicationFailure(FailureKind.Validation, "This customer's wallet balance cannot go negative.");
            }

            var after = isCredit ? before + request.Amount : before - request.Amount;
            wallet.AvailableBalance = after;
            if (isCredit)
            {
                wallet.TotalCredited += request.Amount;
            }
            else
            {
                wallet.TotalRedeemed += request.Amount;
            }
            wallet.Version++;
            wallet.UpdatedAt = DateTime.UtcNow;

            dbContext.CustomerWalletTransactions.Add(new Domain.Wallet.CustomerWalletTransaction
            {
                WalletId = wallet.Id,
                CustomerId = customerId,
                TransactionReference = WalletHelpers.NewTransactionReference(isCredit ? "ADJC" : "ADJD"),
                TransactionType = isCredit ? WalletTransactionType.AdminCreditAdjustment : WalletTransactionType.AdminDebitAdjustment,
                Amount = request.Amount,
                BalanceBefore = before,
                BalanceAfter = after,
                Description = request.Reason.Trim(),
                Status = WalletTransactionStatus.Completed,
                CreatedAt = DateTime.UtcNow,
                CreatedByAdminUserId = actor.Id,
            });

            try
            {
                await dbContext.SaveChangesAsync(cancellationToken);
                await auditLog.RecordAsync(actor, isCredit ? "wallet.admin.credit" : "wallet.admin.debit", "CustomerWallet", customerId.ToString(),
                    $"{(isCredit ? "Credited" : "Debited")} {request.Amount} - {request.Reason.Trim()}", cancellationToken);
                return await GetWalletAsync(customerId, cancellationToken);
            }
            catch (DbUpdateConcurrencyException) when (attempt == 0)
            {
                dbContext.ChangeTracker.Clear();
            }
        }

        throw new ApplicationFailure(FailureKind.Conflict, "This wallet was just changed by someone else. Please try again.");
    }

    public async Task<WalletLiabilityReportDto> GetLiabilityReportAsync(CancellationToken cancellationToken = default)
    {
        var aggregate = await dbContext.CustomerWallets.AsNoTracking()
            .GroupBy(w => 1)
            .Select(g => new
            {
                TotalOutstanding = g.Sum(w => w.AvailableBalance),
                Count = g.Count(),
                TotalCredited = g.Sum(w => w.TotalCredited),
                TotalRedeemed = g.Sum(w => w.TotalRedeemed),
            })
            .FirstOrDefaultAsync(cancellationToken);

        return new WalletLiabilityReportDto
        {
            TotalOutstandingBalance = aggregate?.TotalOutstanding ?? 0,
            WalletCount = aggregate?.Count ?? 0,
            TotalEverCredited = aggregate?.TotalCredited ?? 0,
            TotalEverRedeemed = aggregate?.TotalRedeemed ?? 0,
        };
    }

    private static WalletSettingsDto ToDto(WalletSettings s) => new()
    {
        RewardPercentage = s.RewardPercentage,
        MinimumEligiblePurchaseAmount = s.MinimumEligiblePurchaseAmount,
        MaximumRewardPerOrder = s.MaximumRewardPerOrder,
        MaximumRedemptionPercentagePerOrder = s.MaximumRedemptionPercentagePerOrder,
        RewardTriggerStatus = s.RewardTriggerStatus.ToString(),
        ReturnWindowDays = s.ReturnWindowDays,
        IsWalletActive = s.IsWalletActive,
        UpdatedAt = s.UpdatedAt,
    };
}
