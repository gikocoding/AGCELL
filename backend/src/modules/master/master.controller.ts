import { Audit } from '../audit/audit.decorator';
import { userLabel, nameLabel } from '../audit/audit.labels';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthUser } from '../../common/types/auth-user';
import { UpdateAppSettingDto } from './dto/app-setting.dto';
import {
  CreateCatalogModelDto,
  UpdateCatalogModelDto,
} from './dto/catalog-model.dto';
import { CreateCustomerDto, UpdateCustomerDto } from './dto/customer.dto';
import { CreateSupplierDto, UpdateSupplierDto } from './dto/supplier.dto';
import {
  CreateUserDto,
  ToggleSellerGroupDto,
  UpdateUserDto,
} from './dto/user.dto';
import { MasterService } from './master.service';

@ApiTags("master")
@ApiBearerAuth("access-token")
@Controller("master")
export class MasterController {
  constructor(private readonly masterService: MasterService) {}

  @Get("users")
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: "List all users (excluding password_hash)" })
  findAllUsers() {
    return this.masterService.findAllUsers();
  }

  @Get("users/:id")
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Get user by ID" })
  @ApiResponse({ status: 404, description: "User not found" })
  findOneUser(@Param("id") id: string) {
    return this.masterService.findOneUser(id);
  }

  @Audit("CREATE_SELLER", userLabel)
  @Post("users")
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: "Create new user (Super Admin only)",
    description: "Password akan di-hash dengan argon2.",
  })
  @ApiResponse({ status: 201, description: "User created" })
  @ApiResponse({ status: 409, description: "Username already exists" })
  @ApiResponse({
    status: 422,
    description: "Seller role requires seller_group",
  })
  createUser(@Body() dto: CreateUserDto, @CurrentUser() user: AuthUser) {
    return this.masterService.createUser(dto, user);
  }

  @Audit("UPDATE_SELLER", userLabel)
  @Patch("users/:id")
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: "Update user (Super Admin only)",
    description: "Jika password diberikan, akan di-hash ulang.",
  })
  @ApiResponse({ status: 200, description: "User updated" })
  @ApiResponse({ status: 404, description: "User not found" })
  updateUser(
    @Param("id") id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.masterService.updateUser(id, dto, user);
  }

  @Audit("DELETE_SELLER", userLabel, "user")
  @Delete("users/:id")
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: "Delete user (Super Admin only, cannot delete self)",
  })
  @ApiResponse({ status: 200, description: "User deleted" })
  @ApiResponse({ status: 403, description: "Cannot delete self" })
  @ApiResponse({ status: 404, description: "User not found" })
  deleteUser(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    return this.masterService.deleteUser(id, user);
  }

  @Audit("CHANGE_SELLER_GROUP", userLabel, "user")
  @Patch("users/:id/seller-group")
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: "Toggle seller group (Super Admin only)",
    description:
      "Mengubah seller_group user. Perubahan langsung berdampak ke akses katalog " +
      "(Regular hanya iBox/Bea Cukai, Core Team 4 kategori).",
  })
  @ApiResponse({ status: 200, description: "Seller group updated" })
  @ApiResponse({ status: 404, description: "User not found" })
  @ApiResponse({ status: 422, description: "User is not a SELLER" })
  toggleSellerGroup(
    @Param("id") id: string,
    @Body() dto: ToggleSellerGroupDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.masterService.toggleSellerGroup(id, dto, user);
  }

  @Get("suppliers")
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: "List all suppliers" })
  findAllSuppliers() {
    return this.masterService.findAllSuppliers();
  }

  @Get("suppliers/:id")
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Get supplier by ID" })
  @ApiResponse({ status: 404, description: "Supplier not found" })
  findOneSupplier(@Param("id") id: string) {
    return this.masterService.findOneSupplier(id);
  }

  @Audit("CREATE_SUPPLIER", nameLabel)
  @Post("suppliers")
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Create supplier (Super Admin only)" })
  @ApiResponse({ status: 201, description: "Supplier created" })
  createSupplier(
    @Body() dto: CreateSupplierDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.masterService.createSupplier(dto, user);
  }

  @Audit("UPDATE_SUPPLIER", nameLabel)
  @Patch("suppliers/:id")
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Update supplier (Super Admin only)" })
  @ApiResponse({ status: 200, description: "Supplier updated" })
  @ApiResponse({ status: 404, description: "Supplier not found" })
  updateSupplier(
    @Param("id") id: string,
    @Body() dto: UpdateSupplierDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.masterService.updateSupplier(id, dto, user);
  }

  @Audit("DELETE_SUPPLIER", nameLabel, "supplier")
  @Delete("suppliers/:id")
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Delete supplier (Super Admin only)" })
  @ApiResponse({ status: 200, description: "Supplier deleted" })
  @ApiResponse({ status: 404, description: "Supplier not found" })
  deleteSupplier(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    return this.masterService.deleteSupplier(id, user);
  }

  @Get("customers")
  @ApiOperation({ summary: "List all customers" })
  findAllCustomers() {
    return this.masterService.findAllCustomers();
  }

  @Get("customers/:id")
  @ApiOperation({ summary: "Get customer by ID" })
  @ApiResponse({ status: 404, description: "Customer not found" })
  findOneCustomer(@Param("id") id: string) {
    return this.masterService.findOneCustomer(id);
  }

  @Audit("CREATE_CUSTOMER", nameLabel)
  @Post("customers")
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Create customer (Super Admin only)" })
  @ApiResponse({ status: 201, description: "Customer created" })
  createCustomer(
    @Body() dto: CreateCustomerDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.masterService.createCustomer(dto, user);
  }

  @Audit("UPDATE_CUSTOMER", nameLabel)
  @Patch("customers/:id")
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Update customer (Super Admin only)" })
  @ApiResponse({ status: 200, description: "Customer updated" })
  @ApiResponse({ status: 404, description: "Customer not found" })
  updateCustomer(
    @Param("id") id: string,
    @Body() dto: UpdateCustomerDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.masterService.updateCustomer(id, dto, user);
  }

  @Audit("DELETE_CUSTOMER", nameLabel, "customer")
  @Delete("customers/:id")
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Delete customer (Super Admin only)" })
  @ApiResponse({ status: 200, description: "Customer deleted" })
  @ApiResponse({ status: 404, description: "Customer not found" })
  deleteCustomer(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    return this.masterService.deleteCustomer(id, user);
  }

  @Get("catalog-models")
  @ApiOperation({
    summary: "List all catalog models (sorted by sort_order, series)",
  })
  findAllCatalogModels() {
    return this.masterService.findAllCatalogModels();
  }

  @Get("catalog-models/:id")
  @ApiOperation({ summary: "Get catalog model by ID" })
  @ApiResponse({ status: 404, description: "Catalog model not found" })
  findOneCatalogModel(@Param("id") id: string) {
    return this.masterService.findOneCatalogModel(id);
  }

  @Post("catalog-models")
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Create catalog model (Super Admin only)" })
  @ApiResponse({ status: 201, description: "Catalog model created" })
  @ApiResponse({ status: 409, description: "Duplicate series+model" })
  createCatalogModel(
    @Body() dto: CreateCatalogModelDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.masterService.createCatalogModel(dto, user);
  }

  @Patch("catalog-models/:id")
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Update catalog model (Super Admin only)" })
  @ApiResponse({ status: 200, description: "Catalog model updated" })
  @ApiResponse({ status: 404, description: "Catalog model not found" })
  updateCatalogModel(
    @Param("id") id: string,
    @Body() dto: UpdateCatalogModelDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.masterService.updateCatalogModel(id, dto, user);
  }

  @Delete("catalog-models/:id")
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Delete catalog model (Super Admin only)" })
  @ApiResponse({ status: 200, description: "Catalog model deleted" })
  @ApiResponse({ status: 404, description: "Catalog model not found" })
  deleteCatalogModel(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    return this.masterService.deleteCatalogModel(id, user);
  }

  @Get("settings")
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: "Get AppSetting (singleton global)",
    description:
      "Returns nested profitSplit & permissions (mapped from flat schema columns).",
  })
  getAppSetting() {
    return this.masterService.getAppSetting();
  }

  @Audit(
    (_, req) =>
      req.body.profitSplit ? "PROFIT_SPLIT_UPDATE" : "SETTINGS_UPDATE",
    (_, req) => JSON.stringify(req.body),
  )
  @Patch("settings")
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: "Update AppSetting (Super Admin only)",
    description:
      "profitSplit total harus 100%. Perubahan permissions.regularOfficialOnly " +
      "berdampak langsung ke filter katalog Regular Seller.",
  })
  @ApiResponse({ status: 200, description: "AppSetting updated" })
  @ApiResponse({ status: 422, description: "Profit split total != 100%" })
  updateAppSetting(
    @Body() dto: UpdateAppSettingDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.masterService.updateAppSetting(dto, user);
  }

  @Get("permissions")
  getPermissions() {
    return this.masterService.getPermissions();
  }
}
