import { prisma } from "@/server/db/prisma";
import { getSession } from "@/server/auth/session";
import { z } from "zod";
import {
  completeUploadInputSchema,
  listMediaInputSchema,
  reorderMediaInputSchema,
  setPrimaryMediaInputSchema,
  signUploadInputSchema
} from "./validators";
import { buildUploadSignature, deleteCloudinaryAsset, getCloudinaryConfig, verifyUploadResponseSignature } from "./cloudinary";

type AllowedRole = "ADMIN" | "OPS";
type RequestMeta = { ip: string | null; userAgent: string | null };

const ALLOWED_ROLES: AllowedRole[] = ["ADMIN", "OPS"];

export class MediaError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function requireAdminOrOps() {
  const session = await getSession();
  if (!session) throw new MediaError("UNAUTHENTICATED", 401);

  const hasRole = ALLOWED_ROLES.some((role) => session.roles.includes(role));
  if (!hasRole) throw new MediaError("FORBIDDEN", 403);

  return session;
}

async function ensureProductExists(productId: string) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true }
  });

  if (!product) throw new MediaError("Product not found", 404);
}

async function resolveActorUserId(userId: string): Promise<string | null> {
  const actor = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true }
  });

  return actor?.id ?? null;
}

export async function createUploadSignature(input: unknown) {
  await requireAdminOrOps();
  const payload = signUploadInputSchema.parse(input);
  await ensureProductExists(payload.productId);

  return buildUploadSignature(payload.productId);
}

export async function completeUpload(input: unknown, meta?: RequestMeta) {
  const session = await requireAdminOrOps();
  const payload = completeUploadInputSchema.parse(input);

  if (!payload.publicId.startsWith(`product-${payload.productId}-`)) {
    throw new MediaError("publicId does not match product scope", 400);
  }

  await ensureProductExists(payload.productId);

  const config = getCloudinaryConfig();
  const isSignatureValid = verifyUploadResponseSignature(
    {
      publicId: payload.publicId,
      version: payload.version,
      signature: payload.signature
    },
    config.apiSecret
  );

  if (!isSignatureValid) {
    throw new MediaError("Upload response signature is invalid", 400);
  }

  const actorUserId = await resolveActorUserId(session.userId);

  const image = await prisma.$transaction(async (tx) => {
    const count = await tx.productImage.count({ where: { productId: payload.productId } });

    const created = await tx.productImage.create({
      data: {
        productId: payload.productId,
        storageKey: payload.publicId,
        url: payload.url,
        width: payload.width ?? null,
        height: payload.height ?? null,
        format: payload.format ?? null,
        sortOrder: count,
        isPrimary: count === 0,
        createdByUserId: actorUserId
      }
    });

    await tx.auditLog.create({
      data: {
        actorUserId,
        action: "PRODUCT_IMAGE_UPLOAD",
        entityType: "PRODUCT_IMAGE",
        entityId: created.id,
        ip: meta?.ip ?? null,
        userAgent: meta?.userAgent ?? null,
        afterJson: {
          productId: created.productId,
          storageKey: created.storageKey,
          url: created.url,
          width: created.width,
          height: created.height,
          format: created.format,
          sortOrder: created.sortOrder,
          isPrimary: created.isPrimary
        }
      }
    });

    return created;
  });

  return image;
}

export async function listProductMedia(input: unknown) {
  await requireAdminOrOps();
  const payload = listMediaInputSchema.parse(input);

  await ensureProductExists(payload.productId);

  return prisma.productImage.findMany({
    where: { productId: payload.productId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      productId: true,
      storageKey: true,
      url: true,
      width: true,
      height: true,
      format: true,
      sortOrder: true,
      isPrimary: true,
      createdAt: true
    }
  });
}

