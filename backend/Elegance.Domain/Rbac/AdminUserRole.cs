using Elegance.Domain.Admin;

namespace Elegance.Domain.Rbac;

// Replaces the old AdminRoleAssignment<->AdminRole(enum) join - Role is now a real, editable row
// instead of a fixed enum value, so a Super Admin can create and assign custom roles.
public class AdminUserRole
{
    public long AdminUserId { get; set; }
    public AdminUser AdminUser { get; set; } = null!;

    public long RoleId { get; set; }
    public Role Role { get; set; } = null!;

    public long? AssignedByAdminUserId { get; set; }
    public DateTime AssignedAt { get; set; }
}
