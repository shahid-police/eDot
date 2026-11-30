namespace Elegance.Domain.Rbac;

public class Role
{
    public long Id { get; set; }
    public required string Name { get; set; }
    public string? Description { get; set; }
    public bool IsSystemRole { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public ICollection<RolePermission> Permissions { get; set; } = [];
    public ICollection<AdminUserRole> UserRoles { get; set; } = [];
}
