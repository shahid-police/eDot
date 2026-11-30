using Elegance.Infrastructure.Auth;
using Microsoft.AspNetCore.Authorization;

namespace Elegance.Api.Auth;

// Admin policies need an admin token (typ=admin) plus at least one permission in the named
// module. Which roles grant that module is no longer compiled in here - it is data-driven via
// Role -> RolePermission -> Permission (see RbacSeedData in RbacConfigurations.cs for the seed
// that reproduces today's exact access, and PermissionModuleRequirement for the runtime check).
// Customer tokens carry no typ=admin claim, so they cannot pass any of these.
public static class AdminPolicies
{
    public const string Dashboard = "Admin.Dashboard";
    public const string Catalog = "Admin.Catalog";
    public const string Orders = "Admin.Orders";
    public const string Inventory = "Admin.Inventory";
    public const string Customers = "Admin.Customers";
    public const string Audit = "Admin.Audit";
    public const string Marketing = "Admin.Marketing";
    public const string Vendors = "Admin.Vendors";
    public const string Roles = "Admin.Roles";
    public const string Wallet = "Admin.Wallet";

    public static void AddAdminPolicies(this AuthorizationOptions options)
    {
        // Every admin, regardless of role, can reach the dashboard - mirrors the old policy's
        // Enum.GetValues<AdminRole>() (i.e. "any role at all").
        options.AddPolicy(Dashboard, policy => policy.RequireClaim(TokenService.TokenTypeClaim, TokenService.AdminTokenType));
        options.AddPolicy(Catalog, policy => RequireModule(policy, "Catalog"));
        options.AddPolicy(Orders, policy => RequireModule(policy, "Orders"));
        options.AddPolicy(Inventory, policy => RequireModule(policy, "Inventory"));
        options.AddPolicy(Customers, policy => RequireModule(policy, "Customers"));
        options.AddPolicy(Audit, policy => RequireModule(policy, "Audit"));
        options.AddPolicy(Marketing, policy => RequireModule(policy, "Marketing"));
        options.AddPolicy(Vendors, policy => RequireModule(policy, "Vendors"));
        options.AddPolicy(Roles, policy => RequireModule(policy, "Rbac"));
        options.AddPolicy(Wallet, policy => RequireModule(policy, "Wallet"));
    }

    private static void RequireModule(AuthorizationPolicyBuilder policy, string module) =>
        policy
            .RequireClaim(TokenService.TokenTypeClaim, TokenService.AdminTokenType)
            .AddRequirements(new PermissionModuleRequirement(module));
}
