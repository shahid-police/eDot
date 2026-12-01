"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { adminRequest, adminUpload } from "@/lib/admin/api";
import ProductDiscountSection from "./ProductDiscountSection";
import FormField, { TextInput, Textarea, SelectInput } from "@/components/admin/ui/FormField";
import { PrimaryButton, SecondaryButton, DangerButton } from "@/components/admin/ui/Button";
import Alert from "@/components/admin/ui/Alert";

const EMPTY_VARIANT = { id: null, sku: "", variantName: "", price: "", salePrice: "", stockQuantity: 0, size: "", color: "", isActive: true, imageUrl: null };

const EMPTY_PRODUCT = {
  sku: "",
  name: "",
  slug: "",
  shortDescription: "",
  description: "",
  categoryId: "",
  productType: "Simple",
  price: "",
  salePrice: "",
  costPrice: "",
  stockQuantity: 0,
  lowStockThreshold: "",
  material: "",
  color: "",
  occasion: "",
  shoppingPreference: "",
  weightGrams: "",
  videoUrl: "",
  isActive: true,
  isFeatured: false,
  isNew: false,
  isBestSeller: false,
  variants: [],
  images: [],
};

// Accepted by the admin media upload endpoints (Elegance.Infrastructure/Admin/AdminMediaService.cs).
const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
const MAX_GALLERY_IMAGES = 8;

// Powers the customer-facing Budget/Premium/Luxury storefront chips. Manually assigned only -
// never derived from price. Blank/unselected leaves the product Unassigned.
const SHOPPING_PREFERENCES = [
  { value: "Budget", label: "Budget", hint: "Everyday, accessible pieces" },
  { value: "Premium", label: "Premium", hint: "Elevated, statement pieces" },
  { value: "Luxury", label: "Luxury", hint: "Exclusive, top-tier pieces" },
];

function slugify(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// e.g. "Gold" + "48" -> "Gold / 48". Used to suggest a display name as colour/size are filled in.
function deriveVariantName(color, size) {
  return [color, size].filter(Boolean).join(" / ");
}

// Turns a YouTube/Vimeo watch link into its embeddable form, for the inline preview only.
// Returns null for anything else - the raw link is still saved either way.
function toEmbedUrl(url) {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname === "youtu.be") {
      const id = u.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes("vimeo.com")) {
      const id = u.pathname.split("/").filter(Boolean).pop();
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

function ImageSlot({ label, imageUrl, onUpload, onRemove, busy, compact = false }) {
  const width = compact ? 90 : 120;
  return (
    <div>
      <label className="tw:mb-1 tw:block tw:text-xs tw:font-medium tw:text-text-secondary">{label}</label>
      {imageUrl ? (
        <div>
          <img
            src={imageUrl}
            alt={label}
            width={width}
            height={Math.round(width * 1.25)}
            className="tw:mb-1 tw:block tw:rounded-md tw:border tw:border-admin-border tw:object-cover"
          />
          {onRemove && <DangerButton type="button" onClick={onRemove} disabled={busy}>Remove</DangerButton>}
        </div>
      ) : (
        <>
          <input
            type="file"
            accept={IMAGE_ACCEPT}
            className={`tw:text-sm ${compact ? "tw:w-40" : ""}`}
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file && onUpload) onUpload(file);
            }}
          />
          {busy && <div className="tw:mt-1 tw:text-xs tw:text-text-secondary">Uploading...</div>}
        </>
      )}
    </div>
  );
}

function toNumberOrNull(value) {
  return value === "" || value === null || value === undefined ? null : Number(value);
}

