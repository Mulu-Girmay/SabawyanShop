import AuditLog from "../models/AuditLog.js";
import logger from "./logger.js";

/**
 * Write an immutable audit log entry (FR-48, FR-67).
 */
export const recordAuditLog = async ({
  actorId,
  actorRole = "user",
  action,
  entityType,
  entityId,
  before = null,
  after = null,
  note = "",
  req = null,
}) => {
  try {
    if (!actorId || !action || !entityType) return null;
    return await AuditLog.create({
      actor: actorId,
      actorRole,
      action,
      entityType,
      entityId: entityId ? String(entityId) : undefined,
      before,
      after,
      note,
      ip: req?.ip || req?.socket?.remoteAddress || undefined,
      userAgent: req?.headers?.["user-agent"] || undefined,
    });
  } catch (error) {
    logger.error("Failed to record audit log:", error);
    return null;
  }
};
