using Elegance.Domain.Admin;

namespace Elegance.Domain.Rbac;

// Per-admin permission override on top of whatever their roles already grant - IsGranted=true adds
// a permission the admin's roles don't carry, IsGranted=false revokes one a role would otherwise
// grant. Empty by default; most admins never have an override row at all.
public class AdminUserPermission
{
    public long AdminUserId { get; set; }
    public AdminUser AdminUser { get; set; } = null!;

    public long PermissionId { get; set; }
    public Permission Permission { get; set; } = null!;

    public bool IsGranted { get; set; }
    public long? AssignedByAdminUserId { get; set; }
    public DateTime AssignedAt { get; set; }
}
