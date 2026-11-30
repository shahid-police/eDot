using Elegance.Domain.Admin;
using Elegance.Domain.Rbac;
using Elegance.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Elegance.Tests.TestSupport;

public static class TestAdmin
{
    public static async Task<AdminUser> CreateAsync(
        EleganceDbContext db,
        string email = "admin@test.local",
        string password = "Correct-Horse-Battery-Staple-1",
        string role = "SuperAdmin")
    {
        var hasher = new PasswordHasher<AdminUser>();
        var admin = new AdminUser
        {
            Email = email,
            PasswordHash = string.Empty,
            FirstName = "Test",
            LastName = "Admin",
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
        };
        admin.PasswordHash = hasher.HashPassword(admin, password);

        db.AdminUsers.Add(admin);
        await db.SaveChangesAsync();

        var roleId = await db.Roles.Where(r => r.Name == role).Select(r => r.Id).FirstAsync();
        db.AdminUserRoles.Add(new AdminUserRole { AdminUserId = admin.Id, RoleId = roleId, AssignedAt = DateTime.UtcNow });
        await db.SaveChangesAsync();

        return admin;
    }
}
