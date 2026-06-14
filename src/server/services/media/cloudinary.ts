import { createHash, randomBytes } from "node:crypto";
import {
  MEDIA_ALLOWED_EXTENSIONS,
  MEDIA_MAX_FILE_SIZE_BYTES,
  MEDIA_SAFE_TRANSFORMATION,
  UPLOAD_SIGNATURE_TTL_SECONDS
} from "./constants";

export type CloudinaryConfig = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

export type UploadSignaturePayload = {
  timestamp: number;
  folder: string;
  public_id: string;
  resource_type: "image";
  allowed_formats: string;
  max_file_size: number;
  transformation: string;
};

function getEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export function getCloudinaryConfig(): CloudinaryConfig {
  return {
    cloudName: getEnv("CLOUDINARY_CLOUD_NAME"),
    apiKey: getEnv("CLOUDINARY_API_KEY"),
    apiSecret: getEnv("CLOUDINARY_API_SECRET")
  };
}

function toSignString(params: Record<string, string | number | boolean>) {
  return Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
}

export function signCloudinaryParams(params: Record<string, string | number | boolean>, apiSecret: string) {
  const stringToSign = toSignString(params);
  return createHash("sha1").update(`${stringToSign}${apiSecret}`).digest("hex");
}

export function verifyUploadResponseSignature(params: { publicId: string; version: number; signature: string }, apiSecret: string) {
  const expected = signCloudinaryParams(
    {
      public_id: params.publicId,
      version: params.version
    },
    apiSecret
  );

  return expected === params.signature;
}

export function buildUploadSignature(productId: string): {
  params: UploadSignaturePayload;
  signature: string;
  apiKey: string;
  cloudName: string;
  issuedAt: number;
  expiresAt: number;
} {
  const config = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const randomToken = randomBytes(6).toString("hex");
  const params: UploadSignaturePayload = {
    timestamp,
    folder: `ecom-beast/products/${productId}`,
    public_id: `product-${productId}-${timestamp}-${randomToken}`,
    resource_type: "image",
    allowed_formats: MEDIA_ALLOWED_EXTENSIONS.join(","),
    max_file_size: MEDIA_MAX_FILE_SIZE_BYTES,
    transformation: MEDIA_SAFE_TRANSFORMATION
  };

  return {
    params,
    signature: signCloudinaryParams(params, config.apiSecret),
    apiKey: config.apiKey,
    cloudName: config.cloudName,
    issuedAt: timestamp,
    expiresAt: timestamp + UPLOAD_SIGNATURE_TTL_SECONDS
  };
}

export async function deleteCloudinaryAsset(publicId: string) {
  const config = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams(
    {
      public_id: publicId,
      timestamp,
      invalidate: true
    },
    config.apiSecret
  );

  const formData = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    invalidate: "true",
    signature,
    api_key: config.apiKey
  });

  const response = await fetch(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: formData.toString(),
    cache: "no-store"
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Cloudinary destroy failed: ${response.status} ${body}`);
  }

  const json = (await response.json()) as { result?: string };
  if (json.result !== "ok" && json.result !== "not found") {
    throw new Error(`Cloudinary destroy returned unexpected result: ${json.result ?? "unknown"}`);
  }
}
