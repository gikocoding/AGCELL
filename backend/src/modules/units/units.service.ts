import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
  BadRequestException,
} from "@nestjs/common";
import type { PhoneUnit, Prisma } from '@prisma/client';
import { UnitCategory, UnitStatus, UnitVisibility, UserRole } from '@prisma/client';
import type { AuthUser } from '../../common/types/auth-user';
import { analyzeImeiLuhn } from '../../common/utils/imei';
import type { PaginatedResult } from '../../common/dto/pagination-query.dto';
import { paginated } from '../../common/dto/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';
import type {
  CreateUnitDto,
  UpdateUnitDto,
  BulkUpdateUnitsDto,
} from './dto/unit-mutation.dto';
import type { UnitsQueryDto } from './dto/units-query.dto';
import type {
  AdminUnitResponseDto,
  SellerUnitResponseDto,
} from './dto/unit-response.dto';
import {
  getSellerAccess,
  OFFICIAL_CATEGORIES,
} from "src/common/units/seller-access";

type UnitResponse = AdminUnitResponseDto | SellerUnitResponseDto;

@Injectable()
export class UnitsService {
  constructor(private readonly prisma: PrismaService) {}

  private sanitizeForSeller(unit: PhoneUnit): SellerUnitResponseDto {
    const {
      capital_cost: _capital,
      additional_cost: _additional,
      initial_margin: _margin,
      actual_store_profit: _profit,
      supplier_id: _supplierId,
      supplier_name: _supplierName,
      internal_notes: _notes,
      is_deleted: _deleted,
      ...safe
    } = unit;
    return safe as unknown as SellerUnitResponseDto;
  }

  private toResponse(unit: PhoneUnit, user: AuthUser): UnitResponse {
    if (user.role === UserRole.SELLER) {
      return this.sanitizeForSeller(unit);
    }
    return unit as unknown as AdminUnitResponseDto;
  }

  private buildWhereClause(
    query: UnitsQueryDto,
    user: AuthUser,
    officialOnly: boolean,
  ): Prisma.PhoneUnitWhereInput {
    const where: Prisma.PhoneUnitWhereInput = {};

    if (!query.includeDeleted || user.role === UserRole.SELLER) {
      where.is_deleted = false;
    }

    if (user.role === UserRole.SELLER) {
      where.visibility = UnitVisibility.TAMPIL_KE_SELLER;
      if (officialOnly) {
        where.category = { in: OFFICIAL_CATEGORIES };
      }
    }

    if (query.status) {
      where.status = query.status;
    }
    if (query.category) {
      where.category =
        officialOnly && !OFFICIAL_CATEGORIES.includes(query.category)
          ? { in: [] }
          : query.category;
    }
    if (query.visibility && user.role !== UserRole.SELLER) {
      where.visibility = query.visibility;
    }
    if (query.simStatus) {
      where.sim_status = query.simStatus;
    }
    if (query.series) {
      where.series = { contains: query.series, mode: "insensitive" };
    }
    if (query.model) {
      where.model = { contains: query.model, mode: "insensitive" };
    }
    if (query.supplierId) {
      where.supplier_id = query.supplierId;
    }
    if (query.batchId) {
      where.batch_id = query.batchId;
    }
    if (query.soldBy) {
      where.sold_by = query.soldBy;
    }
    if (query.search) {
      const searchTerm = query.search.trim();
      where.OR = [
        { imei_1: { contains: searchTerm, mode: "insensitive" } },
        { imei_2: { contains: searchTerm, mode: "insensitive" } },
        { model: { contains: searchTerm, mode: "insensitive" } },
        { series: { contains: searchTerm, mode: "insensitive" } },
        { color: { contains: searchTerm, mode: "insensitive" } },
        { region_code: { contains: searchTerm, mode: "insensitive" } },
      ];
    }

    return where;
  }

  private parseSort(
    sortParam?: string,
  ): Prisma.PhoneUnitOrderByWithRelationInput {
    if (!sortParam) {
      return { created_at: "desc" };
    }
    const isDesc = sortParam.startsWith("-");
    const field = isDesc ? sortParam.slice(1) : sortParam;
    const direction = isDesc ? "desc" : "asc";

    const allowedFields = [
      "created_at",
      "updated_at",
      "series",
      "model",
      "status",
      "posting_price",
      "battery_health",
    ];
    if (!allowedFields.includes(field)) {
      return { created_at: "desc" };
    }

    return { [field]: direction };
  }

