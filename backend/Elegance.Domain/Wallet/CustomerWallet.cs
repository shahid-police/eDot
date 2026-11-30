using Elegance.Domain.Customers;

namespace Elegance.Domain.Wallet;

public enum WalletStatus
{
    Active,
    Frozen,
}

// AvailableBalance/TotalCredited/TotalRedeemed are a cache of what CustomerWalletTransaction rows
// already say, kept here so a balance check at checkout is one row read instead of summing the
// whole ledger - but the ledger (never edited in place, only appended to) is the source of truth,
// and this row must stay reconcilable against it. Version is a manual optimistic-concurrency
// counter (incremented by the service on every write, checked via EF's concurrency-token
// mechanism) - MySQL/Pomelo has no native auto-updating rowversion column, so this is the
// portable equivalent; nothing like it exists elsewhere in this codebase, so there is no existing
// pattern to copy.
public class CustomerWallet
{
    public long Id { get; set; }
    public long CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;

    public decimal AvailableBalance { get; set; }
    public decimal ReservedBalance { get; set; }
    public decimal TotalCredited { get; set; }
    public decimal TotalRedeemed { get; set; }
    public required string Currency { get; set; }
    public WalletStatus Status { get; set; } = WalletStatus.Active;

    public int Version { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public ICollection<CustomerWalletTransaction> Transactions { get; set; } = [];
}
