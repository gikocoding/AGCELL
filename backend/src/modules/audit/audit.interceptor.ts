import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { mergeMap } from "rxjs/operators";
import { PrismaService } from "../../database/prisma.service";
import { AUDIT_KEY, AuditOptions } from "./audit.decorator";

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async intercept(context: ExecutionContext, next: CallHandler) {
    const options = this.reflector.get<AuditOptions>(
      AUDIT_KEY,
      context.getHandler(),
    );
    if (!options) return next.handle();

    const req = context.switchToHttp().getRequest();
    const before = options.snapshot
      ? await (this.prisma as any)[options.snapshot].findUnique({
          where: { id: req.params.id },
        })
      : null;

    return next.handle().pipe(
      mergeMap(async (result: any) => {
        try {
          await this.write(
            options,
            req,
            before ? { ...before, ...(result?.data ?? result) } : result,
          );
        } catch (err) {
          this.logger.error(
            "Gagal menulis audit log",
            err instanceof Error ? err.stack : String(err),
          );
        }
        return result;
      }),
    );
  }

  private async write(options: AuditOptions, req: any, result: any) {
    const data = result?.data ?? result;
    const actor = await this.prisma.user.findUnique({
      where: { id: req.user.id },
      select: { username: true },
    });
    const id = req.params?.id ?? req.params?.month ?? data?.id;

    await this.prisma.auditLog.create({
      data: {
        actor_user_id: req.user.id,
        actor_username: actor?.username ?? "sys",
        actor_role: req.user.role,
        action:
          typeof options.action === "function"
            ? options.action(data, req)
            : options.action,
        detail: options.detail?.(data, req) ?? null,
        entity_id: id != null ? String(id) : null,
        ip_address: req.ip ?? null,
      },
    });
  }
}
