export const EXCHANGE_RATES = {
  ETB: 1,
  USD: 0.0078,
  EUR: 0.0072,
  GBP: 0.0061,
};

export const formatETB = (amount = 0) =>
  `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(Number(amount) || 0)} ETB`;

export const formatCurrency = (amount = 0, currency = 'ETB') => {
  const num = Number(amount) || 0;
  if (currency === 'ETB') return formatETB(num);
  const converted = num * (EXCHANGE_RATES[currency] || 1);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(converted);
};

export const formatDualCurrency = (amountEtb = 0, targetCurrency = 'USD') => {
  if (!targetCurrency || targetCurrency === 'ETB') return formatETB(amountEtb);
  return `${formatETB(amountEtb)} (~${formatCurrency(amountEtb, targetCurrency)})`;
};

const EC_MONTHS_EN = [
  'Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit',
  'Megabit', 'Miazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume',
];

export const toEthiopianDate = (input) => {
  if (!input) return '';
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';

  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();

  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  const jdn =
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;

  const r = (jdn - 1723856) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const ecYear =
    4 * Math.floor((jdn - 1723856) / 1461) +
    Math.floor(r / 365) -
    Math.floor(r / 1460);
  const ecMonth = Math.floor(n / 30) + 1;
  const ecDay = (n % 30) + 1;

  const monthName = EC_MONTHS_EN[Math.max(0, Math.min(12, ecMonth - 1))];
  return `${monthName} ${ecDay}, ${ecYear} EC`;
};

export const formatDate = (input, includeEthiopian = true) => {
  if (!input) return '—';
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '—';
  const greg = d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  return includeEthiopian ? `${greg} (${toEthiopianDate(d)})` : greg;
};
