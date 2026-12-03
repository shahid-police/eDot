using Elegance.Domain.Customers;
using Elegance.Domain.Marketing;
using Elegance.Domain.Orders.Enums;

namespace Elegance.Domain.Orders;

public class Order
{
    public long Id { get; set; }
    public required string OrderNumber { get; set; }

    public long? CustomerId { get; set; }
    public Customer? Customer { get; set; }

    public string? GuestTokenHash { get; set; }

    public required string Email { get; set; }
    public required string Phone { get; set; }

    public decimal Subtotal { get; set; }

    // Informational rollup only - already folded into Subtotal (OrderItem.UnitPrice is the
    // post-product-discount price). Lets order history show "Product discounts: -X" as its own
    // line without re-deriving it from every item's OriginalUnitPrice.
    public decimal ProductDiscountTotal { get; set; }

    public decimal ShippingTotal { get; set; }
    public decimal TaxTotal { get; set; }

    // The one promo code applied to this order, if any - frozen here even if the code is later
    // edited, deactivated, or its promoter reassigned (it can't be, but if that ever changed,
    // this order's attribution must not).
    public long? PromoCodeId { get; set; }
    public PromoCode? PromoCode { get; set; }

    public long? PromoterId { get; set; }
    public Promoter? Promoter { get; set; }

    public decimal? PromoCodeDiscountPercentageSnapshot { get; set; }
    public decimal PromoCodeDiscountAmount { get; set; }

    // The commission rate and base this order owes its promoter, if GrantsCommission was true on
    // the applied code - Phase 4 reads these directly rather than re-deriving them from the code's
    // (possibly since-changed) configuration.
    public decimal? CommissionPercentageSnapshot { get; set; }
    public decimal? CommissionEligibleAmount { get; set; }

    // Subtotal + ShippingTotal + TaxTotal - PromoCodeDiscountAmount - WalletCreditApplied.
    public decimal GrandTotal { get; set; }
    public required string Currency { get; set; }

    // Wallet reward basis/amount frozen at placement (subtotal minus the promo discount, excluding
    // shipping/tax - independent of any promo code's own commission-eligible basis, since a wallet
    // reward applies to every registered-customer order, not just promo-restricted lines). Null
    // for guest orders, or when the wallet was inactive/below the minimum at placement time.
    public decimal? WalletRewardEligibleAmount { get; set; }
    public decimal? WalletRewardAmountSnapshot { get; set; }

    // Wallet credit the customer chose to redeem against this order, already subtracted into
    // GrandTotal above - kept separately so order history/refunds can show and restore it.
    public decimal WalletCreditApplied { get; set; }

    public OrderStatus Status { get; set; } = OrderStatus.Pending;
    public string? Notes { get; set; }

    // Set when the customer explicitly confirms they received this order (Delivered only, once).
    // Doing so immediately promotes this order's pending wallet reward (if any) to spendable,
    // bypassing the normal ReturnWindowDays wait - the customer's own confirmation is treated as
    // an early-release trigger for that specific order.
    public DateTime? DeliveryAcknowledgedAt { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public ICollection<OrderItem> Items { get; set; } = [];
    public ICollection<OrderAddress> Addresses { get; set; } = [];
    public ICollection<OrderStatusHistory> StatusHistory { get; set; } = [];
    public ICollection<Payment> Payments { get; set; } = [];
}