export async function reorderProductMedia(input: unknown, meta?: RequestMeta) {
  const session = await requireAdminOrOps();
  const payload = reorderMediaInputSchema.parse(input);

  const deduplicatedIds = [...new Set(payload.imageIds)];
  if (deduplicatedIds.length !== payload.imageIds.length) {
    throw new MediaError("Duplicate image IDs are not allowed", 400);
  }

  await ensureProductExists(payload.productId);

  const images = await prisma.productImage.findMany({
    where: { productId: payload.productId },
    select: { id: true, sortOrder: true, isPrimary: true }
  });

  if (images.length !== payload.imageIds.length) {
    throw new MediaError("imageIds must include every image for this product", 400);
  }

  const imageIdSet = new Set(images.map((image) => image.id));
  for (const imageId of payload.imageIds) {
    if (!imageIdSet.has(imageId)) {
      throw new MediaError("imageIds include items from another product", 400);
    }
  }

  const actorUserId = await resolveActorUserId(session.userId);

  await prisma.$transaction(async (tx) => {
    for (const [index, imageId] of payload.imageIds.entries()) {
      await tx.productImage.update({
        where: { id: imageId },
        data: { sortOrder: index }
      });
    }

    await tx.auditLog.create({
      data: {
        actorUserId,
        action: "PRODUCT_IMAGE_REORDER",
        entityType: "PRODUCT",
        entityId: payload.productId,
        ip: meta?.ip ?? null,
        userAgent: meta?.userAgent ?? null,
        beforeJson: images,
        afterJson: payload.imageIds.map((id, index) => ({ id, sortOrder: index }))
      }
    });
  });

  return listProductMedia({ productId: payload.productId });
}

export async function setPrimaryProductMedia(input: unknown, meta?: RequestMeta) {
  const session = await requireAdminOrOps();
  const payload = setPrimaryMediaInputSchema.parse(input);
  await ensureProductExists(payload.productId);

  const target = await prisma.productImage.findFirst({
    where: {
      id: payload.imageId,
      productId: payload.productId
    },
    select: { id: true, isPrimary: true }
  });

  if (!target) throw new MediaError("Image not found", 404);

  const actorUserId = await resolveActorUserId(session.userId);

  await prisma.$transaction(async (tx) => {
    await tx.productImage.updateMany({
      where: { productId: payload.productId },
      data: { isPrimary: false }
    });

    await tx.productImage.update({
      where: { id: payload.imageId },
      data: { isPrimary: true }
    });

    await tx.auditLog.create({
      data: {
        actorUserId,
        action: "PRODUCT_IMAGE_SET_PRIMARY",
        entityType: "PRODUCT_IMAGE",
        entityId: payload.imageId,
        ip: meta?.ip ?? null,
        userAgent: meta?.userAgent ?? null,
        beforeJson: target,
        afterJson: { id: payload.imageId, isPrimary: true }
      }
    });
  });

  return listProductMedia({ productId: payload.productId });
}

export async function deleteProductMedia(input: { imageId: string }, meta?: RequestMeta) {
  const session = await requireAdminOrOps();

  const payload = z.object({ imageId: z.string().trim().min(1) }).parse(input);

  const existing = await prisma.productImage.findUnique({
    where: { id: payload.imageId },
    select: {
      id: true,
      productId: true,
      storageKey: true,
      sortOrder: true,
      isPrimary: true,
      url: true
    }
  });

  if (!existing) throw new MediaError("Image not found", 404);

  await deleteCloudinaryAsset(existing.storageKey);
  const actorUserId = await resolveActorUserId(session.userId);

  await prisma.$transaction(async (tx) => {
    await tx.productImage.delete({ where: { id: existing.id } });

    const remaining = await tx.productImage.findMany({
      where: { productId: existing.productId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true }
    });

    for (const [index, image] of remaining.entries()) {
      await tx.productImage.update({ where: { id: image.id }, data: { sortOrder: index } });
    }

    if (existing.isPrimary && remaining.length > 0) {
      await tx.productImage.update({ where: { id: remaining[0].id }, data: { isPrimary: true } });
    }

    await tx.auditLog.create({
      data: {
        actorUserId,
        action: "PRODUCT_IMAGE_DELETE",
        entityType: "PRODUCT_IMAGE",
        entityId: existing.id,
        ip: meta?.ip ?? null,
        userAgent: meta?.userAgent ?? null,
        beforeJson: existing
      }
    });
  });

  return { deletedId: existing.id, productId: existing.productId };
}
