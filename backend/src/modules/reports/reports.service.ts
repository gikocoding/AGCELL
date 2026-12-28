import { Injectable, ForbiddenException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import type { AuthUser } from '../../common/types/auth-user';
import { PrismaService } from '../../database/prisma.service';
import {
  DashboardQueryDto,
  ReportQueryDto,
  ReportType,
  type DashboardMetrics,
  type InventoryReportItem,
  type SalesReportItem,
  type SellerPerformanceItem,
  type ProfitSplitItem,
  type CashFlowItem,
  type PurchaseReportItem,
} from './dto/report.dto';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(query: DashboardQueryDto, user: AuthUser): Promise<DashboardMetrics> {
    if (user.role === UserRole.SELLER) {
      throw new ForbiddenException('Seller tidak memiliki akses ke dashboard.');
    }

    const dateFilter: any = {};
    if (query.start_date) {
      dateFilter.gte = new Date(query.start_date);
    }
    if (query.end_date) {
      dateFilter.lte = new Date(query.end_date);
    }

    const [
      totalUnits,
      availableUnits,
      soldUnits,
      pendingUnits,
      totalCapital,
      totalExpectedRevenue,
      totalSales,
      totalRevenue,
      totalProfit,
      pendingVerification,
      cashAccounts,
      topSellers,
    ] = await Promise.all([
      this.prisma.phoneUnit.count({ where: { is_deleted: false } }),
      this.prisma.phoneUnit.count({ where: { status: 'AVAILABLE', is_deleted: false } }),
      this.prisma.phoneUnit.count({ where: { status: 'SOLD', is_deleted: false } }),
      this.prisma.phoneUnit.count({ where: { status: 'PENDING', is_deleted: false } }),
      
      this.prisma.phoneUnit.aggregate({
        where: { is_deleted: false },
        _sum: { capital_cost: true },
      }),
      
      this.prisma.phoneUnit.aggregate({
        where: { is_deleted: false },
        _sum: { minimum_price: true },
      }),

      this.prisma.sale.count({
        where: Object.keys(dateFilter).length > 0 ? { created_at: dateFilter } : undefined,
      }),

      this.prisma.sale.aggregate({
        where: Object.keys(dateFilter).length > 0 ? { created_at: dateFilter } : undefined,
        _sum: { actual_selling_price: true },
      }),

      this.prisma.sale.aggregate({
        where: Object.keys(dateFilter).length > 0 ? { created_at: dateFilter } : undefined,
        _sum: { toko_margin: true },
      }),

      this.prisma.sale.count({
        where: { status: 'PENDING' },
      }),

      this.prisma.cashAccount.findMany({
        select: { id: true, name: true, type: true, balance: true },
      }),

      this.prisma.sale.groupBy({
        by: ['seller_id', 'seller_name'],
        where: Object.keys(dateFilter).length > 0 ? { created_at: dateFilter } : undefined,
        _count: { id: true },
        _sum: { actual_selling_price: true },
        orderBy: { _count: { id: 'desc' } },
        take: 5,
      }),
    ]);

    const totalBalance = cashAccounts.reduce(
      (sum, acc) => sum + BigInt(acc.balance),
      BigInt(0),
    );

    return {
      inventory: {
        total_units: totalUnits,
        available: availableUnits,
        sold: soldUnits,
        pending: pendingUnits,
        total_capital: (totalCapital._sum.capital_cost || BigInt(0)).toString(),
        total_expected_revenue: (totalExpectedRevenue._sum.minimum_price || BigInt(0)).toString(),
      },
      sales: {
        total_sales: totalSales,
        total_revenue: (totalRevenue._sum.actual_selling_price || BigInt(0)).toString(),
        total_profit: (totalProfit._sum.toko_margin || BigInt(0)).toString(),
        pending_verification: pendingVerification,
      },
      cash: {
        total_balance: totalBalance.toString(),
        accounts: cashAccounts.map((acc) => ({
          id: acc.id,
          name: acc.name,
          type: acc.type,
          balance: acc.balance.toString(),
        })),
      },
      top_sellers: topSellers.map((s) => ({
        seller_id: s.seller_id,
        seller_name: s.seller_name,
        total_sales: s._count.id,
        total_revenue: (s._sum.actual_selling_price || BigInt(0)).toString(),
      })),
    };
  }

  async getReport(query: ReportQueryDto, user: AuthUser) {
    if (user.role === UserRole.SELLER) {
      throw new ForbiddenException('Seller tidak memiliki akses ke reports.');
    }

    switch (query.type) {
      case ReportType.INVENTORY_SUMMARY:
        return this.getInventoryReport(query, user);
      case ReportType.SALES_SUMMARY:
        return this.getSalesReport(query, user);
      case ReportType.SELLER_PERFORMANCE:
        return this.getSellerPerformanceReport(query, user);
      case ReportType.PROFIT_SPLIT:
        return this.getProfitSplitReport(query, user);
      case ReportType.CASH_FLOW:
        return this.getCashFlowReport(query, user);
      case ReportType.PURCHASE_SUMMARY:
        return this.getPurchaseReport(query, user);
      default:
        throw new Error('Unknown report type');
    }
  }

  private async getInventoryReport(query: ReportQueryDto, user: AuthUser): Promise<InventoryReportItem[]> {
    const where: any = { is_deleted: false };

    if (query.category) {
      where.category = query.category;
    }

    const units = await this.prisma.phoneUnit.findMany({
      where,
      select: {
        id: true,
        series: true,
        model: true,
        color: true,
        storage: true,
        imei_1: true,
        status: true,
        category: true,
        capital_cost: true,
        minimum_price: true,
        supplier_name: true,
        created_at: true,
      },
      orderBy: { created_at: 'desc' },
    });

    return units.map((u) => ({
      unit_id: u.id,
      series: u.series,
      model: u.model,
      color: u.color,
      storage: u.storage,
      imei_1: u.imei_1,
      status: u.status,
      category: u.category,
      capital_cost: u.capital_cost.toString(),
      minimum_price: u.minimum_price.toString(),
      supplier_name: u.supplier_name,
      created_at: u.created_at,
    }));
  }

  private async getSalesReport(query: ReportQueryDto, user: AuthUser): Promise<SalesReportItem[]> {
    const where: any = {};

    if (query.start_date || query.end_date) {
      where.created_at = {};
      if (query.start_date) {
        where.created_at.gte = new Date(query.start_date);
      }
      if (query.end_date) {
        where.created_at.lte = new Date(query.end_date);
      }
    }

    if (query.seller_id) {
      where.seller_id = query.seller_id;
    }

    if (query.category) {
      where.category = query.category;
    }

    const sales = await this.prisma.sale.findMany({
      where,
      select: {
        id: true,
        invoice: true,
        created_at: true,
        model: true,
        imei_1: true,
        seller_name: true,
        actual_selling_price: true,
        capital_cost: true,
        toko_margin: true,
        seller_spread: true,
        payment_method: true,
        status: true,
      },
      orderBy: { created_at: 'desc' },
    });

    return sales.map((s) => ({
      sale_id: s.id,
      invoice: s.invoice,
      date: s.created_at,
      model: s.model,
      imei_1: s.imei_1,
      seller_name: s.seller_name,
      customer_name: null,
      actual_selling_price: s.actual_selling_price.toString(),
      capital_cost: s.capital_cost.toString(),
      toko_margin: s.toko_margin.toString(),
      seller_spread: s.seller_spread.toString(),
      payment_method: s.payment_method,
      status: s.status,
    }));
  }

  private async getSellerPerformanceReport(
    query: ReportQueryDto,
    user: AuthUser,
  ): Promise<SellerPerformanceItem[]> {
    const where: any = {};

    if (query.start_date || query.end_date) {
      where.created_at = {};
      if (query.start_date) {
        where.created_at.gte = new Date(query.start_date);
      }
      if (query.end_date) {
        where.created_at.lte = new Date(query.end_date);
      }
    }

    const grouped = await this.prisma.sale.groupBy({
      by: ['seller_id', 'seller_name'],
      where,
      _count: { id: true },
      _sum: {
        actual_selling_price: true,
        toko_margin: true,
      },
      _avg: {
        actual_selling_price: true,
      },
      orderBy: { _count: { id: 'desc' } },
    });

    return grouped.map((g) => ({
      seller_id: g.seller_id,
      seller_name: g.seller_name,
      total_sales: g._count.id,
      total_revenue: (g._sum.actual_selling_price || BigInt(0)).toString(),
      total_profit: (g._sum.toko_margin || BigInt(0)).toString(),
      avg_transaction: (g._avg.actual_selling_price || 0).toString(),
    }));
  }

  private async getProfitSplitReport(query: ReportQueryDto, user: AuthUser): Promise<ProfitSplitItem[]> {
    const where: any = { status: 'VERIFIED' };

    if (query.start_date || query.end_date) {
      where.created_at = {};
      if (query.start_date) {
        where.created_at.gte = new Date(query.start_date);
      }
      if (query.end_date) {
        where.created_at.lte = new Date(query.end_date);
      }
    }

    const sales = await this.prisma.sale.findMany({
      where,
      select: {
        id: true,
        invoice: true,
        created_at: true,
        model: true,
        toko_margin: true,
      },
      orderBy: { created_at: 'desc' },
    });

    const settings = await this.prisma.appSetting.findFirst();
    const profitFounder = Number(settings?.profit_founder_pct || 40);
    const profitInvestor = Number(settings?.profit_investor_pct || 40);
    const profitCoreTeam = Number(settings?.profit_core_team_pct || 9);
    const profitCompanyCash = Number(settings?.profit_company_cash_pct || 11);

    return sales.map((s) => {
      const margin = Number(s.toko_margin);
      const companyCash = Math.floor((margin * profitCompanyCash) / 100);
      return {
        sale_id: s.id,
        invoice: s.invoice,
        date: s.created_at,
        model: s.model,
        toko_margin: s.toko_margin.toString(),
        founder_share: Math.floor((margin * profitFounder) / 100).toString(),
        investor_share: Math.floor((margin * profitInvestor) / 100).toString(),
        coo_share: Math.floor((margin * profitCoreTeam) / 100).toString(),
        cto_share: companyCash.toString(),
        cfo_share: '0',
      };
    });
  }

  private async getCashFlowReport(query: ReportQueryDto, user: AuthUser): Promise<CashFlowItem[]> {
    const where: any = {};

    if (query.start_date || query.end_date) {
      where.date = {};
      if (query.start_date) {
        where.date.gte = new Date(query.start_date);
      }
      if (query.end_date) {
        where.date.lte = new Date(query.end_date);
      }
    }

    const transactions = await this.prisma.cashTransaction.findMany({
      where,
      include: {
        account: {
          select: { name: true },
        },
      },
      orderBy: { date: 'desc' },
    });

    return transactions.map((t) => ({
      date: t.date,
      type: t.type,
      category: t.category,
      account_name: t.account.name,
      amount: t.amount.toString(),
      note: t.note,
      reference_type: t.reference_type,
    }));
  }

  private async getPurchaseReport(query: ReportQueryDto, user: AuthUser): Promise<PurchaseReportItem[]> {
    const where: any = {};

    if (query.start_date || query.end_date) {
      where.date = {};
      if (query.start_date) {
        where.date.gte = new Date(query.start_date);
      }
      if (query.end_date) {
        where.date.lte = new Date(query.end_date);
      }
    }

    const purchases = await this.prisma.purchase.findMany({
      where,
      select: {
        id: true,
        code: true,
        date: true,
        supplier_name: true,
        unit_count: true,
        total_cost: true,
        payable: true,
        status: true,
      },
      orderBy: { date: 'desc' },
    });

    return purchases.map((p) => ({
      purchase_id: p.id,
      code: p.code,
      date: p.date,
      supplier_name: p.supplier_name,
      unit_count: p.unit_count,
      total_cost: p.total_cost.toString(),
      payable: p.payable.toString(),
      status: p.status,
    }));
  }
}
