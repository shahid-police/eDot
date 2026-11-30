using Elegance.Application.Admin;
using Elegance.Application.Common;
using Elegance.Application.Rbac;
using Elegance.Domain.Rbac;
using Elegance.Infrastructure.Admin;
using Elegance.Infrastructure.Auth;
using Elegance.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Elegance.Infrastructure.Rbac;

public class RoleService(EleganceDbContext dbContext, IAuditLogService auditLog, AdminPermissionCache permissionCache) : IRoleService
{
    private const string SuperAdminRoleName = "SuperAdmin";

    public async Task<IReadOnlyList<RoleDto>> ListRolesAsync(CancellationToken cancellationToken = default)
    {
        var roles = await dbContext.Roles
            .AsNoTracking()
            .OrderBy(r => r.Id)
            .Select(r => new
            {
                r.Id,
                r.Name,
                r.Description,
                r.IsSystemRole,
                r.IsActive,
                r.CreatedAt,
                PermissionKeys = r.Permissions.Select(rp => rp.Permission.PermissionKey).ToList(),
                AdminUserCount = r.UserRoles.Count,
            })
            .ToListAsync(cancellationToken);

        return roles.Select(r => new RoleDto
        {
            Id = r.Id,
            Name = r.Name,
            Description = r.Description,
            IsSystemRole = r.IsSystemRole,
            IsActive = r.IsActive,
            PermissionKeys = r.PermissionKeys.OrderBy(k => k).ToList(),
            AdminUserCount = r.AdminUserCount,
            CreatedAt = r.CreatedAt,
        }).ToList();
    }

    public async Task<RoleDto> GetRoleAsync(long roleId, CancellationToken cancellationToken = default)
    {
        var roles = await ListRolesAsync(cancellationToken);
        return roles.FirstOrDefault(r => r.Id == roleId) ?? throw NotFound();
    }

    public async Task<RoleDto> CreateRoleAsync(AdminActor actor, RoleRequest request, CancellationToken cancellationToken = default)
    {
        var name = request.Name.Trim();
        if (name.Length == 0)
        {
            throw new ApplicationFailure(FailureKind.Validation, "Enter a role name.");
        }

        if (await dbContext.Roles.AnyAsync(r => r.Name == name, cancellationToken))
        {
            throw new ApplicationFailure(FailureKind.Conflict, $"A role named \"{name}\" already exists.");
        }

        var now = DateTime.UtcNow;
        var role = new Role
        {
            Name = name,
            Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim(),
            IsSystemRole = false,
            IsActive = true,
            CreatedAt = now,
            UpdatedAt = now,
        };
        dbContext.Roles.Add(role);
        await dbContext.SaveChangesAsync(cancellationToken);

        await auditLog.RecordAsync(actor, "role.create", "Role", role.Id.ToString(), $"Created role {role.Name}", cancellationToken);
        return await GetRoleAsync(role.Id, cancellationToken);
    }

    public async Task<RoleDto> UpdateRoleAsync(AdminActor actor, long roleId, RoleRequest request, CancellationToken cancellationToken = default)
    {
        var role = await dbContext.Roles.FirstOrDefaultAsync(r => r.Id == roleId, cancellationToken) ?? throw NotFound();
        if (role.IsSystemRole)
        {
            throw new ApplicationFailure(FailureKind.Validation, "Built-in roles cannot be renamed.");
        }

        var name = request.Name.Trim();
        if (name.Length == 0)
        {
            throw new ApplicationFailure(FailureKind.Validation, "Enter a role name.");
        }

        if (await dbContext.Roles.AnyAsync(r => r.Id != roleId && r.Name == name, cancellationToken))
        {
            throw new ApplicationFailure(FailureKind.Conflict, $"A role named \"{name}\" already exists.");
        }

        role.Name = name;
        role.Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();
        role.UpdatedAt = DateTime.UtcNow;
        await dbContext.SaveChangesAsync(cancellationToken);

        await auditLog.RecordAsync(actor, "role.update", "Role", role.Id.ToString(), $"Updated role {role.Name}", cancellationToken);
        return await GetRoleAsync(roleId, cancellationToken);
    }

