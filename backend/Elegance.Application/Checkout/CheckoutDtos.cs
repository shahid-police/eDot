using System.ComponentModel.DataAnnotations;
using Elegance.Application.Customers;

namespace Elegance.Application.Checkout;

public class CheckoutSummaryDto
{
    public required bool IsEmpty { get; init; }
    public required int ItemCount { get; init; }
    public required decimal Subtotal { get; init; }
    public required decimal ShippingTotal { get; init; }
    public required decimal TaxTotal { get; init; }

    // Set only while a promo code is currently applied to this cart (AppliedPromoCode) with its
    // resulting discount at the cart's CURRENT contents - both are recalculated from scratch at
    // order placement, never trusted from this preview.
    public string? AppliedPromoCode { get; init; }
    public required decimal PromoCodeDiscountAmount { get; init; }

    public required decimal GrandTotal { get; init; }
    public required string Currency { get; init; }
    public required decimal FreeShippingThreshold { get; init; }

    // Null for guests - wallet redemption is a registered-customer-only benefit (see
    // Elegance.Infrastructure.Checkout.CheckoutService.PlaceOrderAsync).
    public decimal? WalletBalance { get; init; }

    // Shown to EVERY owner, including guests - an informational "register and earn this much"
    // preview of what this cart would earn a registered customer, computed from the live
    // WalletSettings. Null when the wallet program is inactive or this cart doesn't qualify
    // (e.g. below MinimumEligiblePurchaseAmount). Never written anywhere; a guest never actually
    // earns anything until they register and place the order as a customer.
    public decimal? WalletRewardPreview { get; init; }
    public decimal? WalletRewardPercentage { get; init; }
}

public class CheckoutRequest
{
    [StringLength(254)]
    public string? Email { get; init; }

    [Required, StringLength(30)]
    public string PaymentMethod { get; init; } = string.Empty;

    public long? ShippingAddressId { get; init; }

    public AddressRequest? ShippingAddress { get; init; }

    [StringLength(1000)]
    public string? Notes { get; init; }

    // Ignored entirely for guests - the server never trusts a browser-supplied wallet balance or
    // reward percentage, only this requested amount, which it then validates against the real
    // balance (see CheckoutService.PlaceOrderAsync).
    [Range(0, double.MaxValue)]
    public decimal? WalletRedemptionAmount { get; init; }
}

public class ApplyPromoCodeRequest
{
    [Required, StringLength(6, MinimumLength = 6)]
    public string Code { get; init; } = string.Empty;
}
