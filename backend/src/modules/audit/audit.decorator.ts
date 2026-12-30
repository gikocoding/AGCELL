import { SetMetadata } from "@nestjs/common";

export type AuditSnapshot =
  "phoneUnit" | "user" | "supplier" | "customer" | "purchase" | "cashAccount";

export interface AuditOptions {
  action: string | ((data: any, req: any) => string);
  detail?: (data: any, req: any) => string;
  snapshot?: AuditSnapshot;
}

export const AUDIT_KEY = "audit";

export const Audit = (
  action: AuditOptions["action"],
  detail?: AuditOptions["detail"],
  snapshot?: AuditSnapshot,
) => SetMetadata(AUDIT_KEY, { action, detail, snapshot });
