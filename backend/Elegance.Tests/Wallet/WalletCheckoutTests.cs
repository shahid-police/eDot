using Elegance.Application.Checkout;
using Elegance.Application.Common;
using Elegance.Application.Customers;
using Elegance.Domain.Wallet;
using Elegance.Tests.TestSupport;
using Microsoft.EntityFrameworkCore;

namespace Elegance.Tests.Wallet;

public class WalletCheckoutTests
{
    [Fact]
    public async Task A_guest_order_never_creates_a_wallet_row()
    {
        using var ctx = new CheckoutTestContext();
        var category = await TestCategory.CreateAsync(ctx.Db.Context);
        var product = await ctx.CreateProductAsync(category.Id, "JEW-GUEST-1", price: 2000m);
        var guestOwner = new ListOwner(null, "guest-token-abc");
        await ctx.AddToCartAsync(guestOwner, product, quantity: 1);

        await ctx.CheckoutService.PlaceOrderAsync(guestOwner, new CheckoutRequest
        {
            Email = "guest@test.local",
            PaymentMethod = "CashOnDelivery",
            ShippingAddress = ValidAddress(),
        });

        Assert.False(await ctx.Db.Context.CustomerWallets.AnyAsync());
        Assert.False(await ctx.Db.Context.CustomerWalletTransactions.AnyAsync());
    }

    [Fact]
    public async Task A_registered_customer_order_earns_a_pending_five_percent_reward_excluding_shipping()
    {
        using var ctx = new CheckoutTestContext();
        var category = await TestCategory.CreateAsync(ctx.Db.Context);
        var product = await ctx.CreateProductAsync(category.Id, "JEW-CUST-1", price: 2000m);
        var customer = await ctx.CreateCustomerAsync();
        var owner = new ListOwner(customer.Id, null);
        await ctx.AddToCartAsync(owner, product, quantity: 1);

        var detail = await ctx.CheckoutService.PlaceOrderAsync(owner, new CheckoutRequest
        {
            PaymentMethod = "CashOnDelivery",
            ShippingAddress = ValidAddress(),
        });

        var transaction = await ctx.Db.Context.CustomerWalletTransactions.SingleAsync();
        Assert.Equal(WalletTransactionType.PurchaseRewardCredit, transaction.TransactionType);
        Assert.Equal(WalletTransactionStatus.Pending, transaction.Status);
        Assert.Equal(100m, transaction.Amount); // 5% of 2000 subtotal, shipping/tax excluded
        Assert.Equal(5.00m, transaction.RewardPercentageSnapshot);

        var wallet = await ctx.Db.Context.CustomerWallets.SingleAsync();
        Assert.Equal(0m, wallet.AvailableBalance); // still pending - not available yet
        _ = detail;
    }

    [Fact]
    public async Task Redeeming_wallet_credit_reduces_the_payable_total_and_debits_immediately()
    {
        using var ctx = new CheckoutTestContext();
        var category = await TestCategory.CreateAsync(ctx.Db.Context);
        var product = await ctx.CreateProductAsync(category.Id, "JEW-CUST-2", price: 2000m);
        var customer = await ctx.CreateCustomerAsync();
        ctx.Db.Context.CustomerWallets.Add(new CustomerWallet
        {
            CustomerId = customer.Id,
            AvailableBalance = 300m,
            Currency = "PKR",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
        });
        await ctx.Db.Context.SaveChangesAsync();

        var owner = new ListOwner(customer.Id, null);
        await ctx.AddToCartAsync(owner, product, quantity: 1);

        var detail = await ctx.CheckoutService.PlaceOrderAsync(owner, new CheckoutRequest
        {
            PaymentMethod = "CashOnDelivery",
            ShippingAddress = ValidAddress(),
            WalletRedemptionAmount = 300m,
        });

        var wallet = await ctx.Db.Context.CustomerWallets.SingleAsync();
        Assert.Equal(0m, wallet.AvailableBalance);

        var redemption = await ctx.Db.Context.CustomerWalletTransactions
            .SingleAsync(t => t.TransactionType == WalletTransactionType.WalletRedemption);
        Assert.Equal(300m, redemption.Amount);
        Assert.Equal(WalletTransactionStatus.Completed, redemption.Status);

        // Shipping applies below the free-shipping threshold (2000 < 10000 default), so payable
        // = 2000 subtotal + 350 shipping - 300 wallet credit = 2050.
        Assert.Equal(2050m, detail.GrandTotal);
    }

    [Fact]
    public async Task Redemption_cannot_exceed_the_available_balance()
    {
        using var ctx = new CheckoutTestContext();
        var category = await TestCategory.CreateAsync(ctx.Db.Context);
        var product = await ctx.CreateProductAsync(category.Id, "JEW-CUST-3", price: 2000m);
        var customer = await ctx.CreateCustomerAsync();
        ctx.Db.Context.CustomerWallets.Add(new CustomerWallet
        {
            CustomerId = customer.Id,
            AvailableBalance = 50m,
            Currency = "PKR",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
        });
        await ctx.Db.Context.SaveChangesAsync();

        var owner = new ListOwner(customer.Id, null);
        await ctx.AddToCartAsync(owner, product, quantity: 1);

        var ex = await Assert.ThrowsAsync<ApplicationFailure>(() => ctx.CheckoutService.PlaceOrderAsync(owner, new CheckoutRequest
        {
            PaymentMethod = "CashOnDelivery",
            ShippingAddress = ValidAddress(),
            WalletRedemptionAmount = 500m,
        }));

        Assert.Equal(FailureKind.Validation, ex.Kind);
    }

    private static AddressRequest ValidAddress() => new()
    {
        FullName = "Jane Customer",
        Phone = "+923000000000",
        AddressLine1 = "123 Secret Street",
        City = "Lahore",
        Province = "Punjab",
    };
}
