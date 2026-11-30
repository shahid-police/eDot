using System;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace Elegance.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddRbacCore : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "permissions",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    PermissionKey = table.Column<string>(type: "varchar(60)", maxLength: 60, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    DisplayName = table.Column<string>(type: "varchar(150)", maxLength: 150, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Module = table.Column<string>(type: "varchar(40)", maxLength: 40, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_permissions", x => x.Id);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "roles",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    Name = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Description = table.Column<string>(type: "varchar(300)", maxLength: 300, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    IsSystemRole = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    IsActive = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_roles", x => x.Id);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "admin_user_permissions",
                columns: table => new
                {
                    AdminUserId = table.Column<long>(type: "bigint", nullable: false),
                    PermissionId = table.Column<long>(type: "bigint", nullable: false),
                    IsGranted = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    AssignedByAdminUserId = table.Column<long>(type: "bigint", nullable: true),
                    AssignedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_admin_user_permissions", x => new { x.AdminUserId, x.PermissionId });
                    table.ForeignKey(
                        name: "FK_admin_user_permissions_admin_users_AdminUserId",
                        column: x => x.AdminUserId,
                        principalTable: "admin_users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_admin_user_permissions_permissions_PermissionId",
                        column: x => x.PermissionId,
                        principalTable: "permissions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "admin_user_roles",
                columns: table => new
                {
                    AdminUserId = table.Column<long>(type: "bigint", nullable: false),
                    RoleId = table.Column<long>(type: "bigint", nullable: false),
                    AssignedByAdminUserId = table.Column<long>(type: "bigint", nullable: true),
                    AssignedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_admin_user_roles", x => new { x.AdminUserId, x.RoleId });
                    table.ForeignKey(
                        name: "FK_admin_user_roles_admin_users_AdminUserId",
                        column: x => x.AdminUserId,
                        principalTable: "admin_users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_admin_user_roles_roles_RoleId",
                        column: x => x.RoleId,
                        principalTable: "roles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "role_permissions",
                columns: table => new
                {
                    RoleId = table.Column<long>(type: "bigint", nullable: false),
                    PermissionId = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_role_permissions", x => new { x.RoleId, x.PermissionId });
                    table.ForeignKey(
                        name: "FK_role_permissions_permissions_PermissionId",
                        column: x => x.PermissionId,
                        principalTable: "permissions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_role_permissions_roles_RoleId",
                        column: x => x.RoleId,
                        principalTable: "roles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.InsertData(
                table: "permissions",
                columns: new[] { "Id", "DisplayName", "Module", "PermissionKey" },
                values: new object[,]
                {
                    { 1L, "View admin users", "Rbac", "users.view" },
                    { 2L, "Create admin users", "Rbac", "users.create" },
                    { 3L, "Update admin users", "Rbac", "users.update" },
                    { 4L, "Suspend/activate admin users", "Rbac", "users.suspend" },
                    { 5L, "View roles", "Rbac", "roles.view" },
                    { 6L, "Create roles", "Rbac", "roles.create" },
                    { 7L, "Update roles", "Rbac", "roles.update" },
                    { 8L, "Assign roles to admin users", "Rbac", "roles.assign" },
                    { 9L, "Assign permissions to roles", "Rbac", "permissions.manage" },
                    { 10L, "View products", "Catalog", "products.view" },
                    { 11L, "Create products", "Catalog", "products.create" },
                    { 12L, "Update products", "Catalog", "products.update" },
                    { 13L, "Approve vendor product submissions", "Catalog", "products.approve" },
                    { 14L, "Publish vendor images to products", "Catalog", "products.publish" },
                    { 15L, "Delete products", "Catalog", "products.delete" },
                    { 16L, "Restore deleted products", "Catalog", "products.restore" },
                    { 17L, "View vendors", "Vendors", "vendors.view" },
                    { 18L, "Create vendors", "Vendors", "vendors.create" },
                    { 19L, "Update vendors", "Vendors", "vendors.update" },
                    { 20L, "View orders", "Orders", "orders.view" },
                    { 21L, "Manage orders", "Orders", "orders.manage" },
                    { 22L, "View inventory", "Inventory", "inventory.view" },
                    { 23L, "Manage inventory", "Inventory", "inventory.manage" },
                    { 24L, "View customers", "Customers", "customers.view" },
                    { 25L, "Manage customers", "Customers", "customers.manage" },
                    { 26L, "View promoters", "Marketing", "promoters.view" },
                    { 27L, "Create promoters", "Marketing", "promoters.create" },
                    { 28L, "Update promoters", "Marketing", "promoters.update" },
                    { 29L, "View promoter referred sales", "Marketing", "promoter.sales.view" },
                    { 30L, "View promoter commissions", "Marketing", "promoter.commissions.view" },
                    { 31L, "Approve/reverse promoter commissions", "Marketing", "promoter.commissions.approve" },
                    { 32L, "View audit logs", "Audit", "audit.view" },
                    { 33L, "View customer wallets", "Wallet", "wallet.view" },
                    { 34L, "Configure wallet/loyalty settings", "Wallet", "wallet.configure" },
                    { 35L, "Manually adjust a customer wallet", "Wallet", "wallet.adjust" },
                    { 36L, "Allow wallet redemption at checkout", "Wallet", "wallet.redeem" },
                    { 37L, "View reports", "Reports", "reports.view" },
                    { 38L, "View analytics", "Reports", "analytics.view" },
                    { 39L, "Manage application settings", "Settings", "settings.manage" }
                });

            migrationBuilder.InsertData(
                table: "roles",
                columns: new[] { "Id", "CreatedAt", "Description", "IsActive", "IsSystemRole", "Name", "UpdatedAt" },
                values: new object[,]
                {
                    { 1L, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Full system authority.", true, true, "SuperAdmin", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 2L, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Full operational authority (cannot grant/revoke SuperAdmin).", true, true, "Admin", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 3L, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Manages products and vendors.", true, true, "CatalogManager", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 4L, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Manages orders and customers.", true, true, "OrderManager", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 5L, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Manages inventory.", true, true, "InventoryManager", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) },
                    { 6L, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Reserved for No-Shop content management.", true, true, "ContentManager", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc) }
                });

            migrationBuilder.InsertData(
                table: "role_permissions",
                columns: new[] { "PermissionId", "RoleId" },
                values: new object[,]
                {
                    { 1L, 1L },
                    { 2L, 1L },
                    { 3L, 1L },
                    { 4L, 1L },
                    { 5L, 1L },
                    { 6L, 1L },
                    { 7L, 1L },
                    { 8L, 1L },
                    { 9L, 1L },
                    { 10L, 1L },
                    { 11L, 1L },
                    { 12L, 1L },
                    { 13L, 1L },
                    { 14L, 1L },
                    { 15L, 1L },
                    { 16L, 1L },
                    { 17L, 1L },
                    { 18L, 1L },
                    { 19L, 1L },
                    { 20L, 1L },
                    { 21L, 1L },
                    { 22L, 1L },
                    { 23L, 1L },
                    { 24L, 1L },
                    { 25L, 1L },
                    { 26L, 1L },
                    { 27L, 1L },
                    { 28L, 1L },
                    { 29L, 1L },
                    { 30L, 1L },
                    { 31L, 1L },
                    { 32L, 1L },
                    { 33L, 1L },
                    { 34L, 1L },
                    { 35L, 1L },
                    { 36L, 1L },
                    { 37L, 1L },
                    { 38L, 1L },
                    { 39L, 1L },
                    { 1L, 2L },
                    { 2L, 2L },
                    { 3L, 2L },
                    { 4L, 2L },
                    { 5L, 2L },
                    { 6L, 2L },
                    { 7L, 2L },
                    { 8L, 2L },
                    { 9L, 2L },
                    { 10L, 2L },
                    { 11L, 2L },
                    { 12L, 2L },
                    { 13L, 2L },
                    { 14L, 2L },
                    { 15L, 2L },
                    { 16L, 2L },
                    { 17L, 2L },
                    { 18L, 2L },
                    { 19L, 2L },
                    { 20L, 2L },
                    { 21L, 2L },
                    { 22L, 2L },
                    { 23L, 2L },
                    { 24L, 2L },
                    { 25L, 2L },
                    { 26L, 2L },
                    { 27L, 2L },
                    { 28L, 2L },
                    { 29L, 2L },
                    { 30L, 2L },
                    { 31L, 2L },
                    { 32L, 2L },
                    { 33L, 2L },
                    { 34L, 2L },
                    { 35L, 2L },
                    { 36L, 2L },
                    { 37L, 2L },
                    { 38L, 2L },
                    { 39L, 2L },
                    { 10L, 3L },
                    { 11L, 3L },
                    { 12L, 3L },
                    { 13L, 3L },
                    { 14L, 3L },
                    { 15L, 3L },
                    { 16L, 3L },
                    { 17L, 3L },
                    { 18L, 3L },
                    { 19L, 3L },
                    { 20L, 4L },
                    { 21L, 4L },
                    { 24L, 4L },
                    { 25L, 4L },
                    { 22L, 5L },
                    { 23L, 5L }
                });

            migrationBuilder.CreateIndex(
                name: "IX_admin_user_permissions_PermissionId",
                table: "admin_user_permissions",
                column: "PermissionId");

            migrationBuilder.CreateIndex(
                name: "IX_admin_user_roles_RoleId",
                table: "admin_user_roles",
                column: "RoleId");

            migrationBuilder.CreateIndex(
                name: "IX_permissions_Module",
                table: "permissions",
                column: "Module");

            migrationBuilder.CreateIndex(
                name: "IX_permissions_PermissionKey",
                table: "permissions",
                column: "PermissionKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_role_permissions_PermissionId",
                table: "role_permissions",
                column: "PermissionId");

            migrationBuilder.CreateIndex(
                name: "IX_roles_Name",
                table: "roles",
                column: "Name",
                unique: true);

            // Data-migrate the old enum-based assignments into the new Role-based join before
            // dropping the table they came from - role Name values above exactly match the old
            // AdminRole enum's ToString() representation (both use the same 6 identifiers), and
            // admin_role_assignments.Role was already stored as that same string via
            // HasConversion<string>(), so this is a straight name-to-id join, not a remapping.
            migrationBuilder.Sql(@"
                INSERT INTO admin_user_roles (AdminUserId, RoleId, AssignedByAdminUserId, AssignedAt)
                SELECT ara.AdminUserId, r.Id, NULL, UTC_TIMESTAMP(6)
                FROM admin_role_assignments ara
                JOIN roles r ON r.Name = ara.Role;");

            migrationBuilder.DropTable(
                name: "admin_role_assignments");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "admin_user_permissions");

            migrationBuilder.DropTable(
                name: "admin_user_roles");

            migrationBuilder.DropTable(
                name: "role_permissions");

            migrationBuilder.DropTable(
                name: "permissions");

            migrationBuilder.DropTable(
                name: "roles");

            migrationBuilder.CreateTable(
                name: "admin_role_assignments",
                columns: table => new
                {
                    AdminUserId = table.Column<long>(type: "bigint", nullable: false),
                    Role = table.Column<string>(type: "varchar(30)", maxLength: 30, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_admin_role_assignments", x => new { x.AdminUserId, x.Role });
                    table.ForeignKey(
                        name: "FK_admin_role_assignments_admin_users_AdminUserId",
                        column: x => x.AdminUserId,
                        principalTable: "admin_users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");
        }
    }
}
