"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { adminRequest, adminDownload, formatDateTime, getAdminToken } from "@/lib/admin/api";
import { SelectInput } from "@/components/admin/ui/FormField";
import Button, { PrimaryButton, SecondaryButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";
import StatusBadge from "@/components/admin/ui/StatusBadge";
import { LoadingState, ErrorState } from "@/components/admin/ui/States";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_ADMIN_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5071";

// Vendor-original images are admin-only and gated by Bearer auth, so a plain <img src> (which
// can't carry an Authorization header) can't load them - fetch as a blob and show that instead.
function usePrivateImageUrls(submissionId, imageIds) {
  const [urls, setUrls] = useState({});

  useEffect(() => {
    let active = true;
    const created = [];
    (async () => {
      for (const imageId of imageIds) {
        try {
          const url = new URL(`/api/v1/admin/vendor-submissions/${submissionId}/images/${imageId}/download`, API_BASE_URL);
          const token = getAdminToken();
          // eslint-disable-next-line no-await-in-loop
          const response = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
          if (!response.ok) continue;
          // eslint-disable-next-line no-await-in-loop
          const blob = await response.blob();
          const objectUrl = URL.createObjectURL(blob);
          created.push(objectUrl);
          if (active) setUrls((current) => ({ ...current, [imageId]: objectUrl }));
        } catch {
          // Skip images that fail to load; the review screen still works without a preview.
        }
      }
    })();
    return () => {
      active = false;
      created.forEach((u) => URL.revokeObjectURL(u));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submissionId, imageIds.join(",")]);

  return urls;
}

export default function AdminVendorSubmissionDetailPage() {
  const { id } = useParams();
  const [submission, setSubmission] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [imageTypeChoice, setImageTypeChoice] = useState({});

  const load = useCallback(() => {
    adminRequest(`/vendor-submissions/${id}`).then(setSubmission).catch((err) => setError(err.message));
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const imageIds = (submission?.images ?? []).map((i) => i.id);
  const previewUrls = usePrivateImageUrls(id, imageIds);

  if (error) return <ErrorState message={error} />;
  if (!submission) return <LoadingState />;

  async function approve() {
    setBusy(true);
    setError("");
    try {
      await adminRequest(`/vendor-submissions/${id}/approve`, { method: "POST" });
      setNotice("Submission approved.");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function reject() {
    const reason = window.prompt("Reason for rejection (shown to the vendor):");
    if (!reason) return;
    setBusy(true);
    setError("");
    try {
      await adminRequest(`/vendor-submissions/${id}/reject`, { method: "POST", body: { reason } });
      setNotice("Submission rejected.");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function returnForCorrection() {
    const fieldsRequested = window.prompt("Which fields need correction? (shown to the vendor)");
    if (!fieldsRequested) return;
    const remarks = window.prompt("Additional remarks (optional):") || undefined;
    setBusy(true);
    setError("");
    try {
      await adminRequest(`/vendor-submissions/${id}/return-for-correction`, { method: "POST", body: { fieldsRequested, remarks } });
      setNotice("Returned to vendor for correction.");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function publishImage(imageId) {
    const imageType = imageTypeChoice[imageId] || "Gallery";
    setBusy(true);
    setError("");
    try {
      await adminRequest(`/vendor-submissions/${id}/images/${imageId}/publish`, { method: "POST", body: { imageType } });
      setNotice(`Image published as ${imageType} on the product.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function downloadImage(imageId) {
    adminDownload(`/vendor-submissions/${id}/images/${imageId}/download`, { filename: `vendor-image-${imageId}` });
  }

  return (
    <div className="tw:max-w-3xl">
      <h1 className="tw:mb-1 tw:text-xl tw:font-semibold tw:text-text-primary">{submission.productName}</h1>
      <p className="tw:mb-2 tw:text-sm tw:text-text-secondary">
        {submission.shopName} ({submission.vendorCode}) &middot; {submission.categoryName} &middot; Wholesale {submission.wholesalePrice}
        {" "}&middot; Vendor code <code>{submission.vendorProductCode}</code>
      </p>
      <p className="tw:mb-4 tw:flex tw:flex-wrap tw:items-center tw:gap-2 tw:text-sm tw:text-text-secondary">
        <StatusBadge status={submission.status} />
        <span>Submitted {formatDateTime(submission.submittedAt)}</span>
        {submission.productSku && <>&middot; Linked SKU <code>{submission.productSku}</code></>}
      </p>

      {notice && <Alert tone="success" className="tw:mb-3">{notice}</Alert>}
      {error && <Alert tone="danger" className="tw:mb-3">{error}</Alert>}

      {submission.status === "PendingApproval" && (
        <div className="tw:mb-4 tw:flex tw:flex-wrap tw:gap-2">
          <Button variant="success" disabled={busy} onClick={approve}>Approve</Button>
          <Button variant="outlineWarning" disabled={busy} onClick={returnForCorrection}>Return for correction</Button>
          <Button variant="outlineDanger" disabled={busy} onClick={reject}>Reject</Button>
        </div>
      )}

      {submission.productId && (
        <Alert tone="info" className="tw:mb-4">
          A draft product was created automatically for this submission:{" "}
          <Link href={`/admin/products/${submission.productId}`} className="tw:font-medium tw:underline">{submission.productSku}</Link> (currently hidden).
          Open it to set pricing, description, and other attributes, use &quot;Publish&quot; below on any image you
          want to make public, then activate the product when it&apos;s ready to go live.
        </Alert>
      )}

      <h2 className="tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">Vendor&apos;s original images</h2>
      <div className="tw:flex tw:flex-wrap tw:gap-3">
        {submission.images.map((img) => (
          <div key={img.id} className="tw:w-40 tw:rounded-md tw:border tw:border-admin-border tw:bg-admin-white tw:p-2">
            {previewUrls[img.id] ? (
              <img src={previewUrls[img.id]} alt="" width={144} height={180} className="tw:mb-2 tw:block tw:h-[180px] tw:w-full tw:rounded tw:object-cover" />
            ) : (
              <div className="tw:mb-2 tw:flex tw:h-[180px] tw:w-full tw:items-center tw:justify-center tw:rounded tw:bg-ivory">
                <span className="tw:text-xs tw:text-text-secondary">Loading...</span>
              </div>
            )}
            <SelectInput
              className="tw:mb-2"
              value={imageTypeChoice[img.id] || "Gallery"}
              onChange={(e) => setImageTypeChoice({ ...imageTypeChoice, [img.id]: e.target.value })}
            >
              <option value="Primary">Primary</option>
              <option value="Hover">Hover</option>
              <option value="Gallery">Gallery</option>
            </SelectInput>
            <div className="tw:flex tw:flex-col tw:gap-1">
              <PrimaryButton disabled={busy || !submission.productId} onClick={() => publishImage(img.id)}>
                Use as product image
              </PrimaryButton>
              <SecondaryButton onClick={() => downloadImage(img.id)}>Download</SecondaryButton>
            </div>
          </div>
        ))}
        {submission.images.length === 0 && <p className="tw:text-sm tw:text-text-secondary">No images uploaded.</p>}
      </div>
    </div>
  );
}
