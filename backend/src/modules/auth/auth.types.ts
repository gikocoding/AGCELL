import type { AuthUser } from '../../common/types/auth-user';

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: AuthUser;
}

export interface AccessTokenPayload {
  sub: string;
  username: string;
  name: string;
  role: AuthUser['role'];
  sellerGroup: AuthUser['sellerGroup'];
  type: 'access';
}

export interface RefreshTokenPayload extends Omit<AccessTokenPayload, 'type'> {
  type: 'refresh';
  jti: string;
}
