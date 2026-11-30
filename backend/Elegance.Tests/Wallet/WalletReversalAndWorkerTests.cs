using Elegance.Application.Admin;
using Elegance.Application.Orders;
using Elegance.Domain.Customers;
using Elegance.Domain.Orders;
using Elegance.Domain.Orders.Enums;
using Elegance.Domain.Wallet;
using Elegance.Infrastructure.Admin;
using Elegance.Infrastructure.Orders;
using Elegance.Infrastructure.Wallet;
using Elegance.Tests.TestSupport;
using Microsoft.EntityFrameworkCore;

namespace Elegance.Tests.Wallet;

public class WalletReversalAndWorkerTests
{
    private static async Task<(Elegance.Domain.Orders.Order Order, CustomerWallet Wallet)> SeedOrderWithPendingRewardAsync(
        SqliteTestDb db, OrderStatus orderStatus, decimal rewardAmount = 100m)
    {
        var category = await TestCategory.CreateAsync(db.Context);
        var product = await TestProduct.CreateAsync(db.Context, category.Id, "JEW-WALLET-1");
        var order = await TestOrder.CreateAsync(db.Context, product.Id, product.Sku, product.Name, quantity: 1, unitPrice: 2000m, status: orderStatus);

        var customer = new Customer
        {
            Email = "wallet-reversal@test.local",
            PasswordHash = "x",
            FirstName = "Wallet",
            LastName = "Reversal",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
        };
        db.Context.Customers.Add(customer);
        await db.Context.SaveChangesAsync();

        var wallet = new CustomerWallet { CustomerId = customer.Id, Currency = "PKR", CreatedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow };
        db.Context.CustomerWallets.Add(wallet);
        await db.Context.SaveChangesAsync();

        db.Context.CustomerWalletTransactions.Add(new CustomerWalletTransaction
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
        await db.Context.SaveChangesAsync();

        return (order, wallet);
    }

    [Fact]
    public async Task Worker_leaves_a_pending_reward_alone_before_the_order_is_delivered()
    {
        using var db = new SqliteTestDb();
        await SeedOrderWithPendingRewardAsync(db, OrderStatus.Confirmed);

        await WalletRewardWorker.PromoteEligibleRewardsAsync(db.Context, CancellationToken.None);

        var transaction = await db.Context.CustomerWalletTransactions.SingleAsync();
        Assert.Equal(WalletTransactionStatus.Pending, transaction.Status);
    }

    [Fact]
    public async Task Worker_promotes_a_reward_to_available_once_delivered_past_the_return_window()
    {
        using var db = new SqliteTestDb();
        var (order, wallet) = await SeedOrderWithPendingRewardAsync(db, OrderStatus.Delivered);

        // Backdate the Delivered status-history row past the default 7-day return window.
        db.Context.OrderStatusHistory.Add(new OrderStatusHistory
        {
            OrderId = order.Id,
            Status = OrderStatus.Delivered,
            CreatedAt = DateTime.UtcNow.AddDays(-10),
        });
        await db.Context.SaveChangesAsync();

        await WalletRewardWorker.PromoteEligibleRewardsAsync(db.Context, CancellationToken.None);

        var transaction = await db.Context.CustomerWalletTransactions.SingleAsync();
        Assert.Equal(WalletTransactionStatus.Completed, transaction.Status);

        var refreshed = await db.Context.CustomerWallets.SingleAsync(w => w.Id == wallet.Id);
        Assert.Equal(100m, refreshed.AvailableBalance);
        Assert.Equal(100m, refreshed.TotalCredited);
    }

    [Fact]
    public async Task Worker_does_not_promote_a_reward_still_inside_the_return_window()
    {
        using var db = new SqliteTestDb();
        var (order, _) = await SeedOrderWithPendingRewardAsync(db, OrderStatus.Delivered);

        db.Context.OrderStatusHistory.Add(new OrderStatusHistory
        {
            OrderId = order.Id,
            Status = OrderStatus.Delivered,
            CreatedAt = DateTime.UtcNow.AddDays(-1),
        });
        await db.Context.SaveChangesAsync();

        await WalletRewardWorker.PromoteEligibleRewardsAsync(db.Context, CancellationToken.None);

        var transaction = await db.Context.CustomerWalletTransactions.SingleAsync();
        Assert.Equal(WalletTransactionStatus.Pending, transaction.Status);
    }

    [Fact]
    public async Task Cancelling_an_order_reverses_its_still_pending_reward_with_no_balance_impact()
    {
        using var db = new SqliteTestDb();
        var (order, wallet) = await SeedOrderWithPendingRewardAsync(db, OrderStatus.Pending);
        var detailBuilder = new OrderDetailBuilder(db.Context, [new Elegance.Infrastructure.Payments.CashOnDeliveryGateway()]);
        var service = new AdminOrderService(db.Context, detailBuilder, new AuditLogService(db.Context));
        var actor = new AdminActor(1, "admin@test.local");

        await service.ChangeStatusAsync(actor, order.Id, new OrderStatusRequest { Status = "Cancelled" });

        // The Pending->Reversed flip for this path is a bulk ExecuteUpdateAsync (no balance to
        // mutate, so no tracked entity to keep in sync) - it writes straight to the database
        // without updating this context's already-tracked copy of the row, so the tracker must be
        // cleared before re-reading it here.
        db.Context.ChangeTracker.Clear();
        var transaction = await db.Context.CustomerWalletTransactions.SingleAsync();
        Assert.Equal(WalletTransactionStatus.Reversed, transaction.Status);
        var refreshed = await db.Context.CustomerWallets.SingleAsync(w => w.Id == wallet.Id);
        Assert.Equal(0m, refreshed.AvailableBalance);
    }

    [Fact]
    public async Task Returning_an_order_claws_back_an_already_available_reward()
    {
        using var db = new SqliteTestDb();
        var (order, wallet) = await SeedOrderWithPendingRewardAsync(db, OrderStatus.Delivered);
        db.Context.OrderStatusHistory.Add(new OrderStatusHistory { OrderId = order.Id, Status = OrderStatus.Delivered, CreatedAt = DateTime.UtcNow.AddDays(-10) });
        await db.Context.SaveChangesAsync();
        await WalletRewardWorker.PromoteEligibleRewardsAsync(db.Context, CancellationToken.None);

        var detailBuilder = new OrderDetailBuilder(db.Context, [new Elegance.Infrastructure.Payments.CashOnDeliveryGateway()]);
        var service = new AdminOrderService(db.Context, detailBuilder, new AuditLogService(db.Context));
        var actor = new AdminActor(1, "admin@test.local");

        await service.ChangeStatusAsync(actor, order.Id, new OrderStatusRequest { Status = "Returned" });

        var refreshed = await db.Context.CustomerWallets.SingleAsync(w => w.Id == wallet.Id);
        Assert.Equal(0m, refreshed.AvailableBalance);

        var reversal = await db.Context.CustomerWalletTransactions.SingleAsync(t => t.TransactionType == WalletTransactionType.RewardReversal);
        Assert.Equal(100m, reversal.Amount);
        Assert.Equal(WalletTransactionStatus.Completed, reversal.Status);
    }

    [Fact]
    public async Task A_reward_clawback_never_pushes_the_balance_negative_if_already_spent_elsewhere()
    {
        using var db = new SqliteTestDb();
        var (order, wallet) = await SeedOrderWithPendingRewardAsync(db, OrderStatus.Delivered);
        db.Context.OrderStatusHistory.Add(new OrderStatusHistory { OrderId = order.Id, Status = OrderStatus.Delivered, CreatedAt = DateTime.UtcNow.AddDays(-10) });
        await db.Context.SaveChangesAsync();
        await WalletRewardWorker.PromoteEligibleRewardsAsync(db.Context, CancellationToken.None);

        // Customer spent the reward on something else before the return - balance is now 0.
        var spent = await db.Context.CustomerWallets.SingleAsync(w => w.Id == wallet.Id);
        spent.AvailableBalance = 0m;
        await db.Context.SaveChangesAsync();

        var detailBuilder = new OrderDetailBuilder(db.Context, [new Elegance.Infrastructure.Payments.CashOnDeliveryGateway()]);
        var service = new AdminOrderService(db.Context, detailBuilder, new AuditLogService(db.Context));
        var actor = new AdminActor(1, "admin@test.local");

        await service.ChangeStatusAsync(actor, order.Id, new OrderStatusRequest { Status = "Returned" });

        var refreshed = await db.Context.CustomerWallets.SingleAsync(w => w.Id == wallet.Id);
        Assert.Equal(0m, refreshed.AvailableBalance); // never goes negative
    }
}
