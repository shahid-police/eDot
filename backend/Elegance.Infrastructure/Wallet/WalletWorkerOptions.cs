namespace Elegance.Infrastructure.Wallet;

public class WalletWorkerOptions
{
    public const string SectionName = "WalletWorker";

    // Mirrors Elegance.Infrastructure.Marketing.CommissionOptions.PollIntervalSeconds - dev
    // overrides this to a few seconds so a reward's promotion to available balance doesn't
    // require actually waiting out the production default.
    public int PollIntervalSeconds { get; set; } = 900;
}
