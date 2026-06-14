"use client";

import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { getRenderableImageSrc } from "@/lib/media";

type ProductOption = {
  id: string;
  title: string;
  slug: string;
};

type ProductImage = {
  id: string;
  productId: string;
  storageKey: string;
  url: string;
  width: number | null;
  height: number | null;
  format: string | null;
  sortOrder: number;
  isPrimary: boolean;
  createdAt: string;
};

type SignatureResponse = {
  params: {
    timestamp: number;
    folder: string;
    public_id: string;
    resource_type: "image";
    allowed_formats: string;
    max_file_size: number;
    transformation: string;
  };
  signature: string;
  apiKey: string;
  cloudName: string;
  issuedAt: number;
  expiresAt: number;
};

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  const data = await response.json();
  if (!response.ok) {
    const message = typeof data?.error === "string" ? data.error : "Request failed";
    throw new Error(message);
  }
  return data as T;
}

function uploadFileWithProgress(url: string, formData: FormData, onProgress: (value: number) => void) {
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url, true);

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress(Math.round((event.loaded / event.total) * 100));
    };

    xhr.onerror = () => reject(new Error("Network upload failed"));

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText) as Record<string, unknown>;
        if (xhr.status < 200 || xhr.status >= 300) {
          const message = typeof parsed.error === "string" ? parsed.error : "Upload failed";
          reject(new Error(message));
          return;
        }
        resolve(parsed);
      } catch {
        reject(new Error("Invalid upload response"));
      }
    };

    xhr.send(formData);
  });
}

