using Elegance.Api.Auth;
using Elegance.Application.Common;
using Elegance.Application.Wallet;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Elegance.Api.Controllers.V1.Admin;

[ApiController]
[Authorize(Policy = AdminPolicies.Wallet)]
[Route("api/v1/admin/wallet")]
public class AdminWalletController(IAdminWalletService walletService) : ControllerBase
{
    [HttpGet("settings")]
    public async Task<ActionResult<WalletSettingsDto>> GetSettings(CancellationToken cancellationToken)
    {
        return Ok(await walletService.GetSettingsAsync(cancellationToken));
    }

    [HttpPut("settings")]
    public async Task<ActionResult<WalletSettingsDto>> UpdateSettings([FromBody] UpdateWalletSettingsRequest request, CancellationToken cancellationToken)
    {
        return Ok(await walletService.UpdateSettingsAsync(User.GetAdminActor(), request, cancellationToken));
    }

    [HttpGet("liability")]
    public async Task<ActionResult<WalletLiabilityReportDto>> GetLiability(CancellationToken cancellationToken)
    {
        return Ok(await walletService.GetLiabilityReportAsync(cancellationToken));
    }

    [HttpGet("balances")]
    public async Task<ActionResult<PagedResult<AdminWalletBalanceDto>>> ListWallets([FromQuery] AdminWalletQuery query, CancellationToken cancellationToken)
    {
        return Ok(await walletService.ListWalletsAsync(query, cancellationToken));
    }

    [HttpGet("balances/{customerId:long}")]
    public async Task<ActionResult<AdminWalletBalanceDto>> GetWallet(long customerId, CancellationToken cancellationToken)
    {
        return Ok(await walletService.GetWalletAsync(customerId, cancellationToken));
    }

    [HttpPost("balances/{customerId:long}/credit")]
    public async Task<ActionResult<AdminWalletBalanceDto>> Credit(long customerId, [FromBody] AdminWalletAdjustmentRequest request, CancellationToken cancellationToken)
    {
        return Ok(await walletService.CreditWalletAsync(User.GetAdminActor(), customerId, request, cancellationToken));
    }

    [HttpPost("balances/{customerId:long}/debit")]
    public async Task<ActionResult<AdminWalletBalanceDto>> Debit(long customerId, [FromBody] AdminWalletAdjustmentRequest request, CancellationToken cancellationToken)
    {
        return Ok(await walletService.DebitWalletAsync(User.GetAdminActor(), customerId, request, cancellationToken));
    }
}
