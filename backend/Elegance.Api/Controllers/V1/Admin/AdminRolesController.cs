using Elegance.Api.Auth;
using Elegance.Application.Common;
using Elegance.Application.Rbac;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Elegance.Api.Controllers.V1.Admin;

[ApiController]
[Authorize(Policy = AdminPolicies.Roles)]
[Route("api/v1/admin/roles")]
public class AdminRolesController(IRoleService roleService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<RoleDto>>> List(CancellationToken cancellationToken)
    {
        return Ok(await roleService.ListRolesAsync(cancellationToken));
    }

    [HttpGet("{roleId:long}")]
    public async Task<ActionResult<RoleDto>> Get(long roleId, CancellationToken cancellationToken)
    {
        return Ok(await roleService.GetRoleAsync(roleId, cancellationToken));
    }

    [HttpPost]
    public async Task<ActionResult<RoleDto>> Create([FromBody] RoleRequest request, CancellationToken cancellationToken)
    {
        var role = await roleService.CreateRoleAsync(User.GetAdminActor(), request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, role);
    }

    [HttpPut("{roleId:long}")]
    public async Task<ActionResult<RoleDto>> Update(long roleId, [FromBody] RoleRequest request, CancellationToken cancellationToken)
    {
        return Ok(await roleService.UpdateRoleAsync(User.GetAdminActor(), roleId, request, cancellationToken));
    }

    [HttpDelete("{roleId:long}")]
    public async Task<IActionResult> Delete(long roleId, CancellationToken cancellationToken)
    {
        await roleService.DeleteRoleAsync(User.GetAdminActor(), roleId, cancellationToken);
        return NoContent();
    }

    [HttpPut("{roleId:long}/permissions")]
    public async Task<ActionResult<RoleDto>> SetPermissions(long roleId, [FromBody] SetRolePermissionsRequest request, CancellationToken cancellationToken)
    {
        return Ok(await roleService.SetRolePermissionsAsync(User.GetAdminActor(), roleId, request, cancellationToken));
    }
}
