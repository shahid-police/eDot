using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Elegance.Application.Admin;
using Elegance.Application.Rbac;
using Elegance.Infrastructure.Persistence;
using Elegance.Infrastructure.Rbac;
using Elegance.Tests.TestSupport;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Elegance.Tests.Rbac;

// HTTP-level tests proving the new data-driven permission system actually gates real endpoints -
// the thing a compiled-in enum/role list used to do - without needing any controller changes.
public class PermissionPolicyHttpTests : IAsyncDisposable
{
    private const string Password = "Correct-Horse-Battery-Staple-1";
    private readonly AdminApiFactory _factory = new();

    private async Task<HttpClient> CreateClientAsync()
    {
        await _factory.InitializeDatabaseAsync();
        return _factory.CreateClient();
    }

    [Fact]
    public async Task A_custom_role_with_only_orders_view_can_reach_orders_but_not_catalog()
    {
        var client = await CreateClientAsync();

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<EleganceDbContext>();
        var roleService = scope.ServiceProvider.GetRequiredService<IRoleService>();

        var admin = await TestAdmin.CreateAsync(db, email: "orders-only@test.local", password: Password, role: "ContentManager");
        var superAdminId = (await db.Roles.Where(r => r.Name == "SuperAdmin").Select(r => r.Id).FirstAsync());
        _ = superAdminId;

        var role = await roleService.CreateRoleAsync(new AdminActor(0, "system"), new RoleRequest { Name = "OrdersViewerOnly" });
        await roleService.SetRolePermissionsAsync(new AdminActor(0, "system"), role.Id, new SetRolePermissionsRequest { PermissionKeys = ["orders.view"] });
        await roleService.AssignRoleToAdminAsync(new AdminActor(0, "system"), admin.Id, role.Id);

        var loginResponse = await client.PostAsJsonAsync("/api/v1/admin/auth/login", new { email = admin.Email, password = Password });
        var login = (await loginResponse.Content.ReadFromJsonAsync<AdminLoginResult>())!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login.Session!.AccessToken);

        var ordersResponse = await client.GetAsync("/api/v1/admin/orders");
        Assert.Equal(HttpStatusCode.OK, ordersResponse.StatusCode);

        var categoriesResponse = await client.GetAsync("/api/v1/admin/categories");
        Assert.Equal(HttpStatusCode.Forbidden, categoriesResponse.StatusCode);
    }

    [Fact]
    public async Task Every_admin_can_reach_the_dashboard_regardless_of_role()
    {
        var client = await CreateClientAsync();
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<EleganceDbContext>();
        var admin = await TestAdmin.CreateAsync(db, email: "content@test.local", password: Password, role: "ContentManager");

        var loginResponse = await client.PostAsJsonAsync("/api/v1/admin/auth/login", new { email = admin.Email, password = Password });
        var login = (await loginResponse.Content.ReadFromJsonAsync<AdminLoginResult>())!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login.Session!.AccessToken);

        var dashboardResponse = await client.GetAsync("/api/v1/admin/dashboard");
        Assert.Equal(HttpStatusCode.OK, dashboardResponse.StatusCode);

        var categoriesResponse = await client.GetAsync("/api/v1/admin/categories");
        Assert.Equal(HttpStatusCode.Forbidden, categoriesResponse.StatusCode);
    }

    [Fact]
    public async Task My_effective_permissions_endpoint_reflects_an_assigned_custom_role()
    {
        var client = await CreateClientAsync();
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<EleganceDbContext>();
        var roleService = scope.ServiceProvider.GetRequiredService<IRoleService>();
        var admin = await TestAdmin.CreateAsync(db, email: "custom@test.local", password: Password, role: "ContentManager");

        var role = await roleService.CreateRoleAsync(new AdminActor(0, "system"), new RoleRequest { Name = "InventoryViewerOnly" });
        await roleService.SetRolePermissionsAsync(new AdminActor(0, "system"), role.Id, new SetRolePermissionsRequest { PermissionKeys = ["inventory.view"] });
        await roleService.AssignRoleToAdminAsync(new AdminActor(0, "system"), admin.Id, role.Id);

        var loginResponse = await client.PostAsJsonAsync("/api/v1/admin/auth/login", new { email = admin.Email, password = Password });
        var login = (await loginResponse.Content.ReadFromJsonAsync<AdminLoginResult>())!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login.Session!.AccessToken);

        var response = await client.GetAsync("/api/v1/admin/me/permissions");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var permissions = await response.Content.ReadFromJsonAsync<EffectivePermissionsDto>();
        Assert.Contains("inventory.view", permissions!.PermissionKeys);
        Assert.Contains("Inventory", permissions.Modules);
    }

    public async ValueTask DisposeAsync()
    {
        await _factory.DisposeAsync();
    }
}
