import crypto from "crypto";

const getKey = () => {
  const secret =
    process.env.ID_ENCRYPTION_KEY ||
    process.env.JWT_SECRET ||
    "sabawyanshop-default-dev-key-change-in-prod";
  return crypto.createHash("sha256").update(secret).digest();
};

export const encryptSensitive = (plainText) => {
  if (!plainText) return plainText;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(String(plainText), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
};

export const decryptSensitive = (cipherText) => {
  if (!cipherText || !String(cipherText).includes(":")) return cipherText;
  const parts = String(cipherText).split(":");
  if (parts.length !== 3) return cipherText;
  const [ivHex, tagHex, dataHex] = parts;
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getKey(),
    Buffer.from(ivHex, "hex"),
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
};
