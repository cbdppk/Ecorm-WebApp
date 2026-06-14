import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for seeding");
}

const pool = new Pool({ connectionString: databaseUrl });
const prisma = new PrismaClient({
  adapter: new PrismaPg(pool)
});

const categories = [
  { slug: "electronics", name: "Electronics" },
  { slug: "home-kitchen", name: "Home & Kitchen" },
  { slug: "fashion", name: "Fashion" },
  { slug: "beauty", name: "Beauty" },
  { slug: "sports-outdoors", name: "Sports & Outdoors" },
  { slug: "mobile-accessories", name: "Mobile Accessories", parentSlug: "electronics" }
];

const productTitles = [
  "Accra Smart Kettle",
  "Kumasi Bluetooth Speaker",
  "Volta Running Shoes",
  "Cape Coast Tote Bag",
  "Tamale Headphones",
  "Tema Power Bank",
  "Ashanti Blender",
  "Labadi Beach Towel",
  "Northern Trail Backpack",
  "Osu Desk Lamp",
  "Takoradi Water Bottle",
  "Adenta Yoga Mat",
  "Spintex Wireless Mouse",
  "Aburi Scented Candle",
  "Ejisu Travel Mug",
  "Ho Portable Fan",
  "Kasoa Smart Plug",
  "Sunyani Hair Dryer",
  "Madina Gym Shorts",
  "Amasaman Phone Stand"
];

const seededUsers = [
  {
    email: "admin@example.test",
    name: "Admin User",
    roles: ["ADMIN", "OPS", "USER"]
  },
  {
    email: "ops@example.test",
    name: "Ops Lead",
    roles: ["OPS", "USER"]
  },
  {
    email: "support@example.test",
    name: "Support Agent",
    roles: ["SUPPORT", "USER"]
  },
  {
    email: "shopper@example.test",
    name: "Ama Shopper",
    roles: ["USER"]
  },
  {
    email: "buyer@example.test",
    name: "Kojo Buyer",
    roles: ["USER"]
  },
  {
    email: "guest-tracking@example.test",
    name: "Guest Tracking User",
    roles: ["USER"]
  }
];

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function resetDatabase() {
  await prisma.auditLog.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderStatusTransition.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.productCategory.deleteMany();
  await prisma.product.deleteMany();
  await prisma.discount.deleteMany();
  await prisma.address.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
}

async function seedUsersAndAddresses() {
  const createdUsers = {};

  for (const user of seededUsers) {
    createdUsers[user.email] = await prisma.user.create({ data: user });
  }

  await prisma.address.createMany({
    data: [
      {
        userId: createdUsers["shopper@example.test"].id,
        label: "Home",
        fullName: "Ama Shopper",
        phone: "+233201234567",
        line1: "12 Independence Ave",
        city: "Accra",
        region: "Greater Accra",
        postalCode: "GA-123-4567",
        country: "GH",
        isDefaultBilling: true,
        isDefaultShipping: true
      },
      {
        userId: createdUsers["buyer@example.test"].id,
        label: "Studio",
        fullName: "Kojo Buyer",
        phone: "+233209876543",
        line1: "55 Spintex Road",
        city: "Accra",
        region: "Greater Accra",
        postalCode: "GA-532-9001",
        country: "GH",
        isDefaultBilling: true,
        isDefaultShipping: true
      },
      {
        userId: createdUsers["admin@example.test"].id,
        label: "Office",
        fullName: "Admin User",
        phone: "+233241234567",
        line1: "88 Ring Road Central",
        city: "Accra",
        region: "Greater Accra",
        postalCode: "GA-424-1111",
        country: "GH",
        isDefaultBilling: true,
        isDefaultShipping: true
      }
    ]
  });

  return {
    admin: createdUsers["admin@example.test"],
    ops: createdUsers["ops@example.test"],
    support: createdUsers["support@example.test"],
    shopper: createdUsers["shopper@example.test"],
    buyer: createdUsers["buyer@example.test"],
    guestTracking: createdUsers["guest-tracking@example.test"]
  };
}

async function seedCategories() {
  const created = new Map();

  for (const category of categories.filter((c) => !c.parentSlug)) {
    const record = await prisma.category.create({
      data: {
        slug: category.slug,
        name: category.name
      }
    });

    created.set(category.slug, record.id);
  }

  for (const category of categories.filter((c) => c.parentSlug)) {
    const parentId = created.get(category.parentSlug);
    const record = await prisma.category.create({
      data: {
        slug: category.slug,
        name: category.name,
        parentId
      }
    });

    created.set(category.slug, record.id);
  }

  return created;
}