export function fromApi(product) {
  return {
    ...EMPTY_PRODUCT,
    sku: product.sku,
    name: product.name,
    slug: product.slug,
    shortDescription: product.shortDescription ?? "",
    description: product.description ?? "",
    categoryId: String(product.categoryId),
    productType: product.productType,
    price: String(product.price),
    salePrice: product.salePrice == null ? "" : String(product.salePrice),
    costPrice: product.costPrice == null ? "" : String(product.costPrice),
    stockQuantity: product.stockQuantity,
    lowStockThreshold: product.lowStockThreshold == null ? "" : String(product.lowStockThreshold),
    material: product.material ?? "",
    color: product.color ?? "",
    occasion: product.occasion ?? "",
    shoppingPreference: product.shoppingPreference ?? "",
    weightGrams: product.weightGrams == null ? "" : String(product.weightGrams),
    videoUrl: product.videoUrl ?? "",
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    isNew: product.isNew,
    isBestSeller: product.isBestSeller,
    variants: product.variants
      .filter((v) => v.isActive)
      .map((v) => ({
        id: v.id,
        sku: v.sku,
        variantName: v.variantName,
        price: v.price == null ? "" : String(v.price),
        salePrice: v.salePrice == null ? "" : String(v.salePrice),
        stockQuantity: v.stockQuantity,
        size: v.size ?? "",
        color: v.color ?? "",
        isActive: v.isActive,
        imageUrl: v.imageUrl ?? null,
      })),
    images: product.images ?? [],
  };
}

function toPayload(form) {
  const isVariant = form.productType === "Variant";
  return {
    // Blank means "auto-generate from the category" - the server does the same thing the live
    // preview does, so this also covers the case where the preview call failed or never ran.
    sku: form.sku.trim() || null,
    name: form.name.trim(),
    slug: form.slug.trim(),
    shortDescription: form.shortDescription || null,
    description: form.description || null,
    price: Number(form.price),
    salePrice: toNumberOrNull(form.salePrice),
    costPrice: toNumberOrNull(form.costPrice),
    currency: "PKR",
    categoryId: Number(form.categoryId),
    productType: form.productType,
    material: form.material || null,
    color: form.color || null,
    occasion: form.occasion || null,
    shoppingPreference: form.shoppingPreference || null,
    weightGrams: toNumberOrNull(form.weightGrams),
    videoUrl: form.videoUrl.trim() || null,
    stockQuantity: isVariant ? 0 : Number(form.stockQuantity) || 0,
    lowStockThreshold: toNumberOrNull(form.lowStockThreshold),
    isFeatured: form.isFeatured,
    isNew: form.isNew,
    isBestSeller: form.isBestSeller,
    isActive: form.isActive,
    variants: isVariant
      ? form.variants.map((v) => ({
          id: v.id,
          sku: v.sku.trim(),
          variantName: v.variantName.trim(),
          price: toNumberOrNull(v.price),
          salePrice: toNumberOrNull(v.salePrice),
          stockQuantity: Number(v.stockQuantity) || 0,
          weightGrams: null,
          size: v.size || null,
          color: v.color || null,
          isActive: true,
        }))
      : [],
  };
}

