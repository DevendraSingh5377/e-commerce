export const currency = (value = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export const getEffectivePrice = (price = 0, discountPrice = 0) => {
  const base = Number(price) || 0;
  const disc = Number(discountPrice) || 0;
  return disc > 0 && disc < base ? disc : base;
};

export const getDiscountPercent = (price = 0, discountPrice = 0) => {
  const base = Number(price) || 0;
  const effective = getEffectivePrice(base, discountPrice);
  if (base <= 0 || effective >= base) return 0;
  return Math.round(((base - effective) / base) * 100);
};
