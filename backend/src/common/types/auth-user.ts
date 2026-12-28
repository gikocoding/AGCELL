import type { SellerGroup, UserRole } from '@prisma/client';

/** Identity attached to `req.user` by JwtAuthGuard. Mirrors JWT claims. */
export interface AuthUser {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  sellerGroup: SellerGroup | null;
}
