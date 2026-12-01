using Elegance.Domain.Customers;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Elegance.Infrastructure.Persistence.EntityConfigurations;

public class CustomerConfiguration : IEntityTypeConfiguration<Customer>
{
    public void Configure(EntityTypeBuilder<Customer> builder)
    {
        builder.ToTable("customers");

        builder.HasKey(c => c.Id);

        builder.Property(c => c.Email).HasMaxLength(254).IsRequired();
        builder.HasIndex(c => c.Email).IsUnique();

        builder.Property(c => c.Phone).HasMaxLength(20);
        builder.Property(c => c.PasswordHash).HasMaxLength(512).IsRequired();
        builder.Property(c => c.FirstName).HasMaxLength(100).IsRequired();
        builder.Property(c => c.LastName).HasMaxLength(100).IsRequired();
    }
}

public class CustomerExternalLoginConfiguration : IEntityTypeConfiguration<CustomerExternalLogin>
{
    public void Configure(EntityTypeBuilder<CustomerExternalLogin> builder)
    {
        builder.ToTable("customer_external_logins");
        builder.HasKey(l => l.Id);

        builder.Property(l => l.Provider).HasConversion<string>().HasMaxLength(20);
        builder.Property(l => l.ProviderUserId).HasMaxLength(255).IsRequired();
        builder.Property(l => l.Email).HasMaxLength(254).IsRequired();

        builder.HasIndex(l => new { l.Provider, l.ProviderUserId }).IsUnique();
        builder.HasIndex(l => l.CustomerId);

        builder.HasOne(l => l.Customer)
            .WithMany()
            .HasForeignKey(l => l.CustomerId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
