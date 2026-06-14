import { z } from "zod";
import {
  MEDIA_ALLOWED_MIME_TYPES,
  MEDIA_MAX_FILE_SIZE_BYTES,
  UPLOAD_SIGNATURE_TTL_SECONDS
} from "./constants";

const nonEmptyId = z.string().trim().min(1).max(128);

export const signUploadInputSchema = z.object({
  productId: nonEmptyId,
  fileName: z.string().trim().min(1).max(255),
  fileType: z.enum(MEDIA_ALLOWED_MIME_TYPES),
  fileSize: z.number().int().positive().max(MEDIA_MAX_FILE_SIZE_BYTES)
});

export const completeUploadInputSchema = z.object({
  productId: nonEmptyId,
  publicId: z.string().trim().min(1).max(255),
  url: z.string().url().max(2000),
  width: z.number().int().positive().max(10000).nullable().optional(),
  height: z.number().int().positive().max(10000).nullable().optional(),
  format: z.string().trim().toLowerCase().max(20).nullable().optional(),
  signature: z.string().trim().length(40),
  version: z.number().int().positive(),
  resourceType: z.literal("image"),
  issuedAt: z.number().int().positive()
}).superRefine((value, ctx) => {
  const expiresAt = value.issuedAt + UPLOAD_SIGNATURE_TTL_SECONDS;
  const now = Math.floor(Date.now() / 1000);

  if (now > expiresAt) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Upload signature expired. Request a new signature."
    });
  }
});

export const reorderMediaInputSchema = z.object({
  productId: nonEmptyId,
  imageIds: z.array(nonEmptyId).min(1).max(100)
});

export const setPrimaryMediaInputSchema = z.object({
  productId: nonEmptyId,
  imageId: nonEmptyId
});

export const listMediaInputSchema = z.object({
  productId: nonEmptyId
});
