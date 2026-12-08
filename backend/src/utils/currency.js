export const DEFAULT_EXCHANGE_RATES = {
  ETB: 1,
  USD: 0.0078,
  EUR: 0.0072,
  GBP: 0.0061,
};

/**
 * Convert an amount in ETB to approximate diaspora currencies (USD, EUR, GBP).
 */
export const convertEtbPrices = (amountEtb, rates = DEFAULT_EXCHANGE_RATES) => {
  const base = Number(amountEtb) || 0;
  const r = { ...DEFAULT_EXCHANGE_RATES, ...(rates || {}) };
  return {
    ETB: Math.round(base * 100) / 100,
    USD: Math.round(base * r.USD * 100) / 100,
    EUR: Math.round(base * r.EUR * 100) / 100,
    GBP: Math.round(base * r.GBP * 100) / 100,
  };
};

export const attachCurrencyConversions = (listingObj, rates = DEFAULT_EXCHANGE_RATES) => {
  if (!listingObj) return listingObj;
  const out = typeof listingObj.toObject === "function" ? listingObj.toObject() : { ...listingObj };
  if (typeof out.price === "number") {
    out.priceConverted = convertEtbPrices(out.discountPrice || out.price, rates);
  }
  if (out.rentalTerms?.dailyRate) {
    out.rentalTerms = {
      ...out.rentalTerms,
      dailyRateConverted: convertEtbPrices(out.rentalTerms.dailyRate, rates),
      depositConverted: convertEtbPrices(out.rentalTerms.deposit || 0, rates),
    };
  }
  return out;
};
