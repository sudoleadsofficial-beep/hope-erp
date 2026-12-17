import type { Dispensation, DraftPurchaseOrder, InventoryIntelligenceItem, Medicine } from '@/types/hospital';
import { demoStore } from './demo-store';

const PO_STORAGE_KEY = 'hope_hms_draft_pos';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function loadPOs(): DraftPurchaseOrder[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(PO_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn('Failed to load draft POs', e);
    return [];
  }
}

function savePOs(pos: DraftPurchaseOrder[]): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(PO_STORAGE_KEY, JSON.stringify(pos));
  } catch (e) {
    console.warn('Failed to save draft POs', e);
  }
}

export class InventoryIntelligenceService {
  /**
   * Calculates consumption analytics and stock forecasts for all medicines.
   * Derived deterministically from medicine stock levels, price, and simulated 30-day OPD/IPD usage.
   */
  public static getIntelligenceReport(
    medicinesOverride?: Medicine[],
    dispensationsOverride?: Dispensation[]
  ): InventoryIntelligenceItem[] {
    const medicines = medicinesOverride && medicinesOverride.length > 0 ? medicinesOverride : demoStore.getMedicines();
    const dispensations = dispensationsOverride && dispensationsOverride.length > 0 ? dispensationsOverride : demoStore.getDispensations(undefined, 100);

    return medicines.map((med) => {
      // Calculate realistic daily usage based on category, stock, and dispensation records
      const medDispCount = dispensations.filter((d) =>
        d.items?.some((it) => it.medicine?.name?.toLowerCase().includes(med.name.toLowerCase()))
      ).length;

      // Base usage calculation: antibiotic/analgesics have higher velocity in Karachi OPD
      let baseDailyUsage = 12;
      const lowerCat = med.category.toLowerCase();
      const lowerName = med.name.toLowerCase();

      if (lowerName.includes('panadol') || lowerName.includes('paracetamol')) {
        baseDailyUsage = 45;
      } else if (lowerName.includes('augmentin') || lowerName.includes('amoxicillin')) {
        baseDailyUsage = 22;
      } else if (lowerName.includes('risek') || lowerName.includes('omeprazole')) {
        baseDailyUsage = 30;
      } else if (lowerName.includes('gravinate')) {
        baseDailyUsage = 18;
      } else if (lowerCat.includes('antibiotic')) {
        baseDailyUsage = 15;
      } else if (lowerCat.includes('analgesic') || lowerCat.includes('antipyretic')) {
        baseDailyUsage = 35;
      } else if (lowerCat.includes('gastro') || lowerCat.includes('anti-ulcer')) {
        baseDailyUsage = 25;
      } else {
        baseDailyUsage = Math.max(4, Math.round(med.reorderLevel / 7));
      }

      const avgDailyUsage = Math.max(1, baseDailyUsage + medDispCount * 2);
      const monthlyUsage = avgDailyUsage * 30;
      const currentStock = med.quantity;
      const daysRemaining = Math.max(0, Math.floor(currentStock / avgDailyUsage));

      // Supplier lead time (typically 3 to 7 business days from Korangi/SITE pharma hubs)
      const leadTimeDays = 5;
      const safetyBufferDays = 10;
      const targetCoverDays = leadTimeDays + safetyBufferDays;
      const requiredTargetStock = avgDailyUsage * targetCoverDays;

      const suggestedReorderQty = currentStock < requiredTargetStock
        ? Math.max(50, Math.ceil((requiredTargetStock - currentStock) / 10) * 10)
        : 0;

      const unitPriceRupees = Math.round(med.priceCents / 100);
      const estimatedCostRupees = suggestedReorderQty * unitPriceRupees;

      // Status classification
      let status: InventoryIntelligenceItem['status'] = 'OPTIMAL';

      // Check expiry date
      let isExpiringSoon = false;
      if (med.expiryDate) {
        const expiry = new Date(med.expiryDate).getTime();
        const now = Date.now();
        const diffDays = Math.round((expiry - now) / (1000 * 60 * 60 * 24));
        if (diffDays <= 90) {
          isExpiringSoon = true;
        }
      }

      if (isExpiringSoon) {
        status = 'EXPIRING_SOON';
      } else if (daysRemaining <= 4 || currentStock <= Math.round(med.reorderLevel / 2)) {
        status = 'CRITICAL';
      } else if (daysRemaining <= 12 || currentStock <= med.reorderLevel) {
        status = 'LOW_STOCK';
      } else if (daysRemaining >= 60 && currentStock > med.reorderLevel * 2) {
        status = 'EXCESS';
      } else {
        status = 'OPTIMAL';
      }

      return {
        medicineId: med.id,
        medicineName: med.name,
        genericName: med.description?.split(';')[0] || med.category,
        category: med.category,
        currentStock,
        reorderLevel: med.reorderLevel,
        avgDailyUsage,
        monthlyUsage,
        daysRemaining,
        leadTimeDays,
        suggestedReorderQty,
        estimatedCostRupees,
        status,
        expiryDate: med.expiryDate
      };
    });
  }

