using Elegance.Domain.Customers;

namespace Elegance.Application.Auth;

public interface IExternalAuthService
{
    // Finds the customer already linked to (provider, providerUserId), links a new provider to an
    // existing customer matched by verified email, or creates a new customer - then issues a real
    // session exactly like password login does. Throws ApplicationFailure if the provider's email
    // isn't verified (only relevant the first time a given provider account is seen) or the
    // resulting customer is deactivated.
    Task<AuthSession> CompleteExternalLoginAsync(
        ExternalLoginProvider provider,
        string providerUserId,
        string email,
        bool emailVerified,
        string firstName,
        string lastName,
        CancellationToken cancellationToken = default);
}
