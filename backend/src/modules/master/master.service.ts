import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { AppSetting, Prisma } from '@prisma/client';
import { UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import type { AuthUser } from '../../common/types/auth-user';
import { PrismaService } from '../../database/prisma.service';
import type {
  AppSettingResponseDto,
  PermissionsDto,
  ProfitSplitDto,
  UpdateAppSettingDto,
} from './dto/app-setting.dto';
import type {
  CreateCatalogModelDto,
  UpdateCatalogModelDto,
} from './dto/catalog-model.dto';
import type {
  CreateCustomerDto,
  UpdateCustomerDto,
} from './dto/customer.dto';
import type { CreateSupplierDto, UpdateSupplierDto } from './dto/supplier.dto';
import type {
  CreateUserDto,
  ToggleSellerGroupDto,
  UpdateUserDto,
} from './dto/user.dto';

@Injectable()
export class MasterService {
  constructor(private readonly prisma: PrismaService) {}

  private assertSuperAdmin(user: AuthUser): void {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException(
        "Hanya Super Admin yang dapat mengakses endpoint ini.",
      );
    }
  }

  private mapAppSettingToDto(setting: AppSetting): AppSettingResponseDto {
    const profitSplit: ProfitSplitDto = {
      founder: Number(setting.profit_founder_pct),
      investor: Number(setting.profit_investor_pct),
      coreTeam: Number(setting.profit_core_team_pct),
      companyCash: Number(setting.profit_company_cash_pct),
    };

    const permissions: PermissionsDto = {
      regularOfficialOnly: setting.regular_official_only,
      coreAllCategories: setting.core_all_categories,
      adminCanExport: setting.admin_can_export,
      adminCanViewQc: setting.admin_can_view_qc,
      sellerCanSubmitUnit: setting.seller_can_submit_unit,
      sellerCanRequestPrice: setting.seller_can_request_price,
      sellerCanDownloadMedia: setting.seller_can_download_media,
    };

    return {
      id: setting.id,
      store_name: setting.store_name,
      tagline: setting.tagline,
      store_address: setting.store_address,
      store_phone: setting.store_phone,
      unit_warranty_days: setting.unit_warranty_days,
      monthly_installment: setting.monthly_installment,
      core_team_split_enabled: setting.core_team_split_enabled,
      profitSplit,
      permissions,
      reserve_safe_threshold: setting.reserve_safe_threshold,
      seed_version: setting.seed_version,
      created_at: setting.created_at.toISOString(),
      updated_at: setting.updated_at.toISOString(),
    };
  }

  async findAllUsers() {
    const users = await this.prisma.user.findMany({
      orderBy: { created_at: "desc" },
    });
    return users.map(({ password_hash: _pw, ...safe }) => safe);
  }

  async findOneUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException("User tidak ditemukan.");
    }
    const { password_hash: _pw, ...safe } = user;
    return safe;
  }

  async createUser(dto: CreateUserDto, actor: AuthUser) {
    this.assertSuperAdmin(actor);

    if (dto.role === UserRole.SELLER && !dto.seller_group) {
      throw new UnprocessableEntityException(
        "Seller role membutuhkan seller_group (REGULAR_SELLER atau CORE_TEAM).",
      );
    }

    const existing = await this.prisma.user.findUnique({
      where: { username: dto.username.toLowerCase().trim() },
    });
    if (existing) {
      throw new ConflictException("Username sudah terdaftar.");
    }

    const passwordHash = await argon2.hash(dto.password);

    const user = await this.prisma.user.create({
      data: {
        username: dto.username.toLowerCase().trim(),
        name: dto.name,
        role: dto.role,
        seller_group: dto.seller_group ?? null,
        password_hash: passwordHash,
        target_margin: BigInt(dto.target_margin ?? 0),
        active: dto.active ?? true,
      },
    });

    const { password_hash: _pw, ...safe } = user;
    return safe;
  }

  async updateUser(id: string, dto: UpdateUserDto, actor: AuthUser) {
    this.assertSuperAdmin(actor);

    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException("User tidak ditemukan.");
    }

    const updateData: Prisma.UserUpdateInput = {};
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.role !== undefined) updateData.role = dto.role;
    if (dto.seller_group !== undefined)
      updateData.seller_group = dto.seller_group;
    if (dto.target_margin !== undefined)
      updateData.target_margin = BigInt(dto.target_margin);
    if (dto.active !== undefined) updateData.active = dto.active;

    if (dto.password) {
      updateData.password_hash = await argon2.hash(dto.password);
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: updateData,
    });

    const { password_hash: _pw, ...safe } = updated;
    return safe;
  }

  async deleteUser(id: string, actor: AuthUser) {
    this.assertSuperAdmin(actor);

    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException("User tidak ditemukan.");
    }

    if (existing.id === actor.id) {
      throw new ForbiddenException("Tidak dapat menghapus diri sendiri.");
    }

    await this.prisma.user.delete({ where: { id } });
    return { deleted: true };
  }

  async toggleSellerGroup(
    id: string,
    dto: ToggleSellerGroupDto,
    actor: AuthUser,
  ) {
    this.assertSuperAdmin(actor);

    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException("User tidak ditemukan.");
    }
    if (user.role !== UserRole.SELLER) {
      throw new UnprocessableEntityException(
        "Hanya user dengan role SELLER yang memiliki seller_group.",
      );
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: { seller_group: dto.seller_group },
    });

    const { password_hash: _pw, ...safe } = updated;
    return safe;
  }

  async findAllSuppliers() {
    return this.prisma.supplier.findMany({ orderBy: { name: "asc" } });
  }

  async findOneSupplier(id: string) {
    const supplier = await this.prisma.supplier.findUnique({ where: { id } });
    if (!supplier) {
      throw new NotFoundException("Supplier tidak ditemukan.");
    }
    return supplier;
  }

  async createSupplier(dto: CreateSupplierDto, actor: AuthUser) {
    this.assertSuperAdmin(actor);

    return this.prisma.supplier.create({
      data: {
        name: dto.name,
        phone: dto.phone ?? null,
        address: dto.address ?? null,
        status: dto.status ?? "ACTIVE",
        note: dto.note ?? null,
      },
    });
  }

  async updateSupplier(id: string, dto: UpdateSupplierDto, actor: AuthUser) {
    this.assertSuperAdmin(actor);

    const existing = await this.prisma.supplier.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException("Supplier tidak ditemukan.");
    }

    return this.prisma.supplier.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        phone: dto.phone ?? existing.phone,
        address: dto.address ?? existing.address,
        status: dto.status ?? existing.status,
        note: dto.note ?? existing.note,
      },
    });
  }

  async deleteSupplier(id: string, actor: AuthUser) {
    this.assertSuperAdmin(actor);

    const existing = await this.prisma.supplier.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException("Supplier tidak ditemukan.");
    }

    await this.prisma.supplier.delete({ where: { id } });
    return { deleted: true };
  }

  async findAllCustomers() {
    return this.prisma.customer.findMany({ orderBy: { name: "asc" } });
  }

  async findOneCustomer(id: string) {
    const customer = await this.prisma.customer.findUnique({ where: { id } });
    if (!customer) {
      throw new NotFoundException("Customer tidak ditemukan.");
    }
    return customer;
  }

  async createCustomer(dto: CreateCustomerDto, actor: AuthUser) {
    this.assertSuperAdmin(actor);

    return this.prisma.customer.create({
      data: {
        name: dto.name,
        phone: dto.phone ?? null,
        address: dto.address ?? null,
      },
    });
  }

  async updateCustomer(id: string, dto: UpdateCustomerDto, actor: AuthUser) {
    this.assertSuperAdmin(actor);

    const existing = await this.prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException("Customer tidak ditemukan.");
    }

    return this.prisma.customer.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        phone: dto.phone ?? existing.phone,
        address: dto.address ?? existing.address,
      },
    });
  }

  async deleteCustomer(id: string, actor: AuthUser) {
    this.assertSuperAdmin(actor);

    const existing = await this.prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException("Customer tidak ditemukan.");
    }

    await this.prisma.customer.delete({ where: { id } });
    return { deleted: true };
  }

  async findAllCatalogModels() {
    return this.prisma.catalogModel.findMany({
      orderBy: [{ sort_order: "asc" }, { series: "asc" }],
    });
  }

  async findOneCatalogModel(id: string) {
    const model = await this.prisma.catalogModel.findUnique({ where: { id } });
    if (!model) {
      throw new NotFoundException("Catalog model tidak ditemukan.");
    }
    return model;
  }

  async createCatalogModel(dto: CreateCatalogModelDto, actor: AuthUser) {
    this.assertSuperAdmin(actor);

    const existing = await this.prisma.catalogModel.findFirst({
      where: { series: dto.series, model: dto.model },
    });
    if (existing) {
      throw new ConflictException(
        `Catalog model ${dto.series} ${dto.model} sudah ada.`,
      );
    }

    return this.prisma.catalogModel.create({
      data: {
        series: dto.series,
        model: dto.model,
        colors: dto.colors ?? [],
        storages: dto.storages ?? [],
        sort_order: dto.sort_order ?? 0,
      },
    });
  }

  async updateCatalogModel(
    id: string,
    dto: UpdateCatalogModelDto,
    actor: AuthUser,
  ) {
    this.assertSuperAdmin(actor);

    const existing = await this.prisma.catalogModel.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException("Catalog model tidak ditemukan.");
    }

    return this.prisma.catalogModel.update({
      where: { id },
      data: {
        series: dto.series ?? existing.series,
        model: dto.model ?? existing.model,
        colors: dto.colors ?? existing.colors,
        storages: dto.storages ?? existing.storages,
        sort_order: dto.sort_order ?? existing.sort_order,
      },
    });
  }

  async deleteCatalogModel(id: string, actor: AuthUser) {
    this.assertSuperAdmin(actor);

    const existing = await this.prisma.catalogModel.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException("Catalog model tidak ditemukan.");
    }

    await this.prisma.catalogModel.delete({ where: { id } });
    return { deleted: true };
  }

  async getAppSetting(): Promise<AppSettingResponseDto> {
    const setting = await this.prisma.appSetting.findUnique({
      where: { id: "global" },
    });
    if (!setting) {
      throw new NotFoundException("AppSetting tidak ditemukan.");
    }
    return this.mapAppSettingToDto(setting);
  }

  async getPermissions() {
    const s = await this.prisma.appSetting.findUnique({
      where: { id: "global" },
    });
    return {
      regularOfficialOnly: s?.regular_official_only ?? true,
      coreAllCategories: s?.core_all_categories ?? true,
      sellerCanSubmitUnit: s?.seller_can_submit_unit ?? true,
    };
  }

  async updateAppSetting(
    dto: UpdateAppSettingDto,
    actor: AuthUser,
  ): Promise<AppSettingResponseDto> {
    this.assertSuperAdmin(actor);

    const updateData: Prisma.AppSettingUpdateInput = {};
    if (dto.store_name !== undefined) updateData.store_name = dto.store_name;
    if (dto.tagline !== undefined) updateData.tagline = dto.tagline;
    if (dto.store_address !== undefined)
      updateData.store_address = dto.store_address;
    if (dto.store_phone !== undefined) updateData.store_phone = dto.store_phone;
    if (dto.unit_warranty_days !== undefined)
      updateData.unit_warranty_days = dto.unit_warranty_days;
    if (dto.monthly_installment !== undefined)
      updateData.monthly_installment = BigInt(dto.monthly_installment);
    if (dto.core_team_split_enabled !== undefined)
      updateData.core_team_split_enabled = dto.core_team_split_enabled;
    if (dto.reserve_safe_threshold !== undefined)
      updateData.reserve_safe_threshold = BigInt(dto.reserve_safe_threshold);

    if (dto.profitSplit) {
      const sum =
        dto.profitSplit.founder +
        dto.profitSplit.investor +
        dto.profitSplit.coreTeam +
        dto.profitSplit.companyCash;
      if (Math.abs(sum - 100) > 0.01) {
        throw new UnprocessableEntityException(
          `Total profit split harus 100%, saat ini: ${sum}%`,
        );
      }
      updateData.profit_founder_pct = dto.profitSplit.founder;
      updateData.profit_investor_pct = dto.profitSplit.investor;
      updateData.profit_core_team_pct = dto.profitSplit.coreTeam;
      updateData.profit_company_cash_pct = dto.profitSplit.companyCash;
    }

    if (dto.permissions) {
      updateData.regular_official_only = dto.permissions.regularOfficialOnly;
      updateData.core_all_categories = dto.permissions.coreAllCategories;
      if (dto.permissions.adminCanExport !== undefined)
        updateData.admin_can_export = dto.permissions.adminCanExport;
      if (dto.permissions.adminCanViewQc !== undefined)
        updateData.admin_can_view_qc = dto.permissions.adminCanViewQc;
      if (dto.permissions.sellerCanSubmitUnit !== undefined)
        updateData.seller_can_submit_unit = dto.permissions.sellerCanSubmitUnit;
      if (dto.permissions.sellerCanRequestPrice !== undefined)
        updateData.seller_can_request_price =
          dto.permissions.sellerCanRequestPrice;
      if (dto.permissions.sellerCanDownloadMedia !== undefined)
        updateData.seller_can_download_media =
          dto.permissions.sellerCanDownloadMedia;
    }

    const updated = await this.prisma.appSetting.update({
      where: { id: "global" },
      data: updateData,
    });

    return this.mapAppSettingToDto(updated);
  }
}
