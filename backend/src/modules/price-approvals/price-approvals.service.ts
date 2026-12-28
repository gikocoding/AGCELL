import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PriceApprovalStatus, UserRole } from '@prisma/client';
import type { AuthUser } from '../../common/types/auth-user';
import { PrismaService } from '../../database/prisma.service';
import { paginated } from '../../common/dto/pagination-query.dto';
import {
  CreatePriceApprovalDto,
  ApprovePriceApprovalDto,
  RejectPriceApprovalDto,
  PriceApprovalsQueryDto,
} from './dto/price-approval.dto';

@Injectable()
export class PriceApprovalsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePriceApprovalDto, user: AuthUser) {
    if (user.role !== UserRole.SELLER) {
      throw new ForbiddenException('Hanya Seller yang dapat request price approval.');
    }

    const unit = await this.prisma.phoneUnit.findUnique({
      where: { id: dto.unit_id },
    });

    if (!unit || unit.is_deleted) {
      throw new NotFoundException('Unit tidak ditemukan.');
    }

    if (unit.status !== 'AVAILABLE') {
      throw new UnprocessableEntityException(
        `Unit tidak tersedia (status: ${unit.status}).`,
      );
    }

    const requestedPrice = BigInt(dto.requested_price);

    if (requestedPrice >= unit.minimum_price) {
      throw new UnprocessableEntityException(
        `Requested price (${requestedPrice}) >= minimum price (${unit.minimum_price}). Tidak perlu approval.`,
      );
    }

    const existingPending = await this.prisma.priceApproval.findFirst({
      where: {
        unit_id: dto.unit_id,
        status: PriceApprovalStatus.PENDING,
      },
    });

    if (existingPending) {
      throw new UnprocessableEntityException(
        'Unit ini sudah punya pending price approval.',
      );
    }

    const approval = await this.prisma.priceApproval.create({
      data: {
        unit_id: dto.unit_id,
        seller_id: user.id,
        requested_price: requestedPrice,
        status: PriceApprovalStatus.PENDING,
        note: dto.note ?? null,
      },
      include: {
        unit: {
          select: { model: true, minimum_price: true },
        },
        seller: {
          select: { name: true },
        },
      },
    });

    return this.toResponse(approval);
  }

  async findAll(query: PriceApprovalsQueryDto, user: AuthUser) {
    const where: any = {};

    if (user.role === UserRole.SELLER) {
      where.seller_id = user.id;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.seller_id && user.role !== UserRole.SELLER) {
      where.seller_id = query.seller_id;
    }

    if (query.unit_id) {
      where.unit_id = query.unit_id;
    }

    if (query.search) {
      where.OR = [
        { unit: { model: { contains: query.search, mode: 'insensitive' } } },
        { note: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [approvals, total] = await Promise.all([
      this.prisma.priceApproval.findMany({
        where,
        skip: query.skip,
        take: query.limit,
        orderBy: [{ created_at: 'desc' }],
        include: {
          unit: {
            select: { model: true, minimum_price: true },
          },
          seller: {
            select: { name: true },
          },
          resolver: {
            select: { name: true },
          },
        },
      }),
      this.prisma.priceApproval.count({ where }),
    ]);

    const mapped = approvals.map((a) => this.toResponse(a));

    return paginated(mapped, total, query);
  }

  async findOne(id: string, user: AuthUser) {
    const approval = await this.prisma.priceApproval.findUnique({
      where: { id },
      include: {
        unit: {
          select: { model: true, minimum_price: true },
        },
        seller: {
          select: { name: true },
        },
        resolver: {
          select: { name: true },
        },
      },
    });

    if (!approval) {
      throw new NotFoundException('Price approval tidak ditemukan.');
    }

    if (user.role === UserRole.SELLER && approval.seller_id !== user.id) {
      throw new ForbiddenException('Akses ditolak: Price approval bukan milik Anda.');
    }

    return this.toResponse(approval);
  }

  async approve(id: string, dto: ApprovePriceApprovalDto, user: AuthUser) {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Hanya Super Admin yang dapat approve price approval.');
    }

    const approval = await this.prisma.priceApproval.findUnique({
      where: { id },
      include: {
        unit: true,
        seller: { select: { name: true } },
      },
    });

    if (!approval) {
      throw new NotFoundException('Price approval tidak ditemukan.');
    }

    if (approval.status !== PriceApprovalStatus.PENDING) {
      throw new UnprocessableEntityException(
        `Price approval sudah ${approval.status}.`,
      );
    }

    const updated = await this.prisma.priceApproval.update({
      where: { id },
      data: {
        status: PriceApprovalStatus.APPROVED,
        resolution_note: dto.resolution_note ?? null,
        resolved_by: user.id,
        resolved_at: new Date(),
      },
      include: {
        unit: {
          select: { model: true, minimum_price: true },
        },
        seller: {
          select: { name: true },
        },
        resolver: {
          select: { name: true },
        },
      },
    });

    return this.toResponse(updated);
  }

  async reject(id: string, dto: RejectPriceApprovalDto, user: AuthUser) {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Hanya Super Admin yang dapat reject price approval.');
    }

    const approval = await this.prisma.priceApproval.findUnique({
      where: { id },
    });

    if (!approval) {
      throw new NotFoundException('Price approval tidak ditemukan.');
    }

    if (approval.status !== PriceApprovalStatus.PENDING) {
      throw new UnprocessableEntityException(
        `Price approval sudah ${approval.status}.`,
      );
    }

    const updated = await this.prisma.priceApproval.update({
      where: { id },
      data: {
        status: PriceApprovalStatus.REJECTED,
        resolution_note: dto.resolution_note,
        resolved_by: user.id,
        resolved_at: new Date(),
      },
      include: {
        unit: {
          select: { model: true, minimum_price: true },
        },
        seller: {
          select: { name: true },
        },
        resolver: {
          select: { name: true },
        },
      },
    });

    return this.toResponse(updated);
  }

  async cancel(id: string, user: AuthUser) {
    if (user.role !== UserRole.SELLER) {
      throw new ForbiddenException('Hanya Seller yang dapat cancel price approval sendiri.');
    }

    const approval = await this.prisma.priceApproval.findUnique({
      where: { id },
    });

    if (!approval) {
      throw new NotFoundException('Price approval tidak ditemukan.');
    }

    if (approval.seller_id !== user.id) {
      throw new ForbiddenException('Anda hanya bisa cancel price approval milik sendiri.');
    }

    if (approval.status !== PriceApprovalStatus.PENDING) {
      throw new UnprocessableEntityException(
        `Price approval sudah ${approval.status}, tidak bisa dicancel.`,
      );
    }

    await this.prisma.priceApproval.delete({
      where: { id },
    });

    return { message: 'Price approval berhasil dibatalkan.' };
  }

  private toResponse(approval: any) {
    return {
      id: approval.id,
      unit_id: approval.unit_id,
      unit_model: approval.unit.model,
      unit_minimum_price: approval.unit.minimum_price.toString(),
      requested_price: approval.requested_price.toString(),
      seller_id: approval.seller_id,
      seller_name: approval.seller.name,
      note: approval.note,
      status: approval.status,
      resolution_note: approval.resolution_note,
      resolved_by: approval.resolved_by,
      resolved_at: approval.resolved_at,
      created_at: approval.created_at,
    };
  }
}
