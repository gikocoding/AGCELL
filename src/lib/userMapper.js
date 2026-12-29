const BACKEND_ROLE_MAP = {
  SUPER_ADMIN: "super_admin",
  ADMIN: "admin",
  SELLER: "seller",
};

const BACKEND_SELLER_GROUP_MAP = {
  CORE_TEAM: "Core Team",
  REGULAR_SELLER: "Regular Seller",
};

export function mapBackendRole(role) {
  return BACKEND_ROLE_MAP[role] || "seller";
}

export function mapBackendSellerGroup(group) {
  return BACKEND_SELLER_GROUP_MAP[group] || null;
}

export function adaptBackendUser(backendUser) {
  if (!backendUser) return null;
  const role = mapBackendRole(backendUser.role);

  return {
    id: backendUser.id,
    backend_id: backendUser.id,
    username: backendUser.username,
    name: backendUser.name,
    role,
    seller_group:
      role === "seller"
        ? mapBackendSellerGroup(backendUser.sellerGroup) || "Regular Seller"
        : null,
    target_margin: Number(
      backendUser.targetMargin ?? backendUser.target_margin ?? 0,
    ),
    active: true,
  };
}