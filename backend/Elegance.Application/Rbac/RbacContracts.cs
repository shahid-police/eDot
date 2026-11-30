using Elegance.Application.Admin;
using Elegance.Application.Common;

namespace Elegance.Application.Rbac;

public class PermissionDto
{
    public required long Id { get; set; }
    public required string PermissionKey { get; set; }
    public required string DisplayName { get; set; }
    public required string Module { get; set; }
}

public class RoleDto
{
    public required long Id { get; set; }
    public required string Name { get; set; }
    public string? Description { get; set; }
    public required bool IsSystemRole { get; set; }
    public required bool IsActive { get; set; }
    public required IReadOnlyList<string> PermissionKeys { get; set; }
    public required int AdminUserCount { get; set; }
    public required DateTime CreatedAt { get; set; }
}

public class RoleRequest
{
    public required string Name { get; set; }
    public string? Description { get; set; }
}

public class SetRolePermissionsRequest
{
    public required IReadOnlyList<string> PermissionKeys { get; set; }
}

public class EffectivePermissionsDto
{
    public required IReadOnlyList<string> Modules { get; set; }
    public required IReadOnlyList<string> PermissionKeys { get; set; }
    public required IReadOnlyList<string> RoleNames { get; set; }
}

// Super Admin cannot be granted via public registration or by an ordinary Admin, and the last
// active Super Admin cannot be demoted/deactivated - both safeguards are enforced inside
// RoleService/AdminUserService, not by the permission system (which has no concept of "last one
// standing" - that is a business rule, not an access-control rule).
public interface IRoleService
{
    Task<IReadOnlyList<RoleDto>> ListRolesAsync(CancellationToken cancellationToken = default);
    Task<RoleDto> GetRoleAsync(long roleId, CancellationToken cancellationToken = default);
    Task<RoleDto> CreateRoleAsync(AdminActor actor, RoleRequest request, CancellationToken cancellationToken = default);
    Task<RoleDto> UpdateRoleAsync(AdminActor actor, long roleId, RoleRequest request, CancellationToken cancellationToken = default);
    Task DeleteRoleAsync(AdminActor actor, long roleId, CancellationToken cancellationToken = default);
    Task<RoleDto> SetRolePermissionsAsync(AdminActor actor, long roleId, SetRolePermissionsRequest request, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PermissionDto>> ListPermissionsAsync(CancellationToken cancellationToken = default);
    Task AssignRoleToAdminAsync(AdminActor actor, long adminUserId, long roleId, CancellationToken cancellationToken = default);
    Task RemoveRoleFromAdminAsync(AdminActor actor, long adminUserId, long roleId, CancellationToken cancellationToken = default);
    Task<EffectivePermissionsDto> GetEffectivePermissionsAsync(long adminUserId, CancellationToken cancellationToken = default);
}

public class AdminUserQuery
{
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
    public string? Search { get; set; }
    public bool? IsActive { get; set; }
}

public class AdminUserDto
{
    public required long Id { get; set; }
    public required string Email { get; set; }
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public required bool IsActive { get; set; }
    public required IReadOnlyList<RoleSummaryDto> Roles { get; set; }
    public required DateTime CreatedAt { get; set; }
}

public class RoleSummaryDto
{
    public required long Id { get; set; }
    public required string Name { get; set; }
}

public class CreateAdminUserRequest
{
    public required string Email { get; set; }
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public required string Password { get; set; }
    public IReadOnlyList<long> RoleIds { get; set; } = [];
}

public class UpdateAdminUserRequest
{
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
}

public class SetAdminUserActiveRequest
{
    public required bool IsActive { get; set; }
}

public interface IAdminUserService
{
    Task<PagedResult<AdminUserDto>> ListAdminsAsync(AdminUserQuery query, CancellationToken cancellationToken = default);
    Task<AdminUserDto> GetAdminAsync(long adminUserId, CancellationToken cancellationToken = default);
    Task<AdminUserDto> CreateAdminAsync(AdminActor actor, CreateAdminUserRequest request, CancellationToken cancellationToken = default);
    Task<AdminUserDto> UpdateAdminAsync(AdminActor actor, long adminUserId, UpdateAdminUserRequest request, CancellationToken cancellationToken = default);
    Task<AdminUserDto> SetAdminActiveAsync(AdminActor actor, long adminUserId, bool isActive, CancellationToken cancellationToken = default);
}
