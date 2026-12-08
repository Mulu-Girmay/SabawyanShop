const ETHIOPIAN_MONTHS_EN = [
  "Meskerem",
  "Tikimt",
  "Hidar",
  "Tahsas",
  "Tir",
  "Yekatit",
  "Megabit",
  "Miazia",
  "Ginbot",
  "Sene",
  "Hamle",
  "Nehase",
  "Pagume",
];

const ETHIOPIAN_MONTHS_AM = [
  "መስከረም",
  "ጥቅምት",
  "ኅዳር",
  "ታኅሣሥ",
  "ጥር",
  "የካቲት",
  "መጋቢት",
  "ሚያዝያ",
  "ግንቦት",
  "ሰኔ",
  "ሐምሌ",
  "ነሐሴ",
  "ጳጉሜ",
];

/**
 * Convert a Gregorian Date to Ethiopian Calendar (Ge'ez / EC) via Julian Day Number.
 */
export const toEthiopianDate = (inputDate) => {
  const date = inputDate instanceof Date ? inputDate : new Date(inputDate);
  if (Number.isNaN(date.getTime())) return null;

  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();

  // Gregorian to Julian Day Number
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

  // JDN to Ethiopian Calendar (epoch JDN 1723856 + 365 days offset)
  const r = (jdn - 1723856) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);

  const ecYear =
    4 * Math.floor((jdn - 1723856) / 1461) +
    Math.floor(r / 365) -
    Math.floor(r / 1460);
  const ecMonth = Math.floor(n / 30) + 1;
  const ecDay = (n % 30) + 1;

  const monthIdx = Math.max(0, Math.min(12, ecMonth - 1));

  return {
    year: ecYear,
    month: ecMonth,
    day: ecDay,
    monthNameEn: ETHIOPIAN_MONTHS_EN[monthIdx],
    monthNameAm: ETHIOPIAN_MONTHS_AM[monthIdx],
    formatted: `${ecYear}-${String(ecMonth).padStart(2, "0")}-${String(ecDay).padStart(2, "0")}`,
    displayEn: `${ETHIOPIAN_MONTHS_EN[monthIdx]} ${ecDay}, ${ecYear} EC`,
    displayAm: `${ETHIOPIAN_MONTHS_AM[monthIdx]} ${ecDay}፣ ${ecYear}`,
  };
};

export const formatDualDate = (date) => ({
  gregorian: new Date(date).toISOString(),
  ethiopian: toEthiopianDate(date),
});
