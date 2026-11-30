using Elegance.Domain.Rbac;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Elegance.Infrastructure.Persistence.EntityConfigurations;

// Static permission catalog + role->permission mapping, seeded via EF HasData so it is created by
// both `dotnet ef database update` (migration InsertData) and EnsureCreatedAsync (used by the test
// host) without any imperative startup seeder. The role->permission sets below exactly mirror what
// Elegance.Api/Auth/AdminPolicies.cs granted each AdminRole enum value before this migration, so
// every existing admin keeps identical access on day one.
internal static class RbacSeedData
{
    public static readonly (long Id, string Key, string DisplayName, string Module)[] Permissions =
    [
        (1, "users.view", "View admin users", "Rbac"),
        (2, "users.create", "Create admin users", "Rbac"),
        (3, "users.update", "Update admin users", "Rbac"),
        (4, "users.suspend", "Suspend/activate admin users", "Rbac"),
        (5, "roles.view", "View roles", "Rbac"),
        (6, "roles.create", "Create roles", "Rbac"),
        (7, "roles.update", "Update roles", "Rbac"),
        (8, "roles.assign", "Assign roles to admin users", "Rbac"),
        (9, "permissions.manage", "Assign permissions to roles", "Rbac"),
        (10, "products.view", "View products", "Catalog"),
        (11, "products.create", "Create products", "Catalog"),
        (12, "products.update", "Update products", "Catalog"),
        (13, "products.approve", "Approve vendor product submissions", "Catalog"),
        (14, "products.publish", "Publish vendor images to products", "Catalog"),
        (15, "products.delete", "Delete products", "Catalog"),
        (16, "products.restore", "Restore deleted products", "Catalog"),
        (17, "vendors.view", "View vendors", "Vendors"),
        (18, "vendors.create", "Create vendors", "Vendors"),
        (19, "vendors.update", "Update vendors", "Vendors"),
        (20, "orders.view", "View orders", "Orders"),
        (21, "orders.manage", "Manage orders", "Orders"),
        (22, "inventory.view", "View inventory", "Inventory"),
        (23, "inventory.manage", "Manage inventory", "Inventory"),
        (24, "customers.view", "View customers", "Customers"),
        (25, "customers.manage", "Manage customers", "Customers"),
        (26, "promoters.view", "View promoters", "Marketing"),
        (27, "promoters.create", "Create promoters", "Marketing"),
        (28, "promoters.update", "Update promoters", "Marketing"),
        (29, "promoter.sales.view", "View promoter referred sales", "Marketing"),
        (30, "promoter.commissions.view", "View promoter commissions", "Marketing"),
        (31, "promoter.commissions.approve", "Approve/reverse promoter commissions", "Marketing"),
        (32, "audit.view", "View audit logs", "Audit"),
        (33, "wallet.view", "View customer wallets", "Wallet"),
        (34, "wallet.configure", "Configure wallet/loyalty settings", "Wallet"),
        (35, "wallet.adjust", "Manually adjust a customer wallet", "Wallet"),
        (36, "wallet.redeem", "Allow wallet redemption at checkout", "Wallet"),
        (37, "reports.view", "View reports", "Reports"),
        (38, "analytics.view", "View analytics", "Reports"),
        (39, "settings.manage", "Manage application settings", "Settings"),
    ];

    public static readonly (long Id, string Name, string Description, bool IsSystemRole, string[] Modules)[] Roles =
    [
        (1, "SuperAdmin", "Full system authority.", true, ["*"]),
        (2, "Admin", "Full operational authority (cannot grant/revoke SuperAdmin).", true, ["*"]),
        (3, "CatalogManager", "Manages products and vendors.", true, ["Catalog", "Vendors"]),
        (4, "OrderManager", "Manages orders and customers.", true, ["Orders", "Customers"]),
        (5, "InventoryManager", "Manages inventory.", true, ["Inventory"]),
        (6, "ContentManager", "Reserved for No-Shop content management.", true, []),
    ];
}

public class RoleConfiguration : IEntityTypeConfiguration<Role>
{
    public void Configure(EntityTypeBuilder<Role> builder)
    {
        builder.ToTable("roles");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.Name).HasMaxLength(50).IsRequired();
        builder.HasIndex(r => r.Name).IsUnique();
        builder.Property(r => r.Description).HasMaxLength(300);

        var now = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        builder.HasData(RbacSeedData.Roles.Select(r => new Role
        {
            Id = r.Id,
            Name = r.Name,
            Description = r.Description,
            IsSystemRole = r.IsSystemRole,
            IsActive = true,
            CreatedAt = now,
            UpdatedAt = now,
        }));
    }
}

public class PermissionConfiguration : IEntityTypeConfiguration<Permission>
{
    public void Configure(EntityTypeBuilder<Permission> builder)
    {
        builder.ToTable("permissions");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.PermissionKey).HasMaxLength(60).IsRequired();
        builder.HasIndex(p => p.PermissionKey).IsUnique();
        builder.Property(p => p.DisplayName).HasMaxLength(150).IsRequired();
        builder.Property(p => p.Module).HasMaxLength(40).IsRequired();
        builder.HasIndex(p => p.Module);

        builder.HasData(RbacSeedData.Permissions.Select(p => new Permission
        {
            Id = p.Id,
            PermissionKey = p.Key,
            DisplayName = p.DisplayName,
            Module = p.Module,
        }));
    }
}

public class RolePermissionConfiguration : IEntityTypeConfiguration<RolePermission>
{
    public void Configure(EntityTypeBuilder<RolePermission> builder)
    {
        builder.ToTable("role_permissions");
        builder.HasKey(rp => new { rp.RoleId, rp.PermissionId });

        builder.HasOne(rp => rp.Role)
            .WithMany(r => r.Permissions)
            .HasForeignKey(rp => rp.RoleId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(rp => rp.Permission)
            .WithMany()
            .HasForeignKey(rp => rp.PermissionId)
            .OnDelete(DeleteBehavior.Cascade);

        var seeded =
            from role in RbacSeedData.Roles
            from permission in RbacSeedData.Permissions
            where role.Modules.Contains("*") || role.Modules.Contains(permission.Module)
            select new RolePermission { RoleId = role.Id, PermissionId = permission.Id };

        builder.HasData(seeded);
    }
}

public class AdminUserRoleConfiguration : IEntityTypeConfiguration<AdminUserRole>
{
    public void Configure(EntityTypeBuilder<AdminUserRole> builder)
    {
        builder.ToTable("admin_user_roles");
        builder.HasKey(r => new { r.AdminUserId, r.RoleId });

        builder.HasOne(r => r.AdminUser)
            .WithMany(u => u.UserRoles)
            .HasForeignKey(r => r.AdminUserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(r => r.Role)
            .WithMany(role => role.UserRoles)
            .HasForeignKey(r => r.RoleId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class AdminUserPermissionConfiguration : IEntityTypeConfiguration<AdminUserPermission>
{
    public void Configure(EntityTypeBuilder<AdminUserPermission> builder)
    {
        builder.ToTable("admin_user_permissions");
        builder.HasKey(p => new { p.AdminUserId, p.PermissionId });

        builder.HasOne(p => p.AdminUser)
            .WithMany()
            .HasForeignKey(p => p.AdminUserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(p => p.Permission)
            .WithMany()
            .HasForeignKey(p => p.PermissionId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