    public async Task DeleteRoleAsync(AdminActor actor, long roleId, CancellationToken cancellationToken = default)
    {
        var role = await dbContext.Roles.FirstOrDefaultAsync(r => r.Id == roleId, cancellationToken) ?? throw NotFound();
        if (role.IsSystemRole)
        {
            throw new ApplicationFailure(FailureKind.Validation, "Built-in roles cannot be deleted.");
        }

        if (await dbContext.AdminUserRoles.AnyAsync(ur => ur.RoleId == roleId, cancellationToken))
        {
            throw new ApplicationFailure(FailureKind.Conflict, "Remove this role from every admin before deleting it.");
        }

        dbContext.Roles.Remove(role);
        await dbContext.SaveChangesAsync(cancellationToken);
        permissionCache.InvalidateAll();

        await auditLog.RecordAsync(actor, "role.delete", "Role", roleId.ToString(), $"Deleted role {role.Name}", cancellationToken);
    }

    public async Task<RoleDto> SetRolePermissionsAsync(AdminActor actor, long roleId, SetRolePermissionsRequest request, CancellationToken cancellationToken = default)
    {
        var role = await dbContext.Roles.FirstOrDefaultAsync(r => r.Id == roleId, cancellationToken) ?? throw NotFound();

        var requestedKeys = request.PermissionKeys.Distinct().ToList();
        var permissionIds = await dbContext.Permissions
            .Where(p => requestedKeys.Contains(p.PermissionKey))
            .Select(p => p.Id)
            .ToListAsync(cancellationToken);

        if (permissionIds.Count != requestedKeys.Count)
        {
            throw new ApplicationFailure(FailureKind.Validation, "One or more permission keys are not recognized.");
        }

        var existing = await dbContext.RolePermissions.Where(rp => rp.RoleId == roleId).ToListAsync(cancellationToken);
        dbContext.RolePermissions.RemoveRange(existing);
        dbContext.RolePermissions.AddRange(permissionIds.Select(pid => new RolePermission { RoleId = roleId, PermissionId = pid }));
        role.UpdatedAt = DateTime.UtcNow;
        await dbContext.SaveChangesAsync(cancellationToken);
        permissionCache.InvalidateAll();

        await auditLog.RecordAsync(actor, "role.permissions.update", "Role", roleId.ToString(),
            $"Set permissions for role {role.Name} ({permissionIds.Count} keys)", cancellationToken);

        return await GetRoleAsync(roleId, cancellationToken);
    }

    public async Task<IReadOnlyList<PermissionDto>> ListPermissionsAsync(CancellationToken cancellationToken = default) =>
        await dbContext.Permissions
            .AsNoTracking()
            .OrderBy(p => p.Module).ThenBy(p => p.PermissionKey)
            .Select(p => new PermissionDto { Id = p.Id, PermissionKey = p.PermissionKey, DisplayName = p.DisplayName, Module = p.Module })
            .ToListAsync(cancellationToken);

    public async Task AssignRoleToAdminAsync(AdminActor actor, long adminUserId, long roleId, CancellationToken cancellationToken = default)
    {
        var role = await dbContext.Roles.FirstOrDefaultAsync(r => r.Id == roleId, cancellationToken) ?? throw NotFound();
        var adminExists = await dbContext.AdminUsers.AnyAsync(u => u.Id == adminUserId, cancellationToken);
        if (!adminExists)
        {
            throw new ApplicationFailure(FailureKind.NotFound, "The requested admin user was not found.");
        }

        if (role.Name == SuperAdminRoleName && !await IsSuperAdminAsync(actor.Id, cancellationToken))
        {
            throw new ApplicationFailure(FailureKind.Unauthorized, "Only a Super Admin can grant the Super Admin role.");
        }

        if (await dbContext.AdminUserRoles.AnyAsync(ur => ur.AdminUserId == adminUserId && ur.RoleId == roleId, cancellationToken))
        {
            return;
        }

        dbContext.AdminUserRoles.Add(new AdminUserRole
        {
            AdminUserId = adminUserId,
            RoleId = roleId,
            AssignedByAdminUserId = actor.Id,
            AssignedAt = DateTime.UtcNow,
        });
        await dbContext.SaveChangesAsync(cancellationToken);
        permissionCache.InvalidateAll();

        await auditLog.RecordAsync(actor, "admin.role.assign", "AdminUser", adminUserId.ToString(),
            $"Assigned role {role.Name} to admin {adminUserId}", cancellationToken);
    }

