namespace Elegance.Domain.Customers;

public enum ExternalLoginProvider
{
    Google,
    Facebook,
}

// A customer can link more than one provider to the same account (matched by verified email at
// link time - see Elegance.Infrastructure.Auth.ExternalAuthService). Deleting a customer should
// take their linked logins with them, so this is Cascade, unlike most FKs in this codebase which
// use Restrict - this table has no meaning independent of the customer that owns it.
public class CustomerExternalLogin
{
    public long Id { get; set; }

    public long CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;

    public ExternalLoginProvider Provider { get; set; }

    // The provider's own stable, permanent user id (Google's "sub" claim, Facebook's user id) -
    // never the email, since a provider account's email can change but this id doesn't.
    public required string ProviderUserId { get; set; }

    // Snapshot of the email the provider reported when this login was linked - for display/audit
    // only, not used for matching (ProviderUserId is the real key).
    public required string Email { get; set; }

    public DateTime CreatedAt { get; set; }
}
