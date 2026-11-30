using Elegance.Domain.Orders.Enums;

namespace Elegance.Domain.Wallet;

// Single fixed row (Id = 1, seeded via HasData so it always exists). Super Admin edits it through
// AdminWalletService; historical CustomerWalletTransaction rows keep their own
// RewardPercentageSnapshot so a later change here never rewrites what was already earned.
public class WalletSettings
{
    public long Id { get; set; }

    public decimal RewardPercentage { get; set; } = 5.00m;
    public decimal? MinimumEligiblePurchaseAmount { get; set; }
    public decimal? MaximumRewardPerOrder { get; set; }
    public decimal? MaximumRedemptionPercentagePerOrder { get; set; }

    // The order status that unlocks a Pending reward into available balance, and how many days
    // after reaching it the reward is safe to release - mirrors CommissionOptions.ReturnWindowDays
    // exactly, but configurable at runtime instead of fixed in appsettings.
    public OrderStatus RewardTriggerStatus { get; set; } = OrderStatus.Delivered;
    public int ReturnWindowDays { get; set; } = 7;

    public bool IsWalletActive { get; set; } = true;

    public long? UpdatedByAdminUserId { get; set; }
    public DateTime UpdatedAt { get; set; }
}