    public async Task RemoveRoleFromAdminAsync(AdminActor actor, long adminUserId, long roleId, CancellationToken cancellationToken = default)
    {
        var assignment = await dbContext.AdminUserRoles
            .Include(ur => ur.Role)
            .FirstOrDefaultAsync(ur => ur.AdminUserId == adminUserId && ur.RoleId == roleId, cancellationToken);
        if (assignment is null)
        {
            return;
        }

        if (assignment.Role.Name == SuperAdminRoleName)
        {
            if (!await IsSuperAdminAsync(actor.Id, cancellationToken))
            {
                throw new ApplicationFailure(FailureKind.Unauthorized, "Only a Super Admin can remove the Super Admin role.");
            }

            var activeSuperAdmins = await dbContext.AdminUserRoles
                .Where(ur => ur.Role.Name == SuperAdminRoleName && ur.AdminUser.IsActive)
                .CountAsync(cancellationToken);
            if (activeSuperAdmins <= 1)
            {
                throw new ApplicationFailure(FailureKind.Validation, "At least one active Super Admin must remain.");
            }
        }

        dbContext.AdminUserRoles.Remove(assignment);
        await dbContext.SaveChangesAsync(cancellationToken);
        permissionCache.InvalidateAll();

        await auditLog.RecordAsync(actor, "admin.role.remove", "AdminUser", adminUserId.ToString(),
            $"Removed role {assignment.Role.Name} from admin {adminUserId}", cancellationToken);
    }

    public async Task<EffectivePermissionsDto> GetEffectivePermissionsAsync(long adminUserId, CancellationToken cancellationToken = default)
    {
        var roleNames = await dbContext.AdminUserRoles
            .Where(ur => ur.AdminUserId == adminUserId)
            .Select(ur => ur.Role.Name)
            .ToListAsync(cancellationToken);

        var roleGrantedKeys = await dbContext.AdminUserRoles
            .Where(ur => ur.AdminUserId == adminUserId)
            .SelectMany(ur => ur.Role.Permissions.Select(rp => rp.Permission.PermissionKey))
            .Distinct()
            .ToListAsync(cancellationToken);

        var overrides = await dbContext.AdminUserPermissions
            .Where(p => p.AdminUserId == adminUserId)
            .Select(p => new { p.Permission.PermissionKey, p.IsGranted })
            .ToListAsync(cancellationToken);

        var effectiveKeys = roleGrantedKeys.ToHashSet();
        foreach (var o in overrides)
        {
            if (o.IsGranted)
            {
                effectiveKeys.Add(o.PermissionKey);
            }
            else
            {
                effectiveKeys.Remove(o.PermissionKey);
            }
        }

        var modules = await dbContext.Permissions
            .Where(p => effectiveKeys.Contains(p.PermissionKey))
            .Select(p => p.Module)
            .Distinct()
            .ToListAsync(cancellationToken);

        return new EffectivePermissionsDto
        {
            Modules = modules.OrderBy(m => m).ToList(),
            PermissionKeys = effectiveKeys.OrderBy(k => k).ToList(),
            RoleNames = roleNames.OrderBy(r => r).ToList(),
        };
    }

    private async Task<bool> IsSuperAdminAsync(long adminUserId, CancellationToken cancellationToken) =>
        await dbContext.AdminUserRoles.AnyAsync(ur => ur.AdminUserId == adminUserId && ur.Role.Name == SuperAdminRoleName, cancellationToken);

    private static ApplicationFailure NotFound() => new(FailureKind.NotFound, "The requested role was not found.");
}