export default function ProductForm({ productId = null, initial = null }) {
  const router = useRouter();
  const isNew = productId === null;
  const [form, setForm] = useState(initial ?? EMPTY_PRODUCT);
  const [categories, setCategories] = useState([]);
  // Unlike SKU (tied to category, and far more operationally sensitive once set), the slug keeps
  // following the name - on a brand-new product and when editing an existing one alike - until the
  // admin types into the slug field themselves. Edits still happen deliberately: the autosave on
  // the form only fires on save/submit, so the public URL doesn't change until the edit is saved.
  const [slugTouched, setSlugTouched] = useState(false);
  // Mirrors slugTouched: once the admin edits the SKU themselves, picking a different category
  // stops overwriting it. Editing an existing product always starts "touched" (its real SKU).
  const [skuTouched, setSkuTouched] = useState(!isNew);
  const [skuStatus, setSkuStatus] = useState(""); // "", "loading", "error"
  const [skuHint, setSkuHint] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [mediaError, setMediaError] = useState("");
  const [uploadingSlot, setUploadingSlot] = useState(null);

  useEffect(() => {
    adminRequest("/categories").then(setCategories).catch((err) => setError(err.message));
  }, []);

  // Auto-fills the SKU from the chosen category, same "unless the admin has typed their own
  // value" pattern as the slug. Re-runs whenever the category changes, so switching categories
  // before saving updates the suggestion to match.
  useEffect(() => {
    if (!isNew || skuTouched || !form.categoryId) return;
    let active = true;
    setSkuStatus("loading");
    setSkuHint("");
    adminRequest("/products/next-sku", { query: { categoryId: form.categoryId } })
      .then((result) => {
        if (!active) return;
        setForm((current) => ({ ...current, sku: result.sku }));
        setSkuStatus("");
      })
      .catch((err) => {
        if (!active) return;
        setForm((current) => ({ ...current, sku: "" }));
        setSkuStatus("error");
        setSkuHint(err.message);
      });
    return () => {
      active = false;
    };
  }, [form.categoryId, isNew, skuTouched]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateName(value) {
    setForm((current) => ({
      ...current,
      name: value,
      slug: slugTouched ? current.slug : slugify(value),
    }));
  }

  function updateVariant(index, field, value) {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((v, i) => {
        if (i !== index) return v;
        const next = { ...v, [field]: value };
        if (field === "color" || field === "size") {
          // Only auto-fill the display name while the admin hasn't overridden it themselves.
          const suggestedBefore = deriveVariantName(v.color, v.size);
          if (!v.variantName || v.variantName === suggestedBefore) {
            next.variantName = deriveVariantName(next.color, next.size);
          }
        }
        return next;
      }),
    }));
  }

  function addVariant() {
    setForm((current) => ({ ...current, variants: [...current.variants, { ...EMPTY_VARIANT }] }));
  }

  function removeVariant(index) {
    setForm((current) => ({ ...current, variants: current.variants.filter((_, i) => i !== index) }));
  }

  async function uploadProductImage(imageType, file) {
    setMediaError("");
    setUploadingSlot(imageType);
    try {
      const data = new FormData();
      data.append("imageType", imageType);
      data.append("file", file);
      const image = await adminUpload(`/products/${productId}/images`, data);
      setForm((current) => ({
        // Primary/Hover replace in place server-side; Gallery just grows.
        ...current,
        images: [...current.images.filter((img) => imageType === "Gallery" || img.imageType !== imageType), image],
      }));
    } catch (err) {
      setMediaError(err.message);
    } finally {
      setUploadingSlot(null);
    }
  }

  async function removeProductImage(imageId) {
    setMediaError("");
    try {
      await adminRequest(`/products/${productId}/images/${imageId}`, { method: "DELETE" });
      setForm((current) => ({ ...current, images: current.images.filter((img) => img.id !== imageId) }));
    } catch (err) {
      setMediaError(err.message);
    }
  }

  async function uploadVariantImage(index, variantId, file) {
    setMediaError("");
    setUploadingSlot(`variant-${variantId}`);
    try {
      const data = new FormData();
      data.append("file", file);
      const result = await adminUpload(`/products/${productId}/variants/${variantId}/image`, data);
      updateVariant(index, "imageUrl", result.url);
    } catch (err) {
      setMediaError(err.message);
    } finally {
      setUploadingSlot(null);
    }
  }

  async function removeVariantImage(index, variantId) {
    setMediaError("");
    try {
      await adminRequest(`/products/${productId}/variants/${variantId}/image`, { method: "DELETE" });
      updateVariant(index, "imageUrl", null);
    } catch (err) {
      setMediaError(err.message);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const payload = toPayload(form);
      if (isNew) {
        const created = await adminRequest("/products", { method: "POST", body: payload });
        router.replace(`/admin/products/${created.id}`);
        return;
      }
      const saved = await adminRequest(`/products/${productId}`, { method: "PUT", body: payload });
      setForm(fromApi(saved));
      setMessage("Product saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const isVariant = form.productType === "Variant";
  const primaryImage = form.images.find((img) => img.imageType === "Primary") ?? null;
  const hoverImage = form.images.find((img) => img.imageType === "Hover") ?? null;
  const galleryImages = form.images
    .filter((img) => img.imageType === "Gallery")
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const videoEmbedUrl = form.videoUrl ? toEmbedUrl(form.videoUrl) : null;

  return (
    <form onSubmit={submit} className="tw:flex tw:flex-col tw:gap-6">
      <div className="tw:flex tw:items-center tw:gap-3">
        <h1 className="tw:text-xl tw:font-semibold tw:text-text-primary">{isNew ? "New product" : `Edit ${form.sku}`}</h1>
        <Link href="/admin/products" className="tw:text-sm tw:text-text-secondary tw:hover:text-chocolate tw:hover:underline">Back to products</Link>
      </div>

      {error && <Alert tone="danger">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <section className="tw:grid tw:grid-cols-1 tw:gap-3 tw:md:grid-cols-12">
        <FormField label="SKU" className="tw:md:col-span-4">
          <TextInput
            value={form.sku}
            onChange={(e) => { setSkuTouched(true); update("sku", e.target.value); }}
            required
            maxLength={64}
            placeholder={isNew && skuStatus === "loading" ? "Generating..." : undefined}
          />
          {isNew && skuStatus === "loading" && <div className="tw:text-xs tw:text-text-secondary">Generating SKU from category...</div>}
          {isNew && skuStatus === "error" && <div className="tw:text-xs tw:text-admin-danger">{skuHint}</div>}
        </FormField>
        <FormField label="Name" className="tw:md:col-span-8">
          <TextInput value={form.name} onChange={(e) => updateName(e.target.value)} required maxLength={300} />
        </FormField>
        <FormField label="Slug" className="tw:md:col-span-8">
          <TextInput
            value={form.slug}
            onChange={(e) => { setSlugTouched(true); update("slug", e.target.value); }}
            required
            maxLength={320}
          />
          {form.slug && (
            <div className="tw:text-xs tw:text-text-secondary">
              Public link: <code className="tw:rounded tw:bg-ivory tw:px-1">/product-default/{form.slug}</code>
              {!isNew && (
                <>
                  {" "}
                  <a href={`/product-default/${form.slug}`} target="_blank" rel="noreferrer" className="tw:text-chocolate tw:hover:underline">View on site</a>
                </>
              )}
            </div>
          )}
        </FormField>
        <FormField label="Category" className="tw:md:col-span-4">
          <SelectInput value={form.categoryId} onChange={(e) => update("categoryId", e.target.value)} required>
            <option value="">Choose...</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </SelectInput>
        </FormField>
        <FormField label="Short description" className="tw:md:col-span-12">
          <TextInput value={form.shortDescription} onChange={(e) => update("shortDescription", e.target.value)} maxLength={500} />
        </FormField>
        <FormField label="Description" className="tw:md:col-span-12">
          <Textarea rows={3} value={form.description} onChange={(e) => update("description", e.target.value)} />
        </FormField>
        <FormField label="Video link (YouTube or Vimeo)" className="tw:md:col-span-12">
          <TextInput
            type="url"
            value={form.videoUrl}
            onChange={(e) => update("videoUrl", e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            maxLength={500}
          />
          {videoEmbedUrl && (
            <div className="tw:mt-2 tw:aspect-video tw:max-w-[360px]">
              <iframe src={videoEmbedUrl} title="Product video preview" allowFullScreen className="tw:h-full tw:w-full tw:rounded-md" />
            </div>
          )}
        </FormField>
      </section>

      {!isNew ? (
        <section>
          <h2 className="tw:mb-2 tw:text-sm tw:font-semibold tw:text-text-primary">Photos</h2>
          {mediaError && <Alert tone="danger" className="tw:mb-2">{mediaError}</Alert>}
          <div className="tw:mb-3 tw:flex tw:flex-wrap tw:gap-4">
            <ImageSlot
              label="Primary"
              imageUrl={primaryImage?.url}
              busy={uploadingSlot === "Primary"}
              onUpload={(file) => uploadProductImage("Primary", file)}
              onRemove={primaryImage ? () => removeProductImage(primaryImage.id) : undefined}
            />
            <ImageSlot
              label="Hover"
              imageUrl={hoverImage?.url}
              busy={uploadingSlot === "Hover"}
              onUpload={(file) => uploadProductImage("Hover", file)}
              onRemove={hoverImage ? () => removeProductImage(hoverImage.id) : undefined}
            />
            {galleryImages.map((img) => (
              <ImageSlot key={img.id} label="Gallery" imageUrl={img.url} compact onRemove={() => removeProductImage(img.id)} />
            ))}
            {galleryImages.length < MAX_GALLERY_IMAGES && (
              <ImageSlot
                label={`Add gallery photo (${galleryImages.length}/${MAX_GALLERY_IMAGES})`}
                compact
                busy={uploadingSlot === "Gallery"}
                onUpload={(file) => uploadProductImage("Gallery", file)}
              />
            )}
          </div>
          <p className="tw:text-xs tw:text-text-secondary">
            JPEG, PNG, or WebP, up to 8 MB, any dimensions. Uploading a new Primary or Hover photo replaces the old one.
          </p>
        </section>
      ) : (
        <Alert tone="info">Save the product first, then come back here to add photos.</Alert>
      )}

      {!isNew && (
        <ProductDiscountSection productId={productId} productType={form.productType} variants={form.variants} />
      )}

      <section className="tw:grid tw:grid-cols-1 tw:gap-3 tw:md:grid-cols-12">
        <FormField label="Product type" className="tw:md:col-span-3">
          <SelectInput value={form.productType} onChange={(e) => update("productType", e.target.value)}>
            <option value="Simple">Simple</option>
            <option value="Variant">Variant (with options)</option>
          </SelectInput>
        </FormField>
        <FormField label="Price (PKR)" className="tw:md:col-span-3">
          <TextInput type="number" min="0" step="0.01" value={form.price} onChange={(e) => update("price", e.target.value)} required />
        </FormField>
        <FormField label="Sale price (PKR)" className="tw:md:col-span-3">
          <TextInput type="number" min="0" step="0.01" value={form.salePrice} onChange={(e) => update("salePrice", e.target.value)} />
        </FormField>
        <FormField label="Wholesale / cost price (PKR)" className="tw:md:col-span-3">
          <TextInput type="number" min="0" step="0.01" value={form.costPrice} onChange={(e) => update("costPrice", e.target.value)} />
        </FormField>
        {!isVariant && (
          <FormField label="Stock" className="tw:md:col-span-3">
            <TextInput type="number" min="0" value={form.stockQuantity} onChange={(e) => update("stockQuantity", e.target.value)} />
          </FormField>
        )}
        <FormField label="Low stock threshold" className="tw:md:col-span-3">
          <TextInput type="number" min="0" value={form.lowStockThreshold} onChange={(e) => update("lowStockThreshold", e.target.value)} placeholder="Default 5" />
        </FormField>
        <FormField label="Material" className="tw:md:col-span-3">
          <TextInput value={form.material} onChange={(e) => update("material", e.target.value)} maxLength={100} />
        </FormField>
        <FormField label="Colour" className="tw:md:col-span-3">
          <TextInput value={form.color} onChange={(e) => update("color", e.target.value)} maxLength={50} />
        </FormField>
        <FormField label="Occasion" className="tw:md:col-span-3">
          <TextInput value={form.occasion} onChange={(e) => update("occasion", e.target.value)} maxLength={100} />
        </FormField>
        <div className="tw:md:col-span-12">
          <label className="tw:mb-1 tw:block tw:text-xs tw:font-medium tw:text-text-secondary">Shopping preference</label>
          <div className="tw:flex tw:flex-wrap tw:gap-2">
            {SHOPPING_PREFERENCES.map((pref) => {
              const selected = form.shoppingPreference === pref.value;
              return (
                <button
                  key={pref.value}
                  type="button"
                  onClick={() => update("shoppingPreference", selected ? "" : pref.value)}
                  className={`tw:min-w-40 tw:cursor-pointer tw:rounded-lg tw:border tw:px-3.5 tw:py-2.5 tw:text-left tw:transition-colors ${
                    selected ? "tw:border-2 tw:border-gold tw:bg-gold/10" : "tw:border-admin-border tw:bg-admin-white tw:hover:border-gold/50"
                  }`}
                >
                  <div className={`tw:text-sm tw:font-semibold ${selected ? "tw:text-chocolate" : "tw:text-text-primary"}`}>{pref.label}</div>
                  <div className="tw:text-xs tw:text-text-secondary">{pref.hint}</div>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => update("shoppingPreference", "")}
              className={`tw:min-w-30 tw:cursor-pointer tw:rounded-lg tw:border tw:px-3.5 tw:py-2.5 tw:text-left tw:transition-colors ${
                !form.shoppingPreference ? "tw:border-2 tw:border-gold tw:bg-gold/10" : "tw:border-admin-border tw:bg-admin-white tw:hover:border-gold/50"
              }`}
            >
              <div className={`tw:text-sm tw:font-semibold ${!form.shoppingPreference ? "tw:text-chocolate" : "tw:text-text-primary"}`}>Unassigned</div>
              <div className="tw:text-xs tw:text-text-secondary">Not shown under Budget/Premium/Luxury</div>
            </button>
          </div>
        </div>
        <div className="tw:flex tw:flex-wrap tw:gap-4 tw:md:col-span-12">
          {[["isActive", "Active"], ["isFeatured", "Featured"], ["isNew", "New"], ["isBestSeller", "Best seller"]].map(([field, label]) => (
            <label key={field} className="tw:flex tw:items-center tw:gap-2 tw:text-sm tw:text-text-primary">
              <input type="checkbox" className="tw:h-4 tw:w-4 tw:accent-gold" checked={form[field]} onChange={(e) => update(field, e.target.checked)} />
              {label}
            </label>
          ))}
        </div>
      </section>

      {isVariant && (
        <section>
          <div className="tw:mb-2 tw:flex tw:items-center tw:justify-between">
            <h2 className="tw:text-sm tw:font-semibold tw:text-text-primary">Options</h2>
            <SecondaryButton type="button" onClick={addVariant}>Add option</SecondaryButton>
          </div>
          {form.variants.length === 0 && <p className="tw:text-sm tw:text-text-secondary">Add at least one option, such as a colour/material and a size. Each option has its own SKU and stock.</p>}
          {form.variants.map((v, index) => (
            <div key={v.id ?? `new-${index}`} className="tw:mb-2 tw:rounded-md tw:border tw:border-admin-border tw:p-3">
              <div className="tw:mb-2 tw:grid tw:grid-cols-2 tw:gap-2 tw:md:grid-cols-6">
                <FormField label="Option SKU">
                  <TextInput value={v.sku} onChange={(e) => updateVariant(index, "sku", e.target.value)} required maxLength={64} />
                </FormField>
                <FormField label="Colour / material">
                  <TextInput value={v.color} onChange={(e) => updateVariant(index, "color", e.target.value)} maxLength={50} placeholder="e.g. Gold" />
                </FormField>
                <FormField label="Size">
                  <TextInput value={v.size} onChange={(e) => updateVariant(index, "size", e.target.value)} maxLength={50} placeholder="e.g. 48" />
                </FormField>
                <FormField label="Price">
                  <TextInput type="number" min="0" step="0.01" value={v.price} onChange={(e) => updateVariant(index, "price", e.target.value)} placeholder="Product price" />
                </FormField>
                <FormField label="Sale price">
                  <TextInput type="number" min="0" step="0.01" value={v.salePrice} onChange={(e) => updateVariant(index, "salePrice", e.target.value)} />
                </FormField>
                <FormField label="Stock">
                  <TextInput type="number" min="0" value={v.stockQuantity} onChange={(e) => updateVariant(index, "stockQuantity", e.target.value)} />
                </FormField>
              </div>
              <div className="tw:grid tw:grid-cols-1 tw:gap-2 tw:md:grid-cols-12 tw:md:items-end">
                <FormField label="Display name" className="tw:md:col-span-5">
                  <TextInput value={v.variantName} onChange={(e) => updateVariant(index, "variantName", e.target.value)} required maxLength={200} placeholder="Suggested from colour and size" />
                </FormField>
                <div className="tw:md:col-span-4">
                  {v.id ? (
                    <ImageSlot
                      label="Photo"
                      imageUrl={v.imageUrl}
                      compact
                      busy={uploadingSlot === `variant-${v.id}`}
                      onUpload={(file) => uploadVariantImage(index, v.id, file)}
                      onRemove={v.imageUrl ? () => removeVariantImage(index, v.id) : undefined}
                    />
                  ) : (
                    <div className="tw:text-sm tw:text-text-secondary">Save the product to add a photo</div>
                  )}
                </div>
                <div className="tw:flex tw:justify-end tw:md:col-span-3">
                  <DangerButton type="button" onClick={() => removeVariant(index)}>Remove</DangerButton>
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      <PrimaryButton type="submit" disabled={busy} className="tw:w-fit">
        {busy ? "Saving..." : isNew ? "Create product" : "Save changes"}
      </PrimaryButton>
    </form>
  );
}
