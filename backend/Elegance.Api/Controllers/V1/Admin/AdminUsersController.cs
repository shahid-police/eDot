using Elegance.Api.Auth;
using Elegance.Application.Common;
using Elegance.Application.Rbac;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Elegance.Api.Controllers.V1.Admin;

[ApiController]
[Authorize(Policy = AdminPolicies.Roles)]
[Route("api/v1/admin/users")]
public class AdminUsersController(IAdminUserService adminUserService, IRoleService roleService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<AdminUserDto>>> List([FromQuery] AdminUserQuery query, CancellationToken cancellationToken)
    {
        return Ok(await adminUserService.ListAdminsAsync(query, cancellationToken));
    }

    [HttpGet("{adminUserId:long}")]
    public async Task<ActionResult<AdminUserDto>> Get(long adminUserId, CancellationToken cancellationToken)
    {
        return Ok(await adminUserService.GetAdminAsync(adminUserId, cancellationToken));
    }

    [HttpPost]
    public async Task<ActionResult<AdminUserDto>> Create([FromBody] CreateAdminUserRequest request, CancellationToken cancellationToken)
    {
        var admin = await adminUserService.CreateAdminAsync(User.GetAdminActor(), request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, admin);
    }

    [HttpPut("{adminUserId:long}")]
    public async Task<ActionResult<AdminUserDto>> Update(long adminUserId, [FromBody] UpdateAdminUserRequest request, CancellationToken cancellationToken)
    {
        return Ok(await adminUserService.UpdateAdminAsync(User.GetAdminActor(), adminUserId, request, cancellationToken));
    }

    [HttpPut("{adminUserId:long}/active")]
    public async Task<ActionResult<AdminUserDto>> SetActive(long adminUserId, [FromBody] SetAdminUserActiveRequest request, CancellationToken cancellationToken)
    {
        return Ok(await adminUserService.SetAdminActiveAsync(User.GetAdminActor(), adminUserId, request.IsActive, cancellationToken));
    }

    [HttpPost("{adminUserId:long}/roles/{roleId:long}")]
    public async Task<IActionResult> AssignRole(long adminUserId, long roleId, CancellationToken cancellationToken)
    {
        await roleService.AssignRoleToAdminAsync(User.GetAdminActor(), adminUserId, roleId, cancellationToken);
        return NoContent();
    }

    [HttpDelete("{adminUserId:long}/roles/{roleId:long}")]
    public async Task<IActionResult> RemoveRole(long adminUserId, long roleId, CancellationToken cancellationToken)
    {
        await roleService.RemoveRoleFromAdminAsync(User.GetAdminActor(), adminUserId, roleId, cancellationToken);
        return NoContent();
    }
}