  async findAll(
    query: UnitsQueryDto,
    user: AuthUser,
  ): Promise<PaginatedResult<UnitResponse>> {
    const officialOnly =
      user.role === UserRole.SELLER &&
      (await getSellerAccess(this.prisma, user)).officialOnly;
    const where = this.buildWhereClause(query, user, officialOnly);
    const orderBy = this.parseSort(query.sort);

    const [items, total] = await Promise.all([
      this.prisma.phoneUnit.findMany({
        where,
        orderBy,
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.phoneUnit.count({ where }),
    ]);

    const mapped = items.map((unit) => this.toResponse(unit, user));
    return paginated(mapped, total, query);
  }

  async findOne(id: string, user: AuthUser): Promise<UnitResponse> {
    const unit = await this.prisma.phoneUnit.findUnique({ where: { id } });
    if (!unit || unit.is_deleted) {
      throw new NotFoundException("Unit tidak ditemukan.");
    }

    if (user.role === UserRole.SELLER) {
      if (unit.visibility !== UnitVisibility.TAMPIL_KE_SELLER) {
        throw new ForbiddenException("Akses ditolak: Unit khusus Admin.");
      }
      const { officialOnly } = await getSellerAccess(this.prisma, user);
      if (officialOnly && !OFFICIAL_CATEGORIES.includes(unit.category)) {
        throw new ForbiddenException(
          "Akses ditolak: Unit ini di luar kategori akses kamu.",
        );
      }
    }

    return this.toResponse(unit, user);
  }

  async create(dto: CreateUnitDto, user: AuthUser): Promise<UnitResponse> {
        if (
          user.role === UserRole.SELLER &&
          !(await getSellerAccess(this.prisma, user)).canSubmitUnit
        ) {
          throw new ForbiddenException(
            "Seller sedang tidak diizinkan mengajukan unit.",
          );
        }

    const imeiAnalysis = analyzeImeiLuhn(dto.imei_1);
    if (!imeiAnalysis.valid) {
      throw new UnprocessableEntityException(
        `IMEI-1 tidak valid (gagal Luhn check). Expected check digit: ${imeiAnalysis.expectedCheck}, got: ${imeiAnalysis.actualCheck}`,
      );
    }

    const existing = await this.prisma.phoneUnit.findFirst({
      where: {
        OR: [{ imei_1: dto.imei_1 }, dto.imei_2 ? { imei_2: dto.imei_2 } : {}],
      },
    });
    if (existing) {
      throw new ConflictException(
        `IMEI sudah terdaftar pada unit ${existing.id}.`,
      );
    }

    if (dto.imei_2) {
      const imei2Analysis = analyzeImeiLuhn(dto.imei_2);
      if (!imei2Analysis.valid) {
        throw new UnprocessableEntityException(
          `IMEI-2 tidak valid (gagal Luhn check).`,
        );
      }
    }

    if (user.role === UserRole.ADMIN) {
      throw new ForbiddenException("Admin bersifat Read-Only.");
    }

    const isSeller = user.role === UserRole.SELLER;
    const status = isSeller ? UnitStatus.PENDING : UnitStatus.AVAILABLE;

    const supplierName = dto.supplier_id
      ? ((
          await this.prisma.supplier.findUnique({
            where: { id: dto.supplier_id },
          })
        )?.name ?? null)
      : null;

    const unit = await this.prisma.phoneUnit.create({
      data: {
        series: dto.series,
        model: dto.model,
        color: dto.color,
        storage: dto.storage,
        category: dto.category,
        region_code: dto.region_code ?? null,
        imei_1: dto.imei_1,
        imei_2: dto.imei_2 ?? null,
        serial_number: dto.serial_number ?? null,
        condition: dto.condition ?? null,
        battery_health: dto.battery_health ?? null,
        cycle_count: dto.cycle_count ?? null,
        completeness: dto.completeness ?? null,
        warranty_status: dto.warranty_status ?? null,
        warranty_expiry: dto.warranty_expiry
          ? new Date(dto.warranty_expiry)
          : null,
        imei_reg_status: dto.imei_reg_status ?? null,
        sim_status: dto.sim_status ?? null,
        locked_carrier: dto.locked_carrier ?? null,
        carrier_setting_status: dto.carrier_setting_status ?? null,
        carrier_notes: dto.carrier_notes ?? null,
        uses_rsim: dto.uses_rsim ?? null,
        current_connectivity: dto.current_connectivity ?? [],
        activation_status: dto.activation_status ?? null,
        post_activation_connectivity: dto.post_activation_connectivity ?? null,
        post_activation_badge: dto.post_activation_badge ?? null,
        capital_cost: BigInt(dto.capital_cost),
        additional_cost: BigInt(dto.additional_cost ?? 0),
        official_setor: BigInt(dto.official_setor),
        initial_margin: BigInt(dto.official_setor - dto.capital_cost),
        posting_price: BigInt(dto.posting_price),
        minimum_price: BigInt(dto.minimum_price),
        market_price_min: dto.market_price_min
          ? BigInt(dto.market_price_min)
          : null,
        market_price_max: dto.market_price_max
          ? BigInt(dto.market_price_max)
          : null,
        actual_selling_price: null,
        actual_store_profit: 0n,
        status,
        visibility: dto.visibility ?? UnitVisibility.TAMPIL_KE_SELLER,
        location: dto.location ?? null,
        internal_notes: dto.internal_notes ?? null,
        warranty_days: dto.warranty_days ?? 30,
        warranty_start_at: null,
        warranty_end_at: null,
        is_deleted: false,
        sold_by: null,
        sold_by_name: null,
        customer_id: null,
        supplier_id: dto.supplier_id ?? null,
        supplier_name: supplierName,
        batch_id: dto.batch_id ?? null,
      },
    });

    return this.toResponse(unit, user);
  }

  async update(
    id: string,
    dto: UpdateUnitDto,
    user: AuthUser,
  ): Promise<UnitResponse> {
    const existing = await this.prisma.phoneUnit.findUnique({ where: { id } });
    if (!existing || existing.is_deleted) {
      throw new NotFoundException("Unit tidak ditemukan.");
    }

    if (user.role === UserRole.ADMIN) {
      throw new ForbiddenException("Admin bersifat Read-Only.");
    }

    if (user.role === UserRole.SELLER) {
      throw new ForbiddenException("Seller tidak boleh mengubah unit.");
    }

    const updateData: Prisma.PhoneUnitUpdateInput = {};
    if (dto.series !== undefined) updateData.series = dto.series;
    if (dto.model !== undefined) updateData.model = dto.model;
    if (dto.color !== undefined) updateData.color = dto.color;
    if (dto.storage !== undefined) updateData.storage = dto.storage;
    if (dto.category !== undefined) updateData.category = dto.category;
    if (dto.region_code !== undefined) updateData.region_code = dto.region_code;
    if (dto.imei_1 !== undefined && dto.imei_1 !== existing.imei_1) {
      const duplicate = await this.prisma.phoneUnit.findFirst({
        where: {
          id: { not: id },
          OR: [{ imei_1: dto.imei_1 }, { imei_2: dto.imei_1 }],
        },
      });
      if (duplicate) {
        throw new ConflictException("IMEI sudah terdaftar di unit lain.");
      }
      updateData.imei_1 = dto.imei_1;
    }
    if (dto.condition !== undefined) updateData.condition = dto.condition;
    if (dto.battery_health !== undefined)
      updateData.battery_health = dto.battery_health;
    if (dto.cycle_count !== undefined) updateData.cycle_count = dto.cycle_count;
    if (dto.completeness !== undefined)
      updateData.completeness = dto.completeness;
    if (dto.warranty_status !== undefined)
      updateData.warranty_status = dto.warranty_status;
    if (dto.warranty_expiry !== undefined)
      updateData.warranty_expiry = dto.warranty_expiry
        ? new Date(dto.warranty_expiry)
        : null;
    if (dto.imei_reg_status !== undefined)
      updateData.imei_reg_status = dto.imei_reg_status;
    if (dto.sim_status !== undefined) updateData.sim_status = dto.sim_status;
    if (dto.locked_carrier !== undefined)
      updateData.locked_carrier = dto.locked_carrier;
    if (dto.carrier_setting_status !== undefined)
      updateData.carrier_setting_status = dto.carrier_setting_status;
    if (dto.carrier_notes !== undefined)
      updateData.carrier_notes = dto.carrier_notes;
    if (dto.uses_rsim !== undefined) updateData.uses_rsim = dto.uses_rsim;
    if (dto.current_connectivity !== undefined)
      updateData.current_connectivity = dto.current_connectivity;
    if (dto.activation_status !== undefined)
      updateData.activation_status = dto.activation_status;
    if (dto.post_activation_connectivity !== undefined)
      updateData.post_activation_connectivity =
        dto.post_activation_connectivity;
    if (dto.post_activation_badge !== undefined)
      updateData.post_activation_badge = dto.post_activation_badge;
    if (dto.capital_cost !== undefined)
      updateData.capital_cost = BigInt(dto.capital_cost);
    if (dto.additional_cost !== undefined)
      updateData.additional_cost = BigInt(dto.additional_cost);
    if (dto.official_setor !== undefined)
      updateData.official_setor = BigInt(dto.official_setor);
    if (dto.posting_price !== undefined)
      updateData.posting_price = BigInt(dto.posting_price);
    if (dto.minimum_price !== undefined)
      updateData.minimum_price = BigInt(dto.minimum_price);
    if (dto.market_price_min !== undefined)
      updateData.market_price_min = dto.market_price_min
        ? BigInt(dto.market_price_min)
        : null;
    if (dto.market_price_max !== undefined)
      updateData.market_price_max = dto.market_price_max
        ? BigInt(dto.market_price_max)
        : null;
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.visibility !== undefined) updateData.visibility = dto.visibility;
    if (dto.location !== undefined) updateData.location = dto.location;
    if (dto.internal_notes !== undefined)
      updateData.internal_notes = dto.internal_notes;
    if (dto.warranty_days !== undefined)
      updateData.warranty_days = dto.warranty_days;
    if (dto.supplier_id !== undefined) {
      updateData.supplier = dto.supplier_id
        ? { connect: { id: dto.supplier_id } }
        : { disconnect: true };
    }
    if (dto.batch_id !== undefined) {
      updateData.purchase = dto.batch_id
        ? { connect: { id: dto.batch_id } }
        : { disconnect: true };
    }

    if (dto.capital_cost !== undefined || dto.official_setor !== undefined) {
      const newCapital = dto.capital_cost ?? Number(existing.capital_cost);
      const newSetor = dto.official_setor ?? Number(existing.official_setor);
      updateData.initial_margin = BigInt(newSetor - newCapital);
    }

    const updated = await this.prisma.phoneUnit.update({
      where: { id },
      data: updateData,
    });

    return this.toResponse(updated, user);
  }

  async softDelete(id: string, user: AuthUser): Promise<{ deleted: true }> {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException(
        "Hanya Super Admin yang dapat menghapus unit.",
      );
    }

    const existing = await this.prisma.phoneUnit.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException("Unit tidak ditemukan.");
    }

    await this.prisma.phoneUnit.update({
      where: { id },
      data: { is_deleted: true },
    });

    return { deleted: true };
  }

  async restore(id: string, user: AuthUser): Promise<UnitResponse> {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException(
        "Hanya Super Admin yang dapat restore unit.",
      );
    }

    const existing = await this.prisma.phoneUnit.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException("Unit tidak ditemukan.");
    }

    const restored = await this.prisma.phoneUnit.update({
      where: { id },
      data: { is_deleted: false },
    });

    return this.toResponse(restored, user);
  }

  async bulkUpdate(
    dto: BulkUpdateUnitsDto,
    user: AuthUser,
  ): Promise<{ updated: number }> {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException("Hanya Super Admin yang dapat bulk update.");
    }

    const updateData: Prisma.PhoneUnitUpdateInput = {};
    if (dto.data.status !== undefined) updateData.status = dto.data.status;
    if (dto.data.visibility !== undefined)
      updateData.visibility = dto.data.visibility;
    if (dto.data.location !== undefined)
      updateData.location = dto.data.location;

    const result = await this.prisma.phoneUnit.updateMany({
      where: { id: { in: dto.ids }, is_deleted: false },
      data: updateData,
    });

    return { updated: result.count };
  }
}
