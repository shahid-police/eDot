namespace Elegance.Domain.Rbac;

// PermissionKey is the fine-grained capability (e.g. "products.approve"); Module groups keys for
// the per-request authorization check in Elegance.Api/Auth/PermissionModuleAuthorizationHandler.cs
// (which checks module membership, not individual keys) and for grouping the permission matrix UI.
public class Permission
{
    public long Id { get; set; }
    public required string PermissionKey { get; set; }
    public required string DisplayName { get; set; }
    public required string Module { get; set; }
}