async function seedProducts(adminUserId, categoryMap) {
  for (let index = 0; index < productTitles.length; index += 1) {
    const title = productTitles[index];
    const slug = slugify(title);
    const basePrice = 3500 + index * 275;
    const stock = 15 + (index % 7) * 5;

    const createdProduct = await prisma.product.create({
      data: {
        title,
        slug,
        description: `${title} built for Ghanaian shoppers with fast local delivery and dependable quality.`,
        status: "ACTIVE"
      }
    });

    const categoryOptions = ["electronics", "home-kitchen", "fashion", "beauty", "sports-outdoors"];
    const firstCategory = categoryOptions[index % categoryOptions.length];
    const secondCategory = categoryOptions[(index + 2) % categoryOptions.length];

    const firstCategoryId = categoryMap.get(firstCategory);
    const secondCategoryId = categoryMap.get(secondCategory);

    if (!firstCategoryId || !secondCategoryId) {
      throw new Error("Seed category mapping is incomplete.");
    }

    await prisma.productCategory.createMany({
      data: [
        { productId: createdProduct.id, categoryId: firstCategoryId },
        { productId: createdProduct.id, categoryId: secondCategoryId }
      ],
      skipDuplicates: true
    });

    await prisma.productImage.createMany({
      data: [
        {
          productId: createdProduct.id,
          storageKey: `${slug}-primary.jpg`,
          url: "/placeholders/product-primary.svg",
          alt: `${title} primary image`,
          width: 1200,
          height: 1200,
          format: "jpg",
          sortOrder: 0,
          isPrimary: true,
          createdByUserId: adminUserId
        },
        {
          productId: createdProduct.id,
          storageKey: `${slug}-detail.jpg`,
          url: "/placeholders/product-detail.svg",
          alt: `${title} detail image`,
          width: 1200,
          height: 1200,
          format: "jpg",
          sortOrder: 1,
          isPrimary: false,
          createdByUserId: adminUserId
        }
      ]
    });

    await prisma.productVariant.create({
      data: {
        productId: createdProduct.id,
        sku: `SKU-${(index + 1).toString().padStart(4, "0")}-STD`,
        priceCents: basePrice,
        compareAtCents: basePrice + 1000,
        currency: "GHS",
        attributes: { size: "standard", color: "black" },
        inventory: {
          create: {
            stockOnHand: stock,
            reserved: 0
          }
        }
      }
    });

    await prisma.productVariant.create({
      data: {
        productId: createdProduct.id,
        sku: `SKU-${(index + 1).toString().padStart(4, "0")}-DLX`,
        priceCents: basePrice + 1500,
        compareAtCents: basePrice + 2500,
        currency: "GHS",
        attributes: { size: "deluxe", color: "silver" },
        inventory: {
          create: {
            stockOnHand: stock - 3,
            reserved: 0
          }
        }
      }
    });
  }
}

async function seedDiscounts() {
  await prisma.discount.createMany({
    data: [
      {
        code: "AKWAABA10",
        type: "PERCENT",
        value: 10,
        minOrderCents: 5000,
        maxDiscount: 2500,
        maxRedemptions: 500,
        isActive: true
      },
      {
        code: "FREESHIP5",
        type: "FIXED",
        value: 500,
        minOrderCents: 3000,
        maxRedemptions: 300,
        isActive: true
      }
    ]
  });
}

function makeOrderNumber(index) {
  return `ECW-20260311-SEED${String(index).padStart(2, "0")}`;
}

