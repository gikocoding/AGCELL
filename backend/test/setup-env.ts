process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.API_PREFIX = 'api/v1';
process.env.CORS_ORIGINS = 'http://localhost:5173';
process.env.SWAGGER_ENABLED = 'false';
process.env.DATABASE_URL =
  'postgresql://test:test@localhost:5432/agcell_test?schema=public';
process.env.DIRECT_URL =
  'postgresql://test:test@localhost:5432/agcell_test?schema=public';
process.env.JWT_ACCESS_SECRET =
  'test-access-secret-must-be-at-least-32-characters';
process.env.JWT_REFRESH_SECRET =
  'test-refresh-secret-must-be-at-least-32-characters';
