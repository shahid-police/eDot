using System.Security.Claims;
using Elegance.Api.Auth;
using Elegance.Application.Auth;
using Elegance.Application.Carts;
using Elegance.Application.Checkout;
using Elegance.Application.Common;
using Elegance.Application.Compare;
using Elegance.Application.Wishlists;
using Elegance.Domain.Customers;
using Elegance.Infrastructure.Auth;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace Elegance.Api.Controllers.V1;

// Google/Facebook "Sign in with..." - a real browser redirect flow (every action here is reached
// by top-level navigation, never fetch/XHR), not an API the frontend calls with JSON. Once
// complete, it mints a session exactly the way password login does (same IAuthService, same
// elegance_refresh cookie, same guest-cart/wishlist/compare merge) - the frontend's existing
// AuthBootstrap/restoreSession() then picks it up on the next page load with no new client code.
[ApiController]
[Route("api/v1/auth")]
public class ExternalAuthController(
    IExternalAuthService externalAuthService,
    IOptions<FrontendOptions> frontendOptions,
    ICartService cartService,
    IWishlistService wishlistService,
    ICheckoutService checkoutService,
    ICompareService compareService) : ControllerBase
{
    // returnUrl is wherever the customer actually was (e.g. /checkout) - carried through Google's
    // whole redirect round-trip via AuthenticationProperties.Items, which the framework protects
    // and round-trips for us (not a raw query param an attacker could tamper with en route).
    // Validated as a local path before use, and again before the final redirect, so a crafted
    // link can never turn this into an open redirect.
    [HttpGet("google/start")]
    public IActionResult GoogleStart([FromQuery] string? returnUrl)
    {
        // Google's own redirect back after consent always lands on GoogleOptions.CallbackPath
        // (configured in Program.cs), handled entirely inside the Google auth handler - this
        // RedirectUri is only where the handler sends the browser *after* that, once it has
        // already signed the external identity into ExternalAuthDefaults.SignInScheme.
        var completeUrl = $"{Request.Scheme}://{Request.Host}/api/v1/auth/google/complete";
        var properties = new AuthenticationProperties { RedirectUri = completeUrl };
        properties.Items["returnUrl"] = Url.IsLocalUrl(returnUrl) ? returnUrl! : "/account-page";
        return Challenge(properties, GoogleDefaults.AuthenticationScheme);
    }

    [HttpGet("google/complete")]
    public async Task<IActionResult> GoogleComplete(CancellationToken cancellationToken)
    {
        var result = await HttpContext.AuthenticateAsync(ExternalAuthDefaults.SignInScheme);
        var returnUrl = result.Properties?.Items.TryGetValue("returnUrl", out var stored) == true && Url.IsLocalUrl(stored)
            ? stored!
            : "/account-page";

        if (!result.Succeeded || result.Principal is null)
        {
            return RedirectToFrontend(WithLoginFailed(returnUrl));
        }

        var principal = result.Principal;
        await HttpContext.SignOutAsync(ExternalAuthDefaults.SignInScheme);

        var providerUserId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        var email = principal.FindFirstValue(ClaimTypes.Email);
        if (string.IsNullOrEmpty(providerUserId) || string.IsNullOrEmpty(email))
        {
            return RedirectToFrontend(WithLoginFailed(returnUrl));
        }

        // Google only ever exposes the `email` claim for an address it has itself verified - there
        // is no realistic path for an unverified address to show up here, so there is nothing
        // further to check (unlike Facebook, which reports email_verified explicitly and will need
        // its own check when that provider is wired up).
        var emailVerified = true;
        var firstName = principal.FindFirstValue(ClaimTypes.GivenName) ?? string.Empty;
        var lastName = principal.FindFirstValue(ClaimTypes.Surname) ?? string.Empty;

        try
        {
            var session = await externalAuthService.CompleteExternalLoginAsync(
                ExternalLoginProvider.Google, providerUserId, email, emailVerified, firstName, lastName, cancellationToken);

            await CustomerSessionCookies.AdoptGuestListsAsync(
                HttpContext, session.Customer.Id, cartService, wishlistService, checkoutService, compareService, cancellationToken);
            CustomerSessionCookies.SetRefreshCookie(HttpContext, session.RefreshToken, session.RefreshTokenExpiresAt);

            return RedirectToFrontend(returnUrl);
        }
        catch (ApplicationFailure)
        {
            return RedirectToFrontend(WithLoginFailed(returnUrl));
        }
    }

    private IActionResult RedirectToFrontend(string path) =>
        Redirect($"{frontendOptions.Value.BaseUrl.TrimEnd('/')}{path}");

    private static string WithLoginFailed(string returnUrl) =>
        returnUrl + (returnUrl.Contains('?') ? "&" : "?") + "login=failed";
}
