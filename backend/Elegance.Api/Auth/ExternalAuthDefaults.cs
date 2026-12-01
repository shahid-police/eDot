namespace Elegance.Api.Auth;

public static class ExternalAuthDefaults
{
    // A short-lived cookie scheme that exists only to carry the provider's claims across the
    // redirect round-trip (Challenge -> provider -> provider's callback, handled entirely inside
    // the provider's own auth handler -> here). Never used for real session authentication - a
    // real session is only ever a JWT access token + the elegance_refresh cookie, issued via
    // IAuthService.IssueSessionAsync once ExternalAuthController reads this scheme's claims.
    public const string SignInScheme = "ExternalCookie";
}
