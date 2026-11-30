using Elegance.Application.Common;
using Elegance.Application.Payments;
using Elegance.Domain.Carts;
using Elegance.Domain.Catalog;
using Elegance.Domain.Customers;
using Elegance.Infrastructure.Checkout;
using Elegance.Infrastructure.Orders;
using Elegance.Infrastructure.Payments;
using Microsoft.Extensions.Options;

namespace Elegance.Tests.TestSupport;

// Wires up a real CheckoutService against a shared in-memory SQLite db - no CheckoutService
// tests existed before the wallet feature, so this is the first harness for it. Mirrors how
// Elegance.Infrastructure.DependencyInjection.AddInfrastructure composes the same pieces.
public sealed class CheckoutTestContext : IDisposable
{
    public SqliteTestDb Db { get; } = new();
    public CheckoutOptions Options { get; } = new();
    public CheckoutService CheckoutService { get; }

    public CheckoutTestContext()
    {
        IEnumerable<IPaymentGateway> gateways = [new CashOnDeliveryGateway(), new BankTransferGateway(Microsoft.Extensions.Options.Options.Create(Options))];
        var detailBuilder = new OrderDetailBuilder(Db.Context, gateways);
        CheckoutService = new CheckoutService(Db.Context, Microsoft.Extensions.Options.Options.Create(Options), gateways, detailBuilder);
    }

    public async Task<Product> CreateProductAsync(long categoryId, string sku, decimal price, int stock = 100)
    {
        var product = new Product
        {
            Sku = sku,
            Name = sku,
            Slug = sku.ToLowerInvariant(),
            CategoryId = categoryId,
            Price = price,
            StockQuantity = stock,
            IsActive = true,
            Currency = "PKR",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
        };
        Db.Context.Products.Add(product);
        await Db.Context.SaveChangesAsync();
        return product;
    }

    public async Task<Customer> CreateCustomerAsync(string email = "wallet-customer@test.local")
    {
        var customer = new Customer
        {
            Email = email,
            PasswordHash = "x",
            FirstName = "Wallet",
            LastName = "Customer",
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
        };
        Db.Context.Customers.Add(customer);
        await Db.Context.SaveChangesAsync();
        return customer;
    }

    public async Task AddToCartAsync(ListOwner owner, Product product, int quantity)
    {
        var cart = new Cart
        {
            CustomerId = owner.CustomerId,
            GuestTokenHash = owner.CustomerId is null ? Elegance.Infrastructure.Auth.TokenService.HashToken(owner.GuestToken!) : null,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
        };
        cart.Items.Add(new CartItem { ProductId = product.Id, Quantity = quantity, AddedAt = DateTime.UtcNow, UpdatedAt = DateTime.UtcNow });
        Db.Context.Carts.Add(cart);
        await Db.Context.SaveChangesAsync();
    }

    public void Dispose() => Db.Dispose();
}
