using Elegance.Domain.Wallet;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Elegance.Infrastructure.Persistence.EntityConfigurations;

public class CustomerWalletConfiguration : IEntityTypeConfiguration<CustomerWallet>
{
    public void Configure(EntityTypeBuilder<CustomerWallet> builder)
    {
        builder.ToTable("customer_wallets");
        builder.HasKey(w => w.Id);

        builder.Property(w => w.AvailableBalance).HasPrecision(12, 2);
        builder.Property(w => w.ReservedBalance).HasPrecision(12, 2);
        builder.Property(w => w.TotalCredited).HasPrecision(12, 2);
        builder.Property(w => w.TotalRedeemed).HasPrecision(12, 2);
        builder.Property(w => w.Currency).HasMaxLength(3).IsRequired();
        builder.Property(w => w.Status).HasConversion<string>().HasMaxLength(20);
        builder.Property(w => w.Version).IsConcurrencyToken();

        builder.HasOne(w => w.Customer)
            .WithMany()
            .HasForeignKey(w => w.CustomerId)
            .OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(w => w.CustomerId).IsUnique();
    }
}

public class CustomerWalletTransactionConfiguration : IEntityTypeConfiguration<CustomerWalletTransaction>
{
    public void Configure(EntityTypeBuilder<CustomerWalletTransaction> builder)
    {
        builder.ToTable("customer_wallet_transactions");
        builder.HasKey(t => t.Id);

        builder.Property(t => t.TransactionReference).HasMaxLength(64).IsRequired();
        builder.HasIndex(t => t.TransactionReference).IsUnique();
        builder.Property(t => t.TransactionType).HasConversion<string>().HasMaxLength(30);
        builder.Property(t => t.Amount).HasPrecision(12, 2);
        builder.Property(t => t.BalanceBefore).HasPrecision(12, 2);
        builder.Property(t => t.BalanceAfter).HasPrecision(12, 2);
        builder.Property(t => t.RewardPercentageSnapshot).HasPrecision(5, 2);
        builder.Property(t => t.Description).HasMaxLength(500).IsRequired();
        builder.Property(t => t.Status).HasConversion<string>().HasMaxLength(20);

        builder.HasOne(t => t.Wallet)
            .WithMany(w => w.Transactions)
            .HasForeignKey(t => t.WalletId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(t => t.RelatedOrder)
            .WithMany()
            .HasForeignKey(t => t.RelatedOrderId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(t => t.WalletId);
        builder.HasIndex(t => t.CustomerId);
        builder.HasIndex(t => t.RelatedOrderId);
        builder.HasIndex(t => t.CreatedAt);
    }
}

public class WalletSettingsConfiguration : IEntityTypeConfiguration<WalletSettings>
{
    public void Configure(EntityTypeBuilder<WalletSettings> builder)
    {
        builder.ToTable("wallet_settings");
        builder.HasKey(s => s.Id);

        builder.Property(s => s.RewardPercentage).HasPrecision(5, 2);
        builder.Property(s => s.MinimumEligiblePurchaseAmount).HasPrecision(12, 2);
        builder.Property(s => s.MaximumRewardPerOrder).HasPrecision(12, 2);
        builder.Property(s => s.MaximumRedemptionPercentagePerOrder).HasPrecision(5, 2);
        builder.Property(s => s.RewardTriggerStatus).HasConversion<string>().HasMaxLength(30);

        builder.HasData(new WalletSettings
        {
            Id = 1,
            RewardPercentage = 5.00m,
            RewardTriggerStatus = Domain.Orders.Enums.OrderStatus.Delivered,
            ReturnWindowDays = 7,
            IsWalletActive = true,
            UpdatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        });
    }
}
