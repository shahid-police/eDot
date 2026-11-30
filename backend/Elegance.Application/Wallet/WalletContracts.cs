using Elegance.Application.Admin;
using Elegance.Application.Common;

namespace Elegance.Application.Wallet;

public class CustomerWalletDto
{
    public required decimal AvailableBalance { get; set; }
    public required decimal TotalCredited { get; set; }
    public required decimal TotalRedeemed { get; set; }
    public required string Currency { get; set; }
    public required string Status { get; set; }
    public required decimal RewardPercentage { get; set; }
}

public class WalletTransactionDto
{
    public required long Id { get; set; }
    public required string TransactionReference { get; set; }
    public required string TransactionType { get; set; }
    public required decimal Amount { get; set; }
    public required decimal BalanceBefore { get; set; }
    public required decimal BalanceAfter { get; set; }
    public long? RelatedOrderId { get; set; }
    public string? RelatedOrderNumber { get; set; }
    public required string Description { get; set; }
    public required string Status { get; set; }
    public required DateTime CreatedAt { get; set; }
}

public interface ICustomerWalletService
{
    Task<CustomerWalletDto> GetWalletAsync(long customerId, CancellationToken cancellationToken = default);
    Task<PagedResult<WalletTransactionDto>> ListTransactionsAsync(long customerId, int page, int pageSize, CancellationToken cancellationToken = default);
}

public class WalletSettingsDto
{
    public required decimal RewardPercentage { get; set; }
    public decimal? MinimumEligiblePurchaseAmount { get; set; }
    public decimal? MaximumRewardPerOrder { get; set; }
    public decimal? MaximumRedemptionPercentagePerOrder { get; set; }
    public required string RewardTriggerStatus { get; set; }
    public required int ReturnWindowDays { get; set; }
    public required bool IsWalletActive { get; set; }
    public required DateTime UpdatedAt { get; set; }
}

public class UpdateWalletSettingsRequest
{
    public required decimal RewardPercentage { get; set; }
    public decimal? MinimumEligiblePurchaseAmount { get; set; }
    public decimal? MaximumRewardPerOrder { get; set; }
    public decimal? MaximumRedemptionPercentagePerOrder { get; set; }
    public required int ReturnWindowDays { get; set; }
    public required bool IsWalletActive { get; set; }
}

public class AdminWalletQuery
{
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 25;
    public string? Search { get; set; }
}

public class AdminWalletBalanceDto
{
    public required long CustomerId { get; set; }
    public required string CustomerEmail { get; set; }
    public required string CustomerName { get; set; }
    public required decimal AvailableBalance { get; set; }
    public required decimal TotalCredited { get; set; }
    public required decimal TotalRedeemed { get; set; }
    public required string Status { get; set; }
}

public class AdminWalletAdjustmentRequest
{
    public required decimal Amount { get; set; }
    public required string Reason { get; set; }
}

public class WalletLiabilityReportDto
{
    public required decimal TotalOutstandingBalance { get; set; }
    public required int WalletCount { get; set; }
    public required decimal TotalEverCredited { get; set; }
    public required decimal TotalEverRedeemed { get; set; }
}

public interface IAdminWalletService
{
    Task<WalletSettingsDto> GetSettingsAsync(CancellationToken cancellationToken = default);
    Task<WalletSettingsDto> UpdateSettingsAsync(AdminActor actor, UpdateWalletSettingsRequest request, CancellationToken cancellationToken = default);
    Task<PagedResult<AdminWalletBalanceDto>> ListWalletsAsync(AdminWalletQuery query, CancellationToken cancellationToken = default);
    Task<AdminWalletBalanceDto> GetWalletAsync(long customerId, CancellationToken cancellationToken = default);
    Task<AdminWalletBalanceDto> CreditWalletAsync(AdminActor actor, long customerId, AdminWalletAdjustmentRequest request, CancellationToken cancellationToken = default);
    Task<AdminWalletBalanceDto> DebitWalletAsync(AdminActor actor, long customerId, AdminWalletAdjustmentRequest request, CancellationToken cancellationToken = default);
    Task<WalletLiabilityReportDto> GetLiabilityReportAsync(CancellationToken cancellationToken = default);
}
