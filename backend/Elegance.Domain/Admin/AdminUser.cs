using Elegance.Domain.Rbac;

namespace Elegance.Domain.Admin;

public class AdminUser
{
    public long Id { get; set; }
    public required string Email { get; set; }
    public required string PasswordHash { get; set; }
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public ICollection<AdminUserRole> UserRoles { get; set; } = [];
}
