"use client";
import React, { useEffect, useState } from "react";
import { getWallet, getWalletTransactions } from "@/lib/api/wallet";

const PAGE_SIZE = 10;

function formatMoney(value, currency) {
  return `${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

export default function Wallet() {
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getWallet()
      .then((data) => active && setWallet(data))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    getWalletTransactions(page, PAGE_SIZE)
      .then((data) => active && setTransactions(data))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [page]);

  const totalPages = transactions ? Math.max(1, Math.ceil(transactions.totalCount / PAGE_SIZE)) : 1;

  return (
    <div className="my-acount-content account-order">
      <h4 className="heading fw-normal">my wallet</h4>

      {error && <p className="text-danger">{error}</p>}
      {!wallet && !error && <p>Loading...</p>}

      {wallet && (
        <>
          <div className="row g-3 mb-4">
            <div className="col-sm-4">
              <div className="border rounded p-3 text-center">
                <div className="text-muted small">Available balance</div>
                <div className="fs-4 fw-semibold">{formatMoney(wallet.availableBalance, wallet.currency)}</div>
              </div>
            </div>
            <div className="col-sm-4">
              <div className="border rounded p-3 text-center">
                <div className="text-muted small">Total rewards earned</div>
                <div className="fs-5">{formatMoney(wallet.totalCredited, wallet.currency)}</div>
              </div>
            </div>
            <div className="col-sm-4">
              <div className="border rounded p-3 text-center">
                <div className="text-muted small">Total redeemed</div>
                <div className="fs-5">{formatMoney(wallet.totalRedeemed, wallet.currency)}</div>
              </div>
            </div>
          </div>

          <p className="text-muted small">
            Earn {wallet.rewardPercentage}% wallet credit on eligible purchases. Use your available
            wallet balance on your next jewellery purchase at empress.pk. Wallet credit is
            non-withdrawable, non-transferable, and can only be used on empress.pk.
          </p>

          <h6 className="mt-4 mb-2">Transaction history</h6>
          {transactions && (
            <>
              <div className="table-responsive">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Description</th>
                      <th>Order</th>
                      <th className="text-end">Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.items.map((t) => {
                      const isCredit = ["PurchaseRewardCredit", "RefundAdjustment", "AdminCreditAdjustment"].includes(t.transactionType);
                      return (
                        <tr key={t.id}>
                          <td>{formatDate(t.createdAt)}</td>
                          <td>{t.description}</td>
                          <td>{t.relatedOrderNumber ?? "-"}</td>
                          <td className={`text-end ${isCredit ? "text-success" : "text-danger"}`}>
                            {isCredit ? "+" : "-"}{formatMoney(t.amount, wallet.currency)}
                          </td>
                          <td>{t.status}</td>
                        </tr>
                      );
                    })}
                    {transactions.items.length === 0 && (
                      <tr><td colSpan={5} className="text-muted">No wallet activity yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="d-flex align-items-center gap-2">
                <button className="tf-btn btn-out-line btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span className="small">Page {page} of {totalPages}</span>
                <button className="tf-btn btn-out-line btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
