using Elegance.Infrastructure.Auth;
using Elegance.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

namespace Elegance.Api.Auth;

// Satisfied when the signed-in admin holds at least one permission whose Permission.Module equals
// the requirement's module - i.e. the admin's effective role(s) grant access to that admin area.
// This replaces the old static "RequireRole(AdminRole.X, AdminRole.Y, ...)" check: the module a
// policy requires is still compiled in (see AdminPolicies.cs), but *which roles* satisfy it is now
// fully data-driven via Role -> RolePermission -> Permission, editable by a Super Admin at runtime.
public sealed class PermissionModuleRequirement(string module) : IAuthorizationRequirement
{
    public string Module { get; } = module;
}

public sealed class PermissionModuleAuthorizationHandler(EleganceDbContext dbContext, AdminPermissionCache cache)
    : AuthorizationHandler<PermissionModuleRequirement>
{
    protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, PermissionModuleRequirement requirement)
    {
        if (context.User.FindFirst(TokenService.TokenTypeClaim)?.Value != TokenService.AdminTokenType)
        {
            return;
        }

        if (!long.TryParse(context.User.FindFirst("sub")?.Value, out var adminUserId))
        {
            return;
        }

        var modules = await cache.GetModulesAsync(adminUserId, async () =>
        {
            var rows = await dbContext.AdminUserRoles
                .Where(ur => ur.AdminUserId == adminUserId)
                .SelectMany(ur => ur.Role.Permissions.Select(rp => rp.Permission.Module))
                .Distinct()
                .ToListAsync();
            return (IReadOnlySet<string>)rows.ToHashSet();
        });

        if (modules.Contains(requirement.Module))
        {
            context.Succeed(requirement);
        }
    }
}
