namespace Elegance.Infrastructure.Auth;

// Where the backend redirects the browser back to once an external login (Google/Facebook)
// completes - the frontend's AuthBootstrap/restoreSession() then picks up the session via the
// refresh cookie exactly as it already does on every page load, so no new frontend session logic
// is needed for this to work.
public class FrontendOptions
{
    public const string SectionName = "Frontend";

    public string BaseUrl { get; set; } = "http://localhost:3000";
}
