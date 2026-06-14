"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { addItemToCart, applyCoupon, clearCart, removeCartItem, removeCoupon, updateCartItemQty } from "@/server/services/payments/cart";
import { createStripeCheckoutSession } from "@/server/services/payments/checkout";
import { checkoutInputSchema } from "@/server/validators/checkout";

const addItemSchema = z.object({
  variantId: z.string().min(1),
  qty: z.coerce.number().int().min(1).max(10).default(1)
});

const updateQtySchema = z.object({
  itemId: z.string().min(1),
  qty: z.coerce.number().int().min(1).max(10)
});

const removeSchema = z.object({
  itemId: z.string().min(1)
});

export async function addToCartAction(formData: FormData) {
  const parsed = addItemSchema.parse({
    variantId: formData.get("variantId"),
    qty: formData.get("qty")
  });
  await addItemToCart(parsed);
  redirect("/cart");
}

export async function updateCartQtyAction(formData: FormData) {
  const parsed = updateQtySchema.parse({
    itemId: formData.get("itemId"),
    qty: formData.get("qty")
  });
  await updateCartItemQty(parsed);
  redirect("/cart");
}

export async function removeCartItemAction(formData: FormData) {
  const parsed = removeSchema.parse({ itemId: formData.get("itemId") });
  await removeCartItem(parsed);
  redirect("/cart");
}

export async function clearCartAction() {
  await clearCart();
  redirect("/cart");
}

export async function applyCouponAction(formData: FormData) {
  try {
    await applyCoupon({ code: formData.get("code") });
  } catch {
    // swallow — UI will show no discount applied
  }
  redirect("/cart");
}

export async function removeCouponAction() {
  await removeCoupon();
  redirect("/cart");
}

export async function beginCheckoutAction(formData: FormData) {
  const parsed = checkoutInputSchema.parse({
    email: formData.get("email"),
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    whatsappNumber: formData.get("whatsappNumber"),
    whatsappOptIn: formData.get("whatsappOptIn"),
    deliveryMethod: formData.get("deliveryMethod"),
    addressLine1: formData.get("addressLine1"),
    addressLine2: formData.get("addressLine2"),
    city: formData.get("city"),
    region: formData.get("region"),
    postalCode: formData.get("postalCode"),
    country: formData.get("country"),
    deliveryInstructions: formData.get("deliveryInstructions")
  });

  const result = await createStripeCheckoutSession(parsed);

  if (!result.checkoutUrl) {
    throw new Error("Stripe session did not return a checkout URL");
  }

  redirect(result.checkoutUrl);
}
