using Elegance.Application.Admin;
using Elegance.Application.Common;
using Elegance.Application.Rbac;
using Elegance.Domain.Admin;
using Elegance.Infrastructure.Admin;
using Elegance.Infrastructure.Auth;
using Elegance.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Elegance.Infrastructure.Rbac;

// No admin-account management existed before this (admins were only ever created by the
// Development-only seeder) - this is the first production-usable way for a Super Admin to create
// Admin/Vendor-manager/etc. accounts, per the master spec's "Super Admin creates and manages Admin
// accounts" requirement.
public class AdminUserService(EleganceDbContext dbContext, IAuditLogService auditLog, AdminPermissionCache permissionCache) : IAdminUserService
{
    private const string SuperAdminRoleName = "SuperAdmin";
    private readonly PasswordHasher<AdminUser> _passwordHasher = new();

    public async Task<PagedResult<AdminUserDto>> ListAdminsAsync(AdminUserQuery query, CancellationToken cancellationToken = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var admins = dbContext.AdminUsers.AsNoTracking().AsQueryable();
        if (query.IsActive is { } isActive)
        {
            admins = admins.Where(u => u.IsActive == isActive);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            admins = admins.Where(u => u.Email.Contains(term) || u.FirstName.Contains(term) || u.LastName.Contains(term));
        }

        var total = await admins.CountAsync(cancellationToken);
        var rows = await admins
            .OrderBy(u => u.Email)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new
            {
                u.Id,
                u.Email,
                u.FirstName,
                u.LastName,
                u.IsActive,
                u.CreatedAt,
                Roles = u.UserRoles.Select(ur => new RoleSummaryDto { Id = ur.RoleId, Name = ur.Role.Name }).ToList(),
            })
            .ToListAsync(cancellationToken);

        var items = rows.Select(u => new AdminUserDto
        {
            Id = u.Id,
            Email = u.Email,
            FirstName = u.FirstName,
            LastName = u.LastName,
            IsActive = u.IsActive,
            Roles = u.Roles,
            CreatedAt = u.CreatedAt,
        }).ToList();

