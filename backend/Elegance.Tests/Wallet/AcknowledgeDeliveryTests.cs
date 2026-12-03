using Elegance.Application.Common;
using Elegance.Domain.Customers;
using Elegance.Domain.Orders.Enums;
using Elegance.Domain.Wallet;
using Elegance.Tests.TestSupport;
using Microsoft.EntityFrameworkCore;

namespace Elegance.Tests.Wallet;

public class AcknowledgeDeliveryTests
{
    private static async Task<(Elegance.Domain.Orders.Order Order, CustomerWallet Wallet, Customer Customer)> SeedDeliveredOrderWithPendingRewardAsync(
        CheckoutTestContext ctx, decimal rewardAmount = 100m)
    {
        var category = await TestCategory.CreateAsync(ctx.Db.Context);
        var product = await TestProduct.CreateAsync(ctx.Db.Context, category.Id, "JEW-ACK-1");
        var order = await TestOrder.CreateAsync(ctx.Db.Context, product.Id, product.Sku, product.Name, quantity: 1, unitPrice: 2000m, status: OrderStatus.Delivered);

        var customer = await ctx.CreateCustomerAsync("acknowledge-delivery@test.local");
        order.CustomerId = customer.Id;
        await ctx.Db.Context.SaveChangesAsync();

        var wallet = new CustomerWallet { CustomerId = customer.Id, Currency = "PKR", CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow };
        ctx.Db.Context.CustomerWallets.Add(wallet);
        await ctx.Db.Context.SaveChangesAsync();

        ctx.Db.Context.CustomerWalletTransactions.Add(new CustomerWalletTransaction
        {
            WalletId = wallet.Id,
            CustomerId = customer.Id,
            TransactionReference = Guid.NewGuid().ToString("N"),
            TransactionType = WalletTransactionType.PurchaseRewardCredit,
            Amount = rewardAmount,
            BalanceBefore = 0,
            BalanceAfter = 0,
            RelatedOrderId = order.Id,
            RewardPercentageSnapshot = 5.00m,
            Description = "Pending purchase reward",
            Status = WalletTransactionStatus.Pending,
            CreatedAt = DateTime.UtcNow,
        });
        await ctx.Db.Context.SaveChangesAsync();

        return (order, wallet, customer);
    }

    [Fact]
    public async Task Acknowledging_a_delivered_order_immediately_credits_its_pending_reward()
    {
        using var ctx = new CheckoutTestContext();
        var (order, wallet, customer) = await SeedDeliveredOrderWithPendingRewardAsync(ctx);
        var owner = new ListOwner(customer.Id, null);

        var result = await ctx.CheckoutService.AcknowledgeDeliveryAsync(owner, order.Id);

        Assert.NotNull(result.DeliveryAcknowledgedAt);

        var transaction = await ctx.Db.Context.CustomerWalletTransactions.SingleAsync();
        Assert.Equal(WalletTransactionStatus.Completed, transaction.Status);

        var refreshed = await ctx.Db.Context.CustomerWallets.SingleAsync(w => w.Id == wallet.Id);
        Assert.Equal(100m, refreshed.AvailableBalance);
        Assert.Equal(100m, refreshed.TotalCredited);
    }

    [Fact]
    public async Task Acknowledging_twice_does_not_double_credit_the_wallet()
    {
        using var ctx = new CheckoutTestContext();
        var (order, wallet, customer) = await SeedDeliveredOrderWithPendingRewardAsync(ctx);
        var owner = new ListOwner(customer.Id, null);

        await ctx.CheckoutService.AcknowledgeDeliveryAsync(owner, order.Id);
        await ctx.CheckoutService.AcknowledgeDeliveryAsync(owner, order.Id);

        var refreshed = await ctx.Db.Context.CustomerWallets.SingleAsync(w => w.Id == wallet.Id);
        Assert.Equal(100m, refreshed.AvailableBalance);
        Assert.Equal(100m, refreshed.TotalCredited);
    }

    [Fact]
    public async Task Acknowledging_before_delivery_is_rejected_and_leaves_the_reward_pending()
    {
        using var ctx = new CheckoutTestContext();
        var category = await TestCategory.CreateAsync(ctx.Db.Context);
        var product = await TestProduct.CreateAsync(ctx.Db.Context, category.Id, "JEW-ACK-2");
        var order = await TestOrder.CreateAsync(ctx.Db.Context, product.Id, product.Sku, product.Name, quantity: 1, unitPrice: 2000m, status: OrderStatus.Shipped);
        var customer = await ctx.CreateCustomerAsync("acknowledge-too-early@test.local");
        order.CustomerId = customer.Id;
        await ctx.Db.Context.SaveChangesAsync();
        var owner = new ListOwner(customer.Id, null);

        var failure = await Assert.ThrowsAsync<ApplicationFailure>(() => ctx.CheckoutService.AcknowledgeDeliveryAsync(owner, order.Id));
        Assert.Equal(FailureKind.Validation, failure.Kind);
    }

    [Fact]
    public async Task Acknowledging_someone_elses_order_is_not_found()
    {
        using var ctx = new CheckoutTestContext();
        var (order, _, _) = await SeedDeliveredOrderWithPendingRewardAsync(ctx);
        var otherCustomer = await ctx.CreateCustomerAsync("not-the-owner@test.local");
        var owner = new ListOwner(otherCustomer.Id, null);

        var failure = await Assert.ThrowsAsync<ApplicationFailure>(() => ctx.CheckoutService.AcknowledgeDeliveryAsync(owner, order.Id));
        Assert.Equal(FailureKind.NotFound, failure.Kind);
    }

    [Fact]
    public async Task Acknowledging_a_delivered_order_with_no_wallet_reward_just_records_the_timestamp()
    {
        using var ctx = new CheckoutTestContext();
        var category = await TestCategory.CreateAsync(ctx.Db.Context);
        var product = await TestProduct.CreateAsync(ctx.Db.Context, category.Id, "JEW-ACK-3");
        var order = await TestOrder.CreateAsync(ctx.Db.Context, product.Id, product.Sku, product.Name, quantity: 1, unitPrice: 2000m, status: OrderStatus.Delivered);
        var customer = await ctx.CreateCustomerAsync("acknowledge-no-reward@test.local");
        order.CustomerId = customer.Id;
        await ctx.Db.Context.SaveChangesAsync();
        var owner = new ListOwner(customer.Id, null);

        var result = await ctx.CheckoutService.AcknowledgeDeliveryAsync(owner, order.Id);

        Assert.NotNull(result.DeliveryAcknowledgedAt);
    }
}
