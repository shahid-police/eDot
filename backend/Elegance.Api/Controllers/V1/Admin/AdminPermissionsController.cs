using Elegance.Api.Auth;
using Elegance.Application.Rbac;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Elegance.Api.Controllers.V1.Admin;

[ApiController]
[Authorize(Policy = AdminPolicies.Roles)]
[Route("api/v1/admin/permissions")]
public class AdminPermissionsController(IRoleService roleService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<PermissionDto>>> List(CancellationToken cancellationToken)
    {
        return Ok(await roleService.ListPermissionsAsync(cancellationToken));
    }
}
