using Elegance.Api.Auth;
using Elegance.Application.Rbac;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Elegance.Api.Controllers.V1.Admin;

// Dashboard policy (not Roles) - any signed-in admin can read their own effective permission set,
// used by the frontend to filter the nav to sections they actually have access to.
[ApiController]
[Authorize(Policy = AdminPolicies.Dashboard)]
[Route("api/v1/admin/me")]
public class AdminMeController(IRoleService roleService) : ControllerBase
{
    [HttpGet("permissions")]
    public async Task<ActionResult<EffectivePermissionsDto>> GetPermissions(CancellationToken cancellationToken)
    {
        return Ok(await roleService.GetEffectivePermissionsAsync(User.GetAdminActor().Id, cancellationToken));
    }
}
