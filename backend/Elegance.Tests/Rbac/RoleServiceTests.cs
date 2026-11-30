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

public class RoleServiceTests
{
    private static RoleService CreateService(SqliteTestDb db) =>
        new(db.Context, new AuditLogService(db.Context), new AdminPermissionCache(new MemoryCache(new MemoryCacheOptions())));

    private static async Task<long> RoleIdAsync(SqliteTestDb db, string name) =>
        await db.Context.Roles.Where(r => r.Name == name).Select(r => r.Id).FirstAsync();

    [Fact]
    public async Task SuperAdmin_can_create_a_custom_role_with_a_scoped_permission_set()
    {
        using var db = new SqliteTestDb();
        var superAdmin = await TestAdmin.CreateAsync(db.Context, email: "super@test.local");
        var service = CreateService(db);
        var actor = new AdminActor(superAdmin.Id, superAdmin.Email);

        var role = await service.CreateRoleAsync(actor, new RoleRequest { Name = "OrdersOnly", Description = "Can only view orders." });
        var updated = await service.SetRolePermissionsAsync(actor, role.Id, new SetRolePermissionsRequest { PermissionKeys = ["orders.view"] });

        Assert.False(updated.IsSystemRole);
        Assert.Equal(["orders.view"], updated.PermissionKeys);
    }

    [Fact]
    public async Task SetRolePermissions_rejects_an_unknown_permission_key()
    {
        using var db = new SqliteTestDb();
        var superAdmin = await TestAdmin.CreateAsync(db.Context, email: "super@test.local");
        var service = CreateService(db);
        var actor = new AdminActor(superAdmin.Id, superAdmin.Email);
        var role = await service.CreateRoleAsync(actor, new RoleRequest { Name = "Custom" });

        var ex = await Assert.ThrowsAsync<ApplicationFailure>(() =>
            service.SetRolePermissionsAsync(actor, role.Id, new SetRolePermissionsRequest { PermissionKeys = ["not.a.real.key"] }));

        Assert.Equal(FailureKind.Validation, ex.Kind);
    }

    [Fact]
    public async Task An_ordinary_admin_cannot_grant_the_super_admin_role()
    {
        using var db = new SqliteTestDb();
        var ordinaryAdmin = await TestAdmin.CreateAsync(db.Context, email: "admin@test.local", role: "Admin");
        var target = await TestAdmin.CreateAsync(db.Context, email: "target@test.local", role: "CatalogManager");
        var service = CreateService(db);
        var actor = new AdminActor(ordinaryAdmin.Id, ordinaryAdmin.Email);
        var superAdminRoleId = await RoleIdAsync(db, "SuperAdmin");

        var ex = await Assert.ThrowsAsync<ApplicationFailure>(() =>
            service.AssignRoleToAdminAsync(actor, target.Id, superAdminRoleId));

        Assert.Equal(FailureKind.Unauthorized, ex.Kind);
    }

    [Fact]
    public async Task A_super_admin_can_grant_the_super_admin_role_to_another_admin()
    {
        using var db = new SqliteTestDb();
        var superAdmin = await TestAdmin.CreateAsync(db.Context, email: "super@test.local");
        var target = await TestAdmin.CreateAsync(db.Context, email: "target@test.local", role: "CatalogManager");
        var service = CreateService(db);
        var actor = new AdminActor(superAdmin.Id, superAdmin.Email);
        var superAdminRoleId = await RoleIdAsync(db, "SuperAdmin");

        await service.AssignRoleToAdminAsync(actor, target.Id, superAdminRoleId);

        var effective = await service.GetEffectivePermissionsAsync(target.Id);
        Assert.Contains("SuperAdmin", effective.RoleNames);
    }

    [Fact]
    public async Task The_last_active_super_admin_cannot_have_the_role_removed()
    {
        using var db = new SqliteTestDb();
        var superAdmin = await TestAdmin.CreateAsync(db.Context, email: "super@test.local");
        var service = CreateService(db);
        var actor = new AdminActor(superAdmin.Id, superAdmin.Email);
        var superAdminRoleId = await RoleIdAsync(db, "SuperAdmin");

        var ex = await Assert.ThrowsAsync<ApplicationFailure>(() =>
            service.RemoveRoleFromAdminAsync(actor, superAdmin.Id, superAdminRoleId));

        Assert.Equal(FailureKind.Validation, ex.Kind);
    }

    [Fact]
    public async Task A_second_active_super_admin_allows_the_role_to_be_removed_from_the_first()
    {
        using var db = new SqliteTestDb();
        var superAdminA = await TestAdmin.CreateAsync(db.Context, email: "super-a@test.local");
        var superAdminB = await TestAdmin.CreateAsync(db.Context, email: "super-b@test.local");
        var service = CreateService(db);
        var actor = new AdminActor(superAdminA.Id, superAdminA.Email);
        var superAdminRoleId = await RoleIdAsync(db, "SuperAdmin");

        await service.RemoveRoleFromAdminAsync(actor, superAdminA.Id, superAdminRoleId);

        var effective = await service.GetEffectivePermissionsAsync(superAdminA.Id);
        Assert.DoesNotContain("SuperAdmin", effective.RoleNames);
        _ = superAdminB;
    }

    [Fact]
    public async Task Builtin_roles_cannot_be_deleted()
    {
        using var db = new SqliteTestDb();
        var superAdmin = await TestAdmin.CreateAsync(db.Context, email: "super@test.local");
        var service = CreateService(db);
        var actor = new AdminActor(superAdmin.Id, superAdmin.Email);
        var catalogManagerRoleId = await RoleIdAsync(db, "CatalogManager");

        var ex = await Assert.ThrowsAsync<ApplicationFailure>(() => service.DeleteRoleAsync(actor, catalogManagerRoleId));

        Assert.Equal(FailureKind.Validation, ex.Kind);
    }

    [Fact]
    public async Task Existing_role_seed_reproduces_every_pre_migration_admin_role_access()
    {
        using var db = new SqliteTestDb();
        var superAdmin = await TestAdmin.CreateAsync(db.Context, email: "super@test.local");
        var service = CreateService(db);

        var catalogManager = await TestAdmin.CreateAsync(db.Context, email: "catalog@test.local", role: "CatalogManager");
        var orderManager = await TestAdmin.CreateAsync(db.Context, email: "order@test.local", role: "OrderManager");
        var inventoryManager = await TestAdmin.CreateAsync(db.Context, email: "inventory@test.local", role: "InventoryManager");
        var contentManager = await TestAdmin.CreateAsync(db.Context, email: "content@test.local", role: "ContentManager");

        var catalogPerms = await service.GetEffectivePermissionsAsync(catalogManager.Id);
        Assert.Contains("Catalog", catalogPerms.Modules);
        Assert.Contains("Vendors", catalogPerms.Modules);
        Assert.DoesNotContain("Orders", catalogPerms.Modules);

        var orderPerms = await service.GetEffectivePermissionsAsync(orderManager.Id);
        Assert.Contains("Orders", orderPerms.Modules);
        Assert.Contains("Customers", orderPerms.Modules);
        Assert.DoesNotContain("Catalog", orderPerms.Modules);

        var inventoryPerms = await service.GetEffectivePermissionsAsync(inventoryManager.Id);
        Assert.Contains("Inventory", inventoryPerms.Modules);
        Assert.DoesNotContain("Orders", inventoryPerms.Modules);

        var contentPerms = await service.GetEffectivePermissionsAsync(contentManager.Id);
        Assert.Empty(contentPerms.Modules);

        _ = superAdmin;
    }
}
