using Elegance.Application.Admin;
using Elegance.Application.Common;
using Elegance.Application.Rbac;
using Elegance.Infrastructure.Admin;
using Elegance.Infrastructure.Auth;
using Elegance.Infrastructure.Rbac;
using Elegance.Tests.TestSupport;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Elegance.Tests.Rbac;

public class AdminUserServiceTests
{
    private static AdminUserService CreateService(SqliteTestDb db) =>
        new(db.Context, new AuditLogService(db.Context), new AdminPermissionCache(new MemoryCache(new MemoryCacheOptions())));

    private static async Task<long> RoleIdAsync(SqliteTestDb db, string name) =>
        await db.Context.Roles.Where(r => r.Name == name).Select(r => r.Id).FirstAsync();

    [Fact]
    public async Task A_super_admin_can_create_a_new_admin_with_a_scoped_role()
    {
        using var db = new SqliteTestDb();
        var superAdmin = await TestAdmin.CreateAsync(db.Context, email: "super@test.local");
        var service = CreateService(db);
        var actor = new AdminActor(superAdmin.Id, superAdmin.Email);
        var catalogManagerRoleId = await RoleIdAsync(db, "CatalogManager");

        var created = await service.CreateAdminAsync(actor, new CreateAdminUserRequest
        {
            Email = "new-admin@test.local",
            FirstName = "New",
            LastName = "Admin",
            Password = "Correct-Horse-Battery-Staple-2",
            RoleIds = [catalogManagerRoleId],
        });

        Assert.True(created.IsActive);
        Assert.Equal(["CatalogManager"], created.Roles.Select(r => r.Name));
    }

    [Fact]
    public async Task Creating_an_admin_with_the_super_admin_role_requires_a_super_admin_actor()
    {
        using var db = new SqliteTestDb();
        var ordinaryAdmin = await TestAdmin.CreateAsync(db.Context, email: "admin@test.local", role: "Admin");
        var service = CreateService(db);
        var actor = new AdminActor(ordinaryAdmin.Id, ordinaryAdmin.Email);
        var superAdminRoleId = await RoleIdAsync(db, "SuperAdmin");

        var ex = await Assert.ThrowsAsync<ApplicationFailure>(() => service.CreateAdminAsync(actor, new CreateAdminUserRequest
        {
            Email = "new-super@test.local",
            FirstName = "New",
            LastName = "Super",
            Password = "Correct-Horse-Battery-Staple-2",
            RoleIds = [superAdminRoleId],
        }));

        Assert.Equal(FailureKind.Unauthorized, ex.Kind);
    }

    [Fact]
    public async Task The_last_active_super_admin_cannot_be_deactivated()
    {
        using var db = new SqliteTestDb();
        var superAdmin = await TestAdmin.CreateAsync(db.Context, email: "super@test.local");
        var service = CreateService(db);
        var actor = new AdminActor(superAdmin.Id, superAdmin.Email);

        var ex = await Assert.ThrowsAsync<ApplicationFailure>(() => service.SetAdminActiveAsync(actor, superAdmin.Id, false));

        Assert.Equal(FailureKind.Validation, ex.Kind);
    }

    [Fact]
    public async Task A_non_super_admin_can_be_deactivated_normally()
    {
        using var db = new SqliteTestDb();
        var superAdmin = await TestAdmin.CreateAsync(db.Context, email: "super@test.local");
        var catalogManager = await TestAdmin.CreateAsync(db.Context, email: "catalog@test.local", role: "CatalogManager");
        var service = CreateService(db);
        var actor = new AdminActor(superAdmin.Id, superAdmin.Email);

        var result = await service.SetAdminActiveAsync(actor, catalogManager.Id, false);

        Assert.False(result.IsActive);
    }
}
