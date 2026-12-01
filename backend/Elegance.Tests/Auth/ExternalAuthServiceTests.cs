using Elegance.Application.Common;
using Elegance.Domain.Customers;
using Elegance.Infrastructure.Auth;
using Elegance.Tests.TestSupport;
using Microsoft.EntityFrameworkCore;

namespace Elegance.Tests.Auth;

public class ExternalAuthServiceTests
{
    private static (SqliteTestDb Db, AuthService AuthService, ExternalAuthService ExternalAuthService) CreateContext()
    {
        var db = new SqliteTestDb();
        var clock = TestServices.CreateFakeTimeProvider();
        var tokenService = TestServices.CreateTokenService(clock);
        var authService = new AuthService(db.Context, tokenService);
        var externalAuthService = new ExternalAuthService(db.Context, authService);
        return (db, authService, externalAuthService);
    }

    [Fact]
    public async Task First_google_login_creates_a_new_customer()
    {
        var (db, _, externalAuthService) = CreateContext();
        using var _ = db;

        var session = await externalAuthService.CompleteExternalLoginAsync(
            ExternalLoginProvider.Google, "google-sub-1", "new-google-customer@test.local", emailVerified: true, "Ada", "Lovelace");

        Assert.Equal("new-google-customer@test.local", session.Customer.Email);
        var customer = await db.Context.Customers.SingleAsync();
        Assert.Equal("Ada", customer.FirstName);
        Assert.NotNull(customer.EmailVerifiedAt);

        var link = await db.Context.CustomerExternalLogins.SingleAsync();
        Assert.Equal(ExternalLoginProvider.Google, link.Provider);
        Assert.Equal("google-sub-1", link.ProviderUserId);
        Assert.Equal(customer.Id, link.CustomerId);
    }

    [Fact]
    public async Task A_second_login_from_the_same_google_account_reuses_the_same_customer_without_a_new_link_row()
    {
        var (db, _, externalAuthService) = CreateContext();
        using var _ = db;

        var first = await externalAuthService.CompleteExternalLoginAsync(
            ExternalLoginProvider.Google, "google-sub-2", "returning@test.local", true, "Grace", "Hopper");
        var second = await externalAuthService.CompleteExternalLoginAsync(
            ExternalLoginProvider.Google, "google-sub-2", "returning@test.local", true, "Grace", "Hopper");

        Assert.Equal(first.Customer.Id, second.Customer.Id);
        Assert.Single(await db.Context.CustomerExternalLogins.ToListAsync());
        Assert.Single(await db.Context.Customers.ToListAsync());
    }

    [Fact]
    public async Task Signing_in_with_google_links_onto_an_existing_password_account_with_the_same_email()
    {
        var (db, authService, externalAuthService) = CreateContext();
        using var _ = db;

        var registered = await authService.RegisterAsync(new Elegance.Application.Auth.RegisterRequest
        {
            Email = "existing@test.local",
            Password = "Correct-Horse-Battery-Staple-1",
            FirstName = "Existing",
            LastName = "Customer",
        });

        var session = await externalAuthService.CompleteExternalLoginAsync(
            ExternalLoginProvider.Google, "google-sub-3", "existing@test.local", true, "Existing", "Customer");

        Assert.Equal(registered.Customer.Id, session.Customer.Id);
        Assert.Equal(1, await db.Context.Customers.CountAsync());
        var link = await db.Context.CustomerExternalLogins.SingleAsync();
        Assert.Equal(registered.Customer.Id, link.CustomerId);
    }

    [Fact]
    public async Task An_unverified_email_is_rejected_on_first_link()
    {
        var (db, _, externalAuthService) = CreateContext();
        using var _ = db;

        var ex = await Assert.ThrowsAsync<ApplicationFailure>(() =>
            externalAuthService.CompleteExternalLoginAsync(
                ExternalLoginProvider.Google, "google-sub-4", "unverified@test.local", emailVerified: false, "No", "Verify"));

        Assert.Equal(FailureKind.Validation, ex.Kind);
        Assert.False(await db.Context.Customers.AnyAsync());
    }

    [Fact]
    public async Task A_deactivated_customer_already_linked_cannot_sign_in_via_google()
    {
        var (db, _, externalAuthService) = CreateContext();
        using var _ = db;

        await externalAuthService.CompleteExternalLoginAsync(
            ExternalLoginProvider.Google, "google-sub-5", "deactivated@test.local", true, "Was", "Active");
        var customer = await db.Context.Customers.SingleAsync();
        customer.IsActive = false;
        await db.Context.SaveChangesAsync();

        var ex = await Assert.ThrowsAsync<ApplicationFailure>(() =>
            externalAuthService.CompleteExternalLoginAsync(
                ExternalLoginProvider.Google, "google-sub-5", "deactivated@test.local", true, "Was", "Active"));

        Assert.Equal(FailureKind.Unauthorized, ex.Kind);
    }

    [Fact]
    public async Task Two_different_providers_can_link_onto_the_same_customer()
    {
        var (db, _, externalAuthService) = CreateContext();
        using var _ = db;

        var googleSession = await externalAuthService.CompleteExternalLoginAsync(
            ExternalLoginProvider.Google, "google-sub-6", "multi-provider@test.local", true, "Multi", "Provider");
        var facebookSession = await externalAuthService.CompleteExternalLoginAsync(
            ExternalLoginProvider.Facebook, "facebook-id-6", "multi-provider@test.local", true, "Multi", "Provider");

        Assert.Equal(googleSession.Customer.Id, facebookSession.Customer.Id);
        Assert.Equal(1, await db.Context.Customers.CountAsync());
        Assert.Equal(2, await db.Context.CustomerExternalLogins.CountAsync());
    }
}
