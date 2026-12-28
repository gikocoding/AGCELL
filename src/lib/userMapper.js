const BACKEND_ROLE_MAP = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  SELLER: 'seller',
};

const BACKEND_SELLER_GROUP_MAP = {
  CORE_TEAM: 'Core Team',
  REGULAR_SELLER: 'Regular Seller',
};

export function mapBackendRole(role) {
  return BACKEND_ROLE_MAP[role] || 'seller';
}

export function mapBackendSellerGroup(group) {
  return BACKEND_SELLER_GROUP_MAP[group] || null;
}

export function adaptBackendUser(backendUser, localUsers = []) {
  if (!backendUser) return null;

  const username = (backendUser.username || '').toLowerCase();
  const localMatch = localUsers.find(
    (u) => (u.username || '').toLowerCase() === username,
  );

  const role = mapBackendRole(backendUser.role);
  const sellerGroup = mapBackendSellerGroup(backendUser.sellerGroup);

  if (localMatch) {
    return {
      ...localMatch,
      id: localMatch.id,
      backend_id: backendUser.id,
      username: backendUser.username,
      name: backendUser.name,
      role,
      seller_group:
        role === 'seller'
          ? sellerGroup || localMatch.seller_group || 'Regular Seller'
          : null,
      active: true,
    };
  }

  return {
    id: backendUser.id,
    backend_id: backendUser.id,
    username: backendUser.username,
    name: backendUser.name,
    role,
    seller_group: role === 'seller' ? sellerGroup : null,
    target_margin: 0,
    active: true,
  };
}
