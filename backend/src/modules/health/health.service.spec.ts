import { ServiceUnavailableException } from '@nestjs/common';
import type { PrismaService } from '../../database/prisma.service';
import { HealthService } from './health.service';

describe('HealthService', () => {
  const queryRaw = jest.fn();
  const prisma = { $queryRaw: queryRaw } as unknown as PrismaService;
  const service = new HealthService(prisma);

  beforeEach(() => {
    queryRaw.mockReset();
  });

  it('returns liveness information', () => {
    const result = service.getLiveness();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('agcell-backend');
    expect(typeof result.uptimeSeconds).toBe('number');
    expect(new Date(result.timestamp).toString()).not.toBe('Invalid Date');
  });

  it('reports database health when query succeeds', async () => {
    queryRaw.mockResolvedValue([{ '?column?': 1 }]);

    const result = await service.getDatabaseHealth();

    expect(result.status).toBe('ok');
    expect(result.database).toBe('up');
    expect(result.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it('throws 503 when database query fails', async () => {
    queryRaw.mockRejectedValue(new Error('connection refused'));

    await expect(service.getDatabaseHealth()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