        return new PagedResult<AdminUserDto> { Items = items, Page = page, PageSize = pageSize, TotalCount = total };
    }

    public async Task<AdminUserDto> GetAdminAsync(long adminUserId, CancellationToken cancellationToken = default)
    {
        var admin = await dbContext.AdminUsers
            .AsNoTracking()
            .Where(u => u.Id == adminUserId)
            .Select(u => new
            {
                u.Id,
                u.Email,
                u.FirstName,
                u.LastName,
                u.IsActive,
                u.CreatedAt,
                Roles = u.UserRoles.Select(ur => new RoleSummaryDto { Id = ur.RoleId, Name = ur.Role.Name }).ToList(),
            })
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw NotFound();

        return new AdminUserDto
        {
            Id = admin.Id,
            Email = admin.Email,
            FirstName = admin.FirstName,
            LastName = admin.LastName,
            IsActive = admin.IsActive,
            Roles = admin.Roles,
            CreatedAt = admin.CreatedAt,
        };
    }

    public async Task<AdminUserDto> CreateAdminAsync(AdminActor actor, CreateAdminUserRequest request, CancellationToken cancellationToken = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (await dbContext.AdminUsers.AnyAsync(u => u.Email == email, cancellationToken))
        {
            throw new ApplicationFailure(FailureKind.Conflict, "An admin with this email already exists.");
        }

        var requestedRoleIds = request.RoleIds.Distinct().ToList();
        var roles = await dbContext.Roles.Where(r => requestedRoleIds.Contains(r.Id)).ToListAsync(cancellationToken);
        if (roles.Count != requestedRoleIds.Count)
        {
            throw new ApplicationFailure(FailureKind.Validation, "One or more roles are not recognized.");
        }

        if (roles.Any(r => r.Name == SuperAdminRoleName) && !await IsSuperAdminAsync(actor.Id, cancellationToken))
        {
            throw new ApplicationFailure(FailureKind.Unauthorized, "Only a Super Admin can grant the Super Admin role.");
        }

        var now = DateTime.UtcNow;
        var admin = new AdminUser
        {
            Email = email,
            PasswordHash = string.Empty,
            FirstName = request.FirstName.Trim(),
            LastName = request.LastName.Trim(),
            IsActive = true,
            CreatedAt = now,
            UpdatedAt = now,
        };
        admin.PasswordHash = _passwordHasher.HashPassword(admin, request.Password);
        dbContext.AdminUsers.Add(admin);
        await dbContext.SaveChangesAsync(cancellationToken);

        foreach (var role in roles)
        {
            dbContext.AdminUserRoles.Add(new Domain.Rbac.AdminUserRole
            {
                AdminUserId = admin.Id,
                RoleId = role.Id,
                AssignedByAdminUserId = actor.Id,
                AssignedAt = now,
            });
        }
        await dbContext.SaveChangesAsync(cancellationToken);
        permissionCache.InvalidateAll();

        await auditLog.RecordAsync(actor, "admin.create", "AdminUser", admin.Id.ToString(), $"Created admin {admin.Email}", cancellationToken);
        return await GetAdminAsync(admin.Id, cancellationToken);
    }

    public async Task<AdminUserDto> UpdateAdminAsync(AdminActor actor, long adminUserId, UpdateAdminUserRequest request, CancellationToken cancellationToken = default)
    {
        var admin = await dbContext.AdminUsers.FirstOrDefaultAsync(u => u.Id == adminUserId, cancellationToken) ?? throw NotFound();
        admin.FirstName = request.FirstName.Trim();
        admin.LastName = request.LastName.Trim();
        admin.UpdatedAt = DateTime.UtcNow;
        await dbContext.SaveChangesAsync(cancellationToken);

        await auditLog.RecordAsync(actor, "admin.update", "AdminUser", admin.Id.ToString(), $"Updated admin {admin.Email}", cancellationToken);
        return await GetAdminAsync(adminUserId, cancellationToken);
    }

    public async Task<AdminUserDto> SetAdminActiveAsync(AdminActor actor, long adminUserId, bool isActive, CancellationToken cancellationToken = default)
    {
        var admin = await dbContext.AdminUsers.FirstOrDefaultAsync(u => u.Id == adminUserId, cancellationToken) ?? throw NotFound();

        if (!isActive)
        {
            var isSuperAdmin = await dbContext.AdminUserRoles.AnyAsync(
                ur => ur.AdminUserId == adminUserId && ur.Role.Name == SuperAdminRoleName, cancellationToken);
            if (isSuperAdmin)
            {
                var otherActiveSuperAdmins = await dbContext.AdminUserRoles.CountAsync(
                    ur => ur.Role.Name == SuperAdminRoleName && ur.AdminUserId != adminUserId && ur.AdminUser.IsActive, cancellationToken);
                if (otherActiveSuperAdmins == 0)
                {
                    throw new ApplicationFailure(FailureKind.Validation, "At least one active Super Admin must remain.");
                }
            }
        }

        admin.IsActive = isActive;
        admin.UpdatedAt = DateTime.UtcNow;
        await dbContext.SaveChangesAsync(cancellationToken);
        permissionCache.InvalidateAll();

        await auditLog.RecordAsync(actor, isActive ? "admin.activate" : "admin.deactivate", "AdminUser", admin.Id.ToString(),
            $"{(isActive ? "Activated" : "Deactivated")} admin {admin.Email}", cancellationToken);
        return await GetAdminAsync(adminUserId, cancellationToken);
    }

    private async Task<bool> IsSuperAdminAsync(long adminUserId, CancellationToken cancellationToken) =>
        await dbContext.AdminUserRoles.AnyAsync(ur => ur.AdminUserId == adminUserId && ur.Role.Name == SuperAdminRoleName, cancellationToken);

    private static ApplicationFailure NotFound() => new(FailureKind.NotFound, "The requested admin user was not found.");
}
