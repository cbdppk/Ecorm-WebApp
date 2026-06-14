export const DELIVERY_OPTIONS = [
  {
    id: "standard",
    label: "Standard delivery",
    description: "2-4 business days",
    feeCents: 2500
  },
  {
    id: "express",
    label: "Express delivery",
    description: "Same day in supported cities",
    feeCents: 5000
  }
] as const;

export type DeliveryOptionId = (typeof DELIVERY_OPTIONS)[number]["id"];

export const FREE_STANDARD_DELIVERY_THRESHOLD_CENTS = 50_000;

export function isDeliveryOption(value: string): value is DeliveryOptionId {
  return DELIVERY_OPTIONS.some((option) => option.id === value);
}

export function getDeliveryOption(value: string | null | undefined) {
  return DELIVERY_OPTIONS.find((option) => option.id === value) ?? DELIVERY_OPTIONS[0];
}

export function getDeliveryFeeCents(subtotalCents: number, deliveryMethod: string | null | undefined) {
  const option = getDeliveryOption(deliveryMethod);
  if (
    option.id === "standard" &&
    subtotalCents >= FREE_STANDARD_DELIVERY_THRESHOLD_CENTS
  ) {
    return 0;
  }

  return option.feeCents;
}

export function describeDeliveryFee(subtotalCents: number, deliveryMethod: string | null | undefined) {
  const option = getDeliveryOption(deliveryMethod);
  const feeCents = getDeliveryFeeCents(subtotalCents, deliveryMethod);
  const isFree =
    option.id === "standard" &&
    subtotalCents >= FREE_STANDARD_DELIVERY_THRESHOLD_CENTS;

  return {
    ...option,
    feeCents,
    isFree
  };
}
