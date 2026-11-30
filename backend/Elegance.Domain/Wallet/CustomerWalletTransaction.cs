using Elegance.Domain.Orders;

namespace Elegance.Domain.Wallet;

public enum WalletTransactionType
{
    PurchaseRewardCredit,
    WalletRedemption,
    RewardReversal,
    RefundAdjustment,
    AdminCreditAdjustment,
    AdminDebitAdjustment,
}

public enum WalletTransactionStatus
{
    Pending,
    Completed,
    Reversed,
}

// Immutable ledger row - a correction is always a new row (see ReversalOfTransactionId), never an
// edit of an existing one. Mirrors the shape of Elegance.Domain.Marketing.PromoterCommission (the
// closest existing analog: snapshot-at-creation, promoted by a background worker, reversed on
// order cancellation) rather than inventing a new pattern.
public class CustomerWalletTransaction
{
    public long Id { get; set; }

    public long WalletId { get; set; }
    public CustomerWallet Wallet { get; set; } = null!;

    public long CustomerId { get; set; }

    public required string TransactionReference { get; set; }
    public WalletTransactionType TransactionType { get; set; }

    public decimal Amount { get; set; }
    public decimal BalanceBefore { get; set; }
    public decimal BalanceAfter { get; set; }

    // Set via the RelatedOrder navigation at creation time (the order may not have an Id yet when
    // this row is built, inside the same checkout transaction - mirrors PromoterCommission.Order).
    public long? RelatedOrderId { get; set; }
    public Order? RelatedOrder { get; set; }

    // The reward rate in effect when a PurchaseRewardCredit was computed - historical credits must
    // keep the rate they were earned at even if Super Admin later changes WalletSettings.
    public decimal? RewardPercentageSnapshot { get; set; }

    public required string Description { get; set; }
    public WalletTransactionStatus Status { get; set; }

    public DateTime CreatedAt { get; set; }
    public long? CreatedByAdminUserId { get; set; }
    public long? ReversalOfTransactionId { get; set; }
}
