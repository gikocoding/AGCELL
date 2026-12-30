import { PrismaService } from "../../database/prisma.service";
import type { AuthUser } from "../types/auth-user";
import { UnitCategory } from "@prisma/client";

export const OFFICIAL_CATEGORIES: UnitCategory[] = [
  UnitCategory.IBOX,
  UnitCategory.BEA_CUKAI,
];

export async function getSellerAccess(prisma: PrismaService, user: AuthUser) {
  const setting = await prisma.appSetting.findUnique({
    where: { id: "global" },
  });
  const officialOnly =
    user.sellerGroup === "CORE_TEAM"
      ? !(setting?.core_all_categories ?? true)
      : (setting?.regular_official_only ?? true);
  return {
    officialOnly,
    canSubmitUnit: setting?.seller_can_submit_unit ?? true,
  };
}
