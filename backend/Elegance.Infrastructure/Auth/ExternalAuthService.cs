using Elegance.Application.Auth;
using Elegance.Application.Common;
using Elegance.Domain.Customers;
using Elegance.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Elegance.Infrastructure.Auth;

public class ExternalAuthService(EleganceDbContext dbContext, IAuthService authService) : IExternalAuthService
{
    private readonly PasswordHasher<Customer> _passwordHasher = new();

    public async Task<AuthSession> CompleteExternalLoginAsync(
        ExternalLoginProvider provider, string providerUserId, string email, bool emailVerified,
        string firstName, string lastName, CancellationToken cancellationToken = default)
    {
        var normalizedEmail = email.Trim().ToLowerInvariant();

        // Already linked - this is a returning sign-in, not a new link. No email-verification
        // check needed here: it was already required the first time this (provider, id) pair was
        // seen, and re-checking on every login would only break if the customer later unverifies
        // their provider email, which isn't something they control from our side anyway.
        var existingLink = await dbContext.CustomerExternalLogins
            .Include(l => l.Customer)
            .FirstOrDefaultAsync(l => l.Provider == provider && l.ProviderUserId == providerUserId, cancellationToken);

        if (existingLink is not null)
        {
            if (!existingLink.Customer.IsActive)
            {
                throw new ApplicationFailure(FailureKind.Unauthorized, "This account has been deactivated.");
            }

            return await authService.IssueSessionAsync(existingLink.Customer, cancellationToken);
        }

        // First time this provider account has been seen - about to either link it onto an
        // existing password-based account with the same email, or create a brand-new customer.
        // Both cases materialize a real, publicly-visible email on this store, so the provider
        // must have already verified it - otherwise anyone could claim someone else's email.
        if (!emailVerified)
        {
            throw new ApplicationFailure(FailureKind.Validation, "Your account's email address must be verified with the provider before you can sign in.");
        }

        var now = DateTime.UtcNow;
        var customer = await dbContext.Customers.FirstOrDefaultAsync(c => c.Email == normalizedEmail, cancellationToken);

        if (customer is null)
        {
            customer = new Customer
            {
                Email = normalizedEmail,
                FirstName = string.IsNullOrWhiteSpace(firstName) ? "Customer" : firstName.Trim(),
                LastName = string.IsNullOrWhiteSpace(lastName) ? string.Empty : lastName.Trim(),
                // No password exists for a provider-only account - this hash matches nothing a
                // customer could ever type, so the password-login path simply never succeeds for
                // it unless they later set a real password through a dedicated flow.
                PasswordHash = string.Empty,
                EmailVerifiedAt = now,
                IsActive = true,
                CreatedAt = now,
                UpdatedAt = now,
            };
            customer.PasswordHash = _passwordHasher.HashPassword(customer, Guid.NewGuid().ToString("N") + Guid.NewGuid().ToString("N"));
            dbContext.Customers.Add(customer);
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        else
        {
            if (!customer.IsActive)
            {
                throw new ApplicationFailure(FailureKind.Unauthorized, "This account has been deactivated.");
            }

            // They just proved ownership of this email via the provider's own verification -
            // worth recording even though this account already has a password.
            if (customer.EmailVerifiedAt is null)
            {
                customer.EmailVerifiedAt = now;
                customer.UpdatedAt = now;
            }
        }

        dbContext.CustomerExternalLogins.Add(new CustomerExternalLogin
        {
            CustomerId = customer.Id,
            Provider = provider,
            ProviderUserId = providerUserId,
            Email = normalizedEmail,
            CreatedAt = now,
        });
        await dbContext.SaveChangesAsync(cancellationToken);

        return await authService.IssueSessionAsync(customer, cancellationToken);
    }
}
