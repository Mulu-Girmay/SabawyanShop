import path from "path";

const ALLOWED_EXTENSIONS = /\.(jpeg|jpg|png|gif|webp|pdf|mp4|mov|webm|mp3|ogg|wav|m4a)$/i;
const ALLOWED_MIME_PREFIXES = [
  "image/",
  "video/",
  "audio/",
  "application/pdf",
];

const isAllowedFile = (filename = "", mimetype = "") => {
  const extOk = ALLOWED_EXTENSIONS.test(path.extname(filename).toLowerCase());
  const mimeOk = ALLOWED_MIME_PREFIXES.some((prefix) =>
    mimetype.toLowerCase().startsWith(prefix),
  );
  return extOk || mimeOk;
};

/**
 * Lightweight multipart/form-data parser for Express (zero external dependencies)
 * that populates req.file / req.files and req.body cleanly while enforcing
 * allowed file types and size limits (FR-68).
 */
const parseMultipart = (req, maxFileSize = 10 * 1024 * 1024, maxFiles = 10) =>
  new Promise((resolve, reject) => {
    const contentType = req.headers["content-type"] || "";
    const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
    if (!boundaryMatch) {
      return resolve({ fields: {}, files: [] });
    }

    const boundary = boundaryMatch[1] || boundaryMatch[2];
    const chunks = [];
    let totalBytes = 0;
    const maxTotal = maxFileSize * maxFiles + 1024 * 1024;

    req.on("data", (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > maxTotal) {
        reject(Object.assign(new Error("Upload size limit exceeded"), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("error", reject);

    req.on("end", () => {
      try {
        const buffer = Buffer.concat(chunks);
        const raw = buffer.toString("latin1");
        const delimiter = `--${boundary}`;
        const parts = raw.split(delimiter).slice(1, -1);

        const fields = {};
        const files = [];

        for (const part of parts) {
          const headerEnd = part.indexOf("\r\n\r\n");
          if (headerEnd === -1) continue;

          const rawHeaders = part.slice(0, headerEnd);
          let rawBody = part.slice(headerEnd + 4);
          if (rawBody.endsWith("\r\n")) {
            rawBody = rawBody.slice(0, -2);
          }

          const nameMatch = rawHeaders.match(/name="([^"]+)"/i);
          if (!nameMatch) continue;
          const fieldName = nameMatch[1];

          const filenameMatch = rawHeaders.match(/filename="([^"]*)"/i);
          if (filenameMatch) {
            const originalname = filenameMatch[1];
            const mimeMatch = rawHeaders.match(/Content-Type:\s*([^\r\n]+)/i);
            const mimetype = mimeMatch ? mimeMatch[1].trim() : "application/octet-stream";
            const fileBuffer = Buffer.from(rawBody, "latin1");

            if (fileBuffer.length > maxFileSize) {
              return reject(
                Object.assign(
                  new Error(`File ${originalname} exceeds maximum size of ${Math.round(maxFileSize / (1024 * 1024))}MB`),
                  { statusCode: 400 },
                ),
              );
            }

            if (originalname && !isAllowedFile(originalname, mimetype)) {
              return reject(
                Object.assign(
                  new Error(`Unsupported file type for ${originalname}`),
                  { statusCode: 400 },
                ),
              );
            }

            if (originalname) {
              files.push({
                fieldname: fieldName,
                originalname,
                mimetype,
                size: fileBuffer.length,
                buffer: fileBuffer,
              });
            }
          } else {
            fields[fieldName] = Buffer.from(rawBody, "latin1").toString("utf8");
          }
        }

        resolve({ fields, files });
      } catch (err) {
        reject(err);
      }
    });
  });

export const createUploader = ({ maxFileSize = 10 * 1024 * 1024, maxFiles = 10 } = {}) => ({
  single: (fieldName) => async (req, res, next) => {
    const contentType = req.headers["content-type"] || "";
    if (!contentType.includes("multipart/form-data")) return next();
    try {
      const { fields, files } = await parseMultipart(req, maxFileSize, 1);
      req.body = { ...req.body, ...fields };
      req.file = files.find((f) => f.fieldname === fieldName) || files[0] || undefined;
      next();
    } catch (err) {
      next(err);
    }
  },
  array: (fieldName, limit = maxFiles) => async (req, res, next) => {
    const contentType = req.headers["content-type"] || "";
    if (!contentType.includes("multipart/form-data")) return next();
    try {
      const { fields, files } = await parseMultipart(req, maxFileSize, limit);
      req.body = { ...req.body, ...fields };
      const matched = files.filter((f) => !fieldName || f.fieldname === fieldName);
      req.files = matched.slice(0, limit);
      next();
    } catch (err) {
      next(err);
    }
  },
});

export const upload = createUploader();

export const validateAttachmentUrls = (attachments = [], maxCount = 10) => {
  if (!Array.isArray(attachments)) return { valid: false, error: "Attachments must be an array" };
  if (attachments.length > maxCount) {
    return { valid: false, error: `Maximum ${maxCount} attachments allowed` };
  }
  for (const att of attachments) {
    const url = typeof att === "string" ? att : att?.url;
    if (!url || typeof url !== "string") {
      return { valid: false, error: "Each attachment must include a valid URL" };
    }
    if (att?.size && att.size > 15 * 1024 * 1024) {
      return { valid: false, error: "Attachment exceeds 15MB size limit" };
    }
  }
  return { valid: true };
};
