/**
 * Bilingual Amharic (Ge'ez) <-> English transliteration synonym map for FR-7.
 * Searching either "habesha kemis" or "ሐበሻ ቀሚስ" matches the same cultural listings.
 */
const CULTURAL_SYNONYMS = [
  ["habesha kemis", "habesha qemis", "ሐበሻ ቀሚስ", "ሀበሻ ቀሚስ"],
  ["netela", "ነጠላ"],
  ["gabi", "ጋቢ"],
  ["shamma", "ሸማ"],
  ["kaba", "ካባ"],
  ["jebba", "ጀባ"],
  ["tilf", "ጥልፍ"],
  ["jebena", "ጀበና"],
  ["rekebot", "ረከቦት"],
  ["sini", "ሲኒ"],
  ["mesob", "መሶብ"],
  ["mitad", "ምጣድ"],
  ["masinko", "ማሲንቆ"],
  ["krar", "ክራር"],
  ["washint", "ዋሽንት"],
  ["kebero", "ከበሮ"],
  ["begena", "በገና"],
  ["tsenatsel", "sistrum", "ጸናጽል", "ፅናፅል"],
  ["berbere", "በርበሬ"],
  ["mitmita", "ሚጥሚጣ"],
  ["tej", "ጠጅ"],
  ["coffee", "buna", "ቡና"],
  ["honey", "mar", "ማር"],
  ["cross", "meskel", "መስቀል"],
  ["timket", "ጥምቀት"],
  ["genna", "ገና"],
  ["enkutatash", "እንቁጣጣሽ"],
  ["wedding", "serg", "ሰርግ"],
  ["oromo", "ኦሮሞ"],
  ["amhara", "አማራ"],
  ["tigray", "ትግራይ"],
  ["gurage", "ጉራጌ"],
  ["sidama", "ሲዳማ"],
  ["wolaita", "ወላይታ"],
  ["afar", "አፋር"],
  ["somali", "ሶማሌ"],
  ["gambela", "ጋምቤላ"],
  ["benishangul", "ቤኒሻንጉል"],
];

export const expandCulturalSearchTerms = (rawQuery = "") => {
  const normalized = rawQuery.trim().toLowerCase();
  if (!normalized) return [];

  const terms = new Set([normalized]);
  for (const token of normalized.split(/\s+/)) {
    if (token.length >= 2) terms.add(token);
  }

  for (const group of CULTURAL_SYNONYMS) {
    const matched = group.some(
      (term) =>
        normalized.includes(term.toLowerCase()) ||
        term.toLowerCase().includes(normalized),
    );
    if (matched) {
      for (const term of group) {
        terms.add(term);
      }
    }
  }

  return Array.from(terms);
};

export const buildSearchKeywords = (fields = []) => {
  const combined = fields.filter(Boolean).join(" ").toLowerCase();
  const expanded = expandCulturalSearchTerms(combined);
  return Array.from(new Set(expanded));
};