export function ProductMediaManager({ products }: { products: ProductOption[] }) {
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id ?? "");
  const [images, setImages] = useState<ProductImage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === selectedProductId),
    [products, selectedProductId]
  );

  async function loadImages(productId: string) {
    if (!productId) return;
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/uploads?productId=${encodeURIComponent(productId)}`, {
        cache: "no-store"
      });
      const data = await parseJsonOrThrow<ProductImage[]>(response);
      setImages(data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Failed to load product images");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (!selectedProductId) return;
    void loadImages(selectedProductId);
  }, [selectedProductId]);

  async function handleFileUpload(file: File) {
    const signResponse = await fetch("/api/uploads/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: selectedProductId,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size
      })
    });

    const signed = await parseJsonOrThrow<SignatureResponse>(signResponse);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", signed.apiKey);
    formData.append("timestamp", String(signed.params.timestamp));
    formData.append("signature", signed.signature);
    formData.append("folder", signed.params.folder);
    formData.append("public_id", signed.params.public_id);
    formData.append("resource_type", signed.params.resource_type);
    formData.append("allowed_formats", signed.params.allowed_formats);
    formData.append("max_file_size", String(signed.params.max_file_size));
    formData.append("transformation", signed.params.transformation);

    const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`;

    const cloudinaryUpload = await uploadFileWithProgress(cloudinaryUrl, formData, (value) => {
      setUploadProgress((current) => ({ ...current, [file.name]: value }));
    });

    const completeResponse = await fetch("/api/uploads/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: selectedProductId,
        publicId: String(cloudinaryUpload.public_id ?? ""),
        url: String(cloudinaryUpload.secure_url ?? ""),
        width: Number(cloudinaryUpload.width ?? 0) || null,
        height: Number(cloudinaryUpload.height ?? 0) || null,
        format: typeof cloudinaryUpload.format === "string" ? cloudinaryUpload.format : null,
        signature: String(cloudinaryUpload.signature ?? ""),
        version: Number(cloudinaryUpload.version ?? 0),
        resourceType: String(cloudinaryUpload.resource_type ?? ""),
        issuedAt: signed.issuedAt
      })
    });

    await parseJsonOrThrow<ProductImage>(completeResponse);
    await loadImages(selectedProductId);
  }

  async function onFileInputChanged(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (!selectedProductId || files.length === 0) return;

    setError(null);
    setIsUploading(true);

    try {
      for (const file of files) {
        await handleFileUpload(file);
      }
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed");
    } finally {
      setUploadProgress({});
      setIsUploading(false);
      event.target.value = "";
    }
  }

  async function reorder(imageId: string, direction: "up" | "down") {
    const index = images.findIndex((image) => image.id === imageId);
    if (index < 0) return;

    const swapIndex = direction === "up" ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= images.length) return;

    const reordered = [...images];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(swapIndex, 0, moved);

    setImages(reordered.map((image, idx) => ({ ...image, sortOrder: idx })));

    try {
      const response = await fetch("/api/uploads/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProductId,
          imageIds: reordered.map((image) => image.id)
        })
      });

      const updated = await parseJsonOrThrow<ProductImage[]>(response);
      setImages(updated);
    } catch (reorderError) {
      setError(reorderError instanceof Error ? reorderError.message : "Failed to reorder images");
      await loadImages(selectedProductId);
    }
  }

  async function setPrimary(imageId: string) {
    setError(null);
    try {
      const response = await fetch("/api/uploads/set-primary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: selectedProductId, imageId })
      });
      const updated = await parseJsonOrThrow<ProductImage[]>(response);
      setImages(updated);
    } catch (setPrimaryError) {
      setError(setPrimaryError instanceof Error ? setPrimaryError.message : "Failed to set primary image");
    }
  }

  async function removeImage(imageId: string) {
    setError(null);
    try {
      const response = await fetch(`/api/uploads/${encodeURIComponent(imageId)}`, {
        method: "DELETE"
      });
      await parseJsonOrThrow<{ deletedId: string }>(response);
      await loadImages(selectedProductId);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Failed to delete image");
    }
  }

  if (products.length === 0) {
    return (
      <section className="rounded-xl border p-4 text-sm text-slate-700">
        Create at least one product before adding media.
      </section>
    );
  }

  return (
    <section className="space-y-4 rounded-xl border p-4">
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex min-w-72 flex-col gap-2 text-sm">
          <span className="font-medium">Product</span>
          <select
            className="rounded-md border px-3 py-2"
            value={selectedProductId}
            onChange={(event) => setSelectedProductId(event.target.value)}
          >
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.title} ({product.slug})
              </option>
            ))}
          </select>
        </label>

        <label className="rounded-md bg-slate-900 px-3 py-2 text-sm text-white hover:bg-slate-800">
          {isUploading ? "Uploading..." : "Upload Images"}
          <input
            className="hidden"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            onChange={onFileInputChanged}
            disabled={isUploading}
          />
        </label>
      </div>

      <div className="text-xs text-slate-600">
        Allowed formats: JPEG, PNG, WEBP, AVIF. Max size: 8MB. SVG uploads are blocked.
      </div>

      {selectedProduct ? (
        <div className="text-xs text-slate-500">Managing media for: {selectedProduct.title}</div>
      ) : null}

      {Object.keys(uploadProgress).length > 0 ? (
        <div className="space-y-2 rounded-md border p-3 text-sm">
          {Object.entries(uploadProgress).map(([name, progress]) => (
            <div key={name} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="truncate">{name}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 rounded bg-slate-100">
                <div className="h-2 rounded bg-slate-900" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {error ? <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}

      {isLoading ? (
        <div className="text-sm text-slate-600">Loading images...</div>
      ) : images.length === 0 ? (
        <div className="text-sm text-slate-600">No images uploaded yet.</div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((image, index) => (
            <li key={image.id} className="space-y-2 rounded-lg border p-3">
              {getRenderableImageSrc(image.url) ? (
                <div className="relative overflow-hidden rounded-md bg-slate-100">
                  <Image
                    src={getRenderableImageSrc(image.url)!}
                    alt="Product media"
                    width={image.width ?? 1200}
                    height={image.height ?? 1200}
                    className="aspect-square w-full object-cover"
                    unoptimized
                  />
                </div>
              ) : (
                <div className="flex aspect-square items-center justify-center rounded-md bg-slate-100 text-center text-xs text-slate-500">
                  Unsupported image URL
                </div>
              )}
              <div className="text-xs text-slate-600">
                {image.format?.toUpperCase() ?? "IMG"}
                {image.width && image.height ? ` • ${image.width}x${image.height}` : ""}
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  className="rounded border px-2 py-1 hover:bg-slate-50 disabled:opacity-50"
                  onClick={() => reorder(image.id, "up")}
                  disabled={index === 0}
                >
                  Move up
                </button>
                <button
                  className="rounded border px-2 py-1 hover:bg-slate-50 disabled:opacity-50"
                  onClick={() => reorder(image.id, "down")}
                  disabled={index === images.length - 1}
                >
                  Move down
                </button>
                <button
                  className="rounded border px-2 py-1 hover:bg-slate-50 disabled:opacity-50"
                  onClick={() => setPrimary(image.id)}
                  disabled={image.isPrimary}
                >
                  {image.isPrimary ? "Primary" : "Set primary"}
                </button>
                <button
                  className="rounded border border-red-200 px-2 py-1 text-red-700 hover:bg-red-50"
                  onClick={() => removeImage(image.id)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