async function seedOrders(users) {
  const variants = await prisma.productVariant.findMany({
    orderBy: { createdAt: "asc" },
    take: 6,
    include: {
      product: {
        select: {
          title: true
        }
      }
    }
  });

  if (variants.length < 4) {
    throw new Error("Not enough variants to seed orders.");
  }

  const orders = [
    {
      orderNumber: makeOrderNumber(1),
      userId: users.shopper.id,
      status: "PAID",
      customerName: "Ama Shopper",
      customerEmail: users.shopper.email,
      customerPhone: "+233201234567",
      customerPhoneNormalized: "+233201234567",
      whatsappNumber: "+233201234567",
      whatsappNumberNormalized: "+233201234567",
      whatsappOptIn: true,
      deliveryMethod: "standard",
      deliveryLabel: "Standard delivery",
      deliveryFeeCents: 2500,
      discountCents: 800,
      items: [
        { variant: variants[0], qty: 1 },
        { variant: variants[1], qty: 2 }
      ],
      shippingAddressJson: {
        fullName: "Ama Shopper",
        email: users.shopper.email,
        phone: "+233201234567",
        whatsappNumber: "+233201234567",
        line1: "12 Independence Ave",
        line2: null,
        city: "Accra",
        region: "Greater Accra",
        postalCode: "GA-123-4567",
        country: "GH",
        deliveryMethod: "standard",
        deliveryLabel: "Standard delivery"
      },
      payment: {
        provider: "stripe",
        providerRef: "seed_pi_paid_001",
        status: "SUCCEEDED"
      }
    },
    {
      orderNumber: makeOrderNumber(2),
      userId: users.buyer.id,
      status: "FULFILLING",
      customerName: "Kojo Buyer",
      customerEmail: users.buyer.email,
      customerPhone: "+233209876543",
      customerPhoneNormalized: "+233209876543",
      whatsappNumber: "+233209876543",
      whatsappNumberNormalized: "+233209876543",
      whatsappOptIn: true,
      deliveryMethod: "express",
      deliveryLabel: "Express delivery",
      deliveryFeeCents: 5000,
      discountCents: 0,
      items: [
        { variant: variants[2], qty: 1 },
        { variant: variants[3], qty: 1 }
      ],
      shippingAddressJson: {
        fullName: "Kojo Buyer",
        email: users.buyer.email,
        phone: "+233209876543",
        whatsappNumber: "+233209876543",
        line1: "55 Spintex Road",
        line2: "Block C",
        city: "Accra",
        region: "Greater Accra",
        postalCode: "GA-532-9001",
        country: "GH",
        deliveryMethod: "express",
        deliveryLabel: "Express delivery"
      },
      payment: {
        provider: "stripe",
        providerRef: "seed_pi_paid_002",
        status: "SUCCEEDED"
      }
    },
    {
      orderNumber: makeOrderNumber(3),
      userId: users.guestTracking.id,
      status: "PAYMENT_PENDING",
      customerName: "Guest Tracking User",
      customerEmail: users.guestTracking.email,
      customerPhone: "+233271112223",
      customerPhoneNormalized: "+233271112223",
      whatsappNumber: null,
      whatsappNumberNormalized: null,
      whatsappOptIn: false,
      deliveryMethod: "standard",
      deliveryLabel: "Standard delivery",
      deliveryFeeCents: 0,
      discountCents: 1200,
      items: [
        { variant: variants[4], qty: 1 },
        { variant: variants[5], qty: 1 }
      ],
      shippingAddressJson: {
        fullName: "Guest Tracking User",
        email: users.guestTracking.email,
        phone: "+233271112223",
        whatsappNumber: null,
        line1: "7 Oxford Street",
        line2: null,
        city: "Accra",
        region: "Greater Accra",
        postalCode: null,
        country: "GH",
        deliveryMethod: "standard",
        deliveryLabel: "Standard delivery"
      },
      payment: {
        provider: "stripe",
        providerRef: "seed_pi_pending_003",
        status: "PROCESSING"
      }
    }
  ];

  for (const orderSeed of orders) {
    const subtotalCents = orderSeed.items.reduce(
      (sum, item) => sum + item.variant.priceCents * item.qty,
      0
    );
    const totalCents = subtotalCents - orderSeed.discountCents + orderSeed.deliveryFeeCents;

    await prisma.order.create({
      data: {
        orderNumber: orderSeed.orderNumber,
        userId: orderSeed.userId,
        status: orderSeed.status,
        subtotalCents,
        discountCents: orderSeed.discountCents,
        deliveryFeeCents: orderSeed.deliveryFeeCents,
        totalCents,
        currency: "GHS",
        customerName: orderSeed.customerName,
        customerEmail: orderSeed.customerEmail,
        customerPhone: orderSeed.customerPhone,
        customerPhoneNormalized: orderSeed.customerPhoneNormalized,
        whatsappNumber: orderSeed.whatsappNumber,
        whatsappNumberNormalized: orderSeed.whatsappNumberNormalized,
        whatsappOptIn: orderSeed.whatsappOptIn,
        deliveryMethod: orderSeed.deliveryMethod,
        deliveryLabel: orderSeed.deliveryLabel,
        shippingAddressJson: orderSeed.shippingAddressJson,
        items: {
          create: orderSeed.items.map((item) => ({
            variantId: item.variant.id,
            qty: item.qty,
            unitPriceCents: item.variant.priceCents,
            titleSnapshot: item.variant.product.title,
            skuSnapshot: item.variant.sku
          }))
        },
        payments: {
          create: {
            provider: orderSeed.payment.provider,
            providerRef: orderSeed.payment.providerRef,
            status: orderSeed.payment.status,
            amountCents: totalCents,
            currency: "GHS"
          }
        }
      }
    });
  }
}

async function main() {
  await resetDatabase();
  const users = await seedUsersAndAddresses();
  const categoryMap = await seedCategories();
  await seedProducts(users.admin.id, categoryMap);
  await seedDiscounts();
  await seedOrders(users);

  const productCount = await prisma.product.count();
  const variantCount = await prisma.productVariant.count();
  const inventoryCount = await prisma.inventory.count();
  const userCount = await prisma.user.count();
  const orderCount = await prisma.order.count();
  const seededOrderNumbers = await prisma.order.findMany({
    orderBy: { createdAt: "asc" },
    select: { orderNumber: true }
  });

  console.log(
    `Seed complete: ${productCount} products, ${variantCount} variants, ${inventoryCount} inventory rows, ${userCount} users, ${orderCount} orders.`
  );
  console.log(
    `Seeded users: ${seededUsers.map((user) => `${user.email} [${user.roles.join(", ")}]`).join(" | ")}`
  );
  console.log(
    `Seeded order numbers: ${seededOrderNumbers.map((order) => order.orderNumber).join(", ")}`
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
