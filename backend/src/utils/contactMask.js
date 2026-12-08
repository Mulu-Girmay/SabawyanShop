const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_REGEX = /(?:\+?\d[\d\s().-]{7,}\d)/g;

/**
 * Mask email addresses and phone numbers in chat content before a confirmed
 * order, booking, or accepted custom quote exists (FR-52, BR-16).
 */
export const maskContactDetails = (text = "") => {
  if (typeof text !== "string" || !text) return text;
  return text
    .replace(EMAIL_REGEX, "[email hidden until order confirmed]")
    .replace(PHONE_REGEX, "[phone hidden until order confirmed]");
};

export const containsContactDetails = (text = "") => {
  if (typeof text !== "string") return false;
  return EMAIL_REGEX.test(text) || PHONE_REGEX.test(text);
};
