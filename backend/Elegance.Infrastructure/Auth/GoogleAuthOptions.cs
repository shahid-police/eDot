namespace Elegance.Infrastructure.Auth;

// ClientId is not sensitive (it's a public identifier, visible in every OAuth redirect URL) and
// lives in appsettings; ClientSecret must never be committed - set it via `dotnet user-secrets
// set "Authentication:Google:ClientSecret" "..."` in development, or directly in
// appsettings.Production.json (untracked) on the server.
public class GoogleAuthOptions
{
    public const string SectionName = "Authentication:Google";

    public string ClientId { get; set; } = string.Empty;
    public string ClientSecret { get; set; } = string.Empty;

    public bool IsConfigured => !string.IsNullOrWhiteSpace(ClientId) && !string.IsNullOrWhiteSpace(ClientSecret);
}
