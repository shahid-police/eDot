"use client";

import { useEffect, useState } from "react";
import { adminRequest } from "@/lib/admin/api";

const PAGE_SIZE = 25;

export default function AdminWalletsPage() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const [adjusting, setAdjusting] = useState(null); // { customerId, direction }
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    adminRequest("/wallet/balances", { query: { search: query, page, pageSize: PAGE_SIZE } })
      .then((data) => active && setResult(data))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [query, page, reload]);

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }

  function startAdjust(customerId, direction) {
    setAdjusting({ customerId, direction });
    setAmount("");
    setReason("");
    setFormError("");
  }

  async function submitAdjustment(event) {
    event.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      const path = `/wallet/balances/${adjusting.customerId}/${adjusting.direction}`;
      await adminRequest(path, { method: "POST", body: { amount: Number(amount), reason: reason.trim() } });
      setAdjusting(null);
      setReload((n) => n + 1);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE)) : 1;

  return (
    <div>
      <h1 className="h4 mb-3">Customer Wallets</h1>

      <form onSubmit={applySearch} className="d-flex gap-2 mb-3">
        <input className="form-control form-control-sm" placeholder="Name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button className="btn btn-outline-dark btn-sm" type="submit">Search</button>
      </form>

      {adjusting && (
        <form onSubmit={submitAdjustment} className="border rounded p-3 mb-4">
          <h2 className="h6 mb-3">{adjusting.direction === "credit" ? "Credit" : "Debit"} wallet for customer #{adjusting.customerId}</h2>
          {formError && <div className="alert alert-danger py-2">{formError}</div>}
          <div className="row g-2 mb-2">
            <div className="col-md-4">
              <label className="form-label small">Amount</label>
              <input type="number" min="0.01" step="0.01" className="form-control form-control-sm" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </div>
            <div className="col-md-8">
              <label className="form-label small">Reason</label>
              <input className="form-control form-control-sm" value={reason} onChange={(e) => setReason(e.target.value)} required maxLength={500} />
            </div>
          </div>
          <div className="d-flex gap-2">
            <button type="submit" className="btn btn-dark btn-sm" disabled={busy}>{busy ? "Saving..." : "Confirm"}</button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setAdjusting(null)}>Cancel</button>
          </div>
        </form>
      )}

      {error && <div className="alert alert-danger">{error}</div>}
      {!result && !error && <p>Loading...</p>}

      {result && (
        <>
          <div className="table-responsive">
            <table className="table table-sm align-middle">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Email</th>
                  <th className="text-end">Available balance</th>
                  <th className="text-end">Total credited</th>
                  <th className="text-end">Total redeemed</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {result.items.map((w) => (
                  <tr key={w.customerId}>
                    <td>{w.customerName}</td>
                    <td>{w.customerEmail}</td>
                    <td className="text-end">{w.availableBalance.toLocaleString()}</td>
                    <td className="text-end">{w.totalCredited.toLocaleString()}</td>
                    <td className="text-end">{w.totalRedeemed.toLocaleString()}</td>
                    <td>{w.status}</td>
                    <td className="text-end">
                      <div className="d-flex gap-1 justify-content-end">
                        <button type="button" className="btn btn-outline-success btn-sm" onClick={() => startAdjust(w.customerId, "credit")}>Credit</button>
                        <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => startAdjust(w.customerId, "debit")}>Debit</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {result.items.length === 0 && <tr><td colSpan={7} className="text-muted">No wallets with activity yet.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="d-flex align-items-center gap-2">
            <button className="btn btn-outline-dark btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="small">Page {page} of {totalPages}</span>
            <button className="btn btn-outline-dark btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}
    </div>
  );
}
