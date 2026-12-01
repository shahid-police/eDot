using Elegance.Domain.Customers;

namespace Elegance.Application.Auth;

public interface IAuthService
{
    Task<AuthSession> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken = default);
    Task<AuthSession> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default);
    Task<AuthSession> RefreshAsync(string refreshToken, CancellationToken cancellationToken = default);
    Task LogoutAsync(string? refreshToken, CancellationToken cancellationToken = default);

    // Mints a real session (access + refresh token) for an already-identified customer, bypassing
    // password verification - used by external login (Google/Facebook), which has already proven
    // identity via the provider's own OAuth flow before calling this.
    Task<AuthSession> IssueSessionAsync(Customer customer, CancellationToken cancellationToken = default);
}