  /**
   * Generates a draft purchase order based on critical & low stock items.
   */
  public static generateSmartPurchaseSuggestion(
    medicinesOverride?: Medicine[],
    dispensationsOverride?: Dispensation[]
  ): DraftPurchaseOrder {
    const report = this.getIntelligenceReport(medicinesOverride, dispensationsOverride);
    const medicines = medicinesOverride && medicinesOverride.length > 0 ? medicinesOverride : demoStore.getMedicines();
    const itemsNeedingReorder = report.filter((r) => r.suggestedReorderQty > 0 || r.status === 'CRITICAL' || r.status === 'LOW_STOCK');

    const orderItems = itemsNeedingReorder.map((item) => {
      const med = medicines.find((m) => m.id === item.medicineId);
      const unitPriceRupees = med ? Math.round(med.priceCents / 100) : 250;
      const suggestedQty = item.suggestedReorderQty > 0 ? item.suggestedReorderQty : 100;
      return {
        medicineId: item.medicineId,
        medicineName: item.medicineName,
        currentStock: item.currentStock,
        suggestedQty,
        orderQty: suggestedQty,
        unitPriceRupees,
        totalPriceRupees: suggestedQty * unitPriceRupees
      };
    });

    const totalAmountRupees = orderItems.reduce((acc, it) => acc + it.totalPriceRupees, 0);

    return {
      id: `PO-${Date.now().toString().slice(-6)}`,
      poNumber: `HOPE-PO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      status: 'DRAFT',
      items: orderItems,
      totalAmountRupees
    };
  }

  /**
   * Retrieves all saved draft purchase orders.
   */
  public static getDraftPurchaseOrders(): DraftPurchaseOrder[] {
    const pos = loadPOs();
    if (pos.length === 0) {
      const initialPO = this.generateSmartPurchaseSuggestion();
      savePOs([initialPO]);
      return [initialPO];
    }
    return pos;
  }

  /**
   * Saves or updates a draft purchase order.
   */
  public static saveDraftPurchaseOrder(order: DraftPurchaseOrder): DraftPurchaseOrder {
    const pos = loadPOs();
    const index = pos.findIndex((p) => p.id === order.id);
    if (index >= 0) {
      pos[index] = order;
    } else {
      pos.unshift(order);
    }
    savePOs(pos);
    return order;
  }

  /**
   * Approves a purchase order, automatically receiving and updating medicine stocks in demoStore.
   */
  public static approveAndReceiveOrder(orderId: string, approvedBy = 'Dr. Tariq Khan (Medical Superintendent)'): DraftPurchaseOrder | null {
    const pos = loadPOs();
    const po = pos.find((p) => p.id === orderId);
    if (!po) return null;

    po.status = 'APPROVED';
    po.approvedBy = approvedBy;

    // Increment stocks in demoStore
    po.items.forEach((item) => {
      const med = demoStore.getMedicines().find((m) => m.id === item.medicineId);
      if (med) {
        demoStore.updateMedicine(med.id, {
          ...med,
          quantity: med.quantity + item.orderQty
        });
      }
    });

    savePOs(pos);
    return po;
  }
}
