using Elegance.Domain.Wallet;
using Elegance.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Elegance.Infrastructure.Wallet;

// Shared by CheckoutService (reward credit / redemption, inline in the checkout transaction -
// same pattern as PromoterCommission, not behind a service interface), CustomerWalletService
// (customer-facing read), and AdminWalletService (admin adjustments). A wallet is created lazily,
// the first time anything needs one, rather than at registration - most customers never need the
// concept materialized until their first eligible purchase or redemption attempt.
public static class WalletHelpers
{
    public static async Task<CustomerWallet> EnsureWalletAsync(EleganceDbContext dbContext, long customerId, string currency, CancellationToken cancellationToken)
    {
        var wallet = await dbContext.CustomerWallets.FirstOrDefaultAsync(w => w.CustomerId == customerId, cancellationToken);
        if (wallet is not null)
        {
            return wallet;
        }

        var now = DateTime.UtcNow;
        wallet = new CustomerWallet
        {
            CustomerId = customerId,
            Currency = currency,
            Status = WalletStatus.Active,
            CreatedAt = now,
            UpdatedAt = now,
        };
        dbContext.CustomerWallets.Add(wallet);
        await dbContext.SaveChangesAsync(cancellationToken);
        return wallet;
    }

    public static async Task<WalletSettings> GetSettingsAsync(EleganceDbContext dbContext, CancellationToken cancellationToken) =>
        await dbContext.WalletSettings.FirstOrDefaultAsync(cancellationToken)
            ?? new WalletSettings { Id = 1, UpdatedAt = DateTime.UtcNow };

    public static string NewTransactionReference(string prefix) => $"{prefix}-{Guid.NewGuid():N}";
}
