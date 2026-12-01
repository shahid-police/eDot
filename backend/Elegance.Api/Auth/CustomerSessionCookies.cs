using Elegance.Api.Controllers.V1;
using Elegance.Application.Carts;
using Elegance.Application.Checkout;
using Elegance.Application.Compare;
using Elegance.Application.Wishlists;

namespace Elegance.Api.Auth;

// Shared by AuthController (password register/login) and ExternalAuthController (Google/Facebook)
// so both mint sessions the exact same way - same cookie, same guest-list merge behavior. Extracted
// from AuthController, which owned all of this inline before external login needed it too.
public static class CustomerSessionCookies
{
    public const string RefreshCookieName = "elegance_refresh";
    private const string RefreshCookiePath = "/api/v1/auth";

    public static async Task AdoptGuestListsAsync(
        HttpContext httpContext,
        long customerId,
        ICartService cartService,
        IWishlistService wishlistService,
        ICheckoutService checkoutService,
        ICompareService compareService,
        CancellationToken cancellationToken)
    {
        await AdoptGuestListAsync(httpContext, CartController.GuestCookieName, async token =>
        {
            await cartService.MergeGuestCartAsync(customerId, token, cancellationToken);
            await checkoutService.AdoptGuestOrdersAsync(customerId, token, cancellationToken);
        }, cancellationToken);
        await AdoptGuestListAsync(httpContext, WishlistController.GuestCookieName, token => wishlistService.MergeGuestWishlistAsync(customerId, token, cancellationToken), cancellationToken);
        await AdoptGuestListAsync(httpContext, CompareController.GuestCookieName, token => compareService.MergeGuestCompareAsync(customerId, token, cancellationToken), cancellationToken);
    }

    private static async Task AdoptGuestListAsync(HttpContext httpContext, string cookieName, Func<string, Task> merge, CancellationToken cancellationToken)
    {
        var guestToken = httpContext.Request.Cookies[cookieName];
        if (string.IsNullOrEmpty(guestToken))
        {
            return;
        }

        await merge(guestToken);
        httpContext.Response.Cookies.Delete(cookieName, new CookieOptions { Path = "/", Secure = httpContext.Request.IsHttps, SameSite = SameSiteMode.Lax });
    }

    public static void SetRefreshCookie(HttpContext httpContext, string refreshToken, DateTime expiresAt)
    {
        httpContext.Response.Cookies.Append(RefreshCookieName, refreshToken, RefreshCookieOptions(httpContext, new DateTimeOffset(expiresAt)));
    }

    public static void ClearRefreshCookie(HttpContext httpContext)
    {
        httpContext.Response.Cookies.Delete(RefreshCookieName, RefreshCookieOptions(httpContext, expires: null));
    }

    // Secure tracks the actual request scheme rather than being hardcoded: browsers silently drop
    // Secure cookies on a plain-HTTP connection, which would break guest/session persistence
    // entirely on an HTTP-only deployment (e.g. before DNS/TLS is live on a fresh VPS).
    private static CookieOptions RefreshCookieOptions(HttpContext httpContext, DateTimeOffset? expires) => new()
    {
        HttpOnly = true,
        Secure = httpContext.Request.IsHttps,
        SameSite = SameSiteMode.Lax,
        Path = RefreshCookiePath,
        Expires = expires,
    };
}
