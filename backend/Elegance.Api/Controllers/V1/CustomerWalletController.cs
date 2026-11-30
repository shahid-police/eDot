using Elegance.Api.Auth;
using Elegance.Application.Common;
using Elegance.Application.Wallet;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Elegance.Api.Controllers.V1;

[ApiController]
[Authorize(Roles = "Customer")]
[Route("api/v1/customers/me/wallet")]
public class CustomerWalletController(ICustomerWalletService walletService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<CustomerWalletDto>> Get(CancellationToken cancellationToken)
    {
        return Ok(await walletService.GetWalletAsync(User.GetCustomerId(), cancellationToken));
    }

    [HttpGet("transactions")]
    public async Task<ActionResult<PagedResult<WalletTransactionDto>>> ListTransactions(
        [FromQuery] int page, [FromQuery] int pageSize, CancellationToken cancellationToken)
    {
        return Ok(await walletService.ListTransactionsAsync(User.GetCustomerId(), page == 0 ? 1 : page, pageSize == 0 ? 20 : pageSize, cancellationToken));
    }
}
