import type { MerchantProfile } from '../types';

export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatCompactInr(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(2)}Cr`;
  }
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(1)}L`;
  }
  if (abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(1)}K`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

export function buildMerchantContext(merchant: MerchantProfile) {
  const pendingUdhaarTotal = merchant.udhaarAccounts.reduce(
    (sum, acc) => sum + acc.amountDueInr,
    0,
  );
  const overdueUdhaar = merchant.udhaarAccounts.filter((acc) => acc.overdueDays > 7);
  const pendingAgentCount = merchant.agentTasks.filter(
    (t) => t.status === 'Pending Review',
  ).length;
  const lowStockItems = merchant.inventoryAlerts.filter(
    (item) => item.stockQty <= item.reorderAt,
  );

  return {
    shopName: merchant.shopName,
    ownerName: merchant.ownerName,
    city: merchant.city,
    locality: merchant.locality,
    category: merchant.category,
    monthlyUpiVolumeInr: merchant.monthlyUpiVolumeInr,
    todayCollectionInr: merchant.todayCollectionInr,
    yesterdayCollectionInr: merchant.yesterdayCollectionInr,
    todayOrders: merchant.todayOrders,
    repeatCustomerPercent: merchant.repeatCustomerPercent,
    nextSettlementInr: merchant.nextSettlementInr,
    gstPayableEstimateInr: merchant.gstPayableEstimateInr,
    maxEligibleLoanInr: merchant.maxEligibleLoanInr,
    activeRefundAlerts: merchant.activeRefundAlerts,
    pendingUdhaarTotalInr: pendingUdhaarTotal,
    overdueUdhaarAccounts: overdueUdhaar.map((u) => ({
      customerName: u.customerName,
      amountDueInr: u.amountDueInr,
      overdueDays: u.overdueDays,
      lastOrderNote: u.lastOrderNote,
    })),
    lowStockItems: lowStockItems.map((i) => ({
      name: i.name,
      stockQty: i.stockQty,
      reorderAt: i.reorderAt,
      dailySellRate: i.dailySellRate,
      supplier: i.supplier,
      unitCostInr: i.unitCostInr,
    })),
    recentTransactions: merchant.transactions.slice(0, 6).map((t) => ({
      counterparty: t.customerOrVendor,
      type: t.type,
      mode: t.mode,
      amountInr: t.amountInr,
      status: t.status,
      note: t.note,
    })),
    pendingAutonomousTasks: pendingAgentCount,
  };
}
