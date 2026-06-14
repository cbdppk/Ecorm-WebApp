import { Prisma } from "@prisma/client";

export const storeProductSelect = Prisma.validator<Prisma.ProductSelect>()({
  id: true,
  slug: true,
  title: true,
  description: true,
  status: true,
  categories: {
    select: {
      category: {
        select: {
          id: true,
          slug: true,
          name: true
        }
      }
    }
  },
  images: {
    select: {
      id: true,
      url: true,
      alt: true,
      width: true,
      height: true,
      format: true,
      sortOrder: true,
      isPrimary: true
    },
    orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }, { createdAt: "asc" }]
  },
  variants: {
    select: {
      id: true,
      sku: true,
      priceCents: true,
      compareAtCents: true,
      currency: true,
      attributes: true,
      inventory: {
        select: {
          stockOnHand: true,
          reserved: true
        }
      }
    }
  }
});

export const adminProductSelect = Prisma.validator<Prisma.ProductSelect>()({
  id: true,
  slug: true,
  title: true,
  description: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  categories: {
    select: {
      categoryId: true,
      category: {
        select: {
          slug: true,
          name: true
        }
      }
    }
  },
  images: {
    select: {
      id: true,
      storageKey: true,
      url: true,
      alt: true,
      width: true,
      height: true,
      format: true,
      sortOrder: true,
      isPrimary: true,
      createdByUserId: true,
      createdAt: true
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
  },
  variants: {
    select: {
      id: true,
      sku: true,
      priceCents: true,
      compareAtCents: true,
      currency: true,
      attributes: true,
      createdAt: true,
      updatedAt: true,
      inventory: {
        select: {
          stockOnHand: true,
          reserved: true,
          updatedAt: true
        }
      }
    },
    orderBy: {
      createdAt: "asc"
    }
  }
});
