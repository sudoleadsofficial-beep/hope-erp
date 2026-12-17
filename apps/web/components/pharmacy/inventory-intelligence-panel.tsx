'use client';

import React, { useState, useEffect } from 'react';
import {
  ShoppingCart,
  CheckCircle2,
  Package,
  X
} from 'lucide-react';
import { InventoryIntelligenceService } from '@/lib/inventory-intelligence-service';
import { hospitalApi } from '@/lib/api';
import type { InventoryIntelligenceItem, DraftPurchaseOrder, Medicine, Dispensation } from '@/types/hospital';

export function InventoryIntelligencePanel() {
  const [reportItems, setReportItems] = useState<InventoryIntelligenceItem[]>([]);
  const [draftPOs, setDraftPOs] = useState<DraftPurchaseOrder[]>([]);
  const [activePO, setActivePO] = useState<DraftPurchaseOrder | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [dispensations, setDispensations] = useState<Dispensation[]>([]);

  const loadData = (medsOverride?: Medicine[], dispsOverride?: Dispensation[]) => {
    const m = medsOverride || medicines;
    const d = dispsOverride || dispensations;
    const report = InventoryIntelligenceService.getIntelligenceReport(m, d);
    setReportItems(report);
    const pos = InventoryIntelligenceService.getDraftPurchaseOrders();
    setDraftPOs(pos);
    if (!activePO && pos.length > 0) {
      setActivePO(pos[0]);
    }
  };

  useEffect(() => {
    Promise.allSettled([hospitalApi.medicines(), hospitalApi.dispensations()])
      .then(([medsRes, dispsRes]) => {
        const meds = medsRes.status === 'fulfilled' ? medsRes.value : [];
        const disps = dispsRes.status === 'fulfilled' ? dispsRes.value : [];
        setMedicines(meds);
        setDispensations(disps);
        loadData(meds, disps);
      })
      .catch(() => loadData());
  }, []);

  const handleGenerateNewPO = () => {
    const newPO = InventoryIntelligenceService.generateSmartPurchaseSuggestion(medicines, dispensations);
    InventoryIntelligenceService.saveDraftPurchaseOrder(newPO);
    loadData();
    setActivePO(newPO);
    setSuccessBanner(`Generated draft purchase order ${newPO.poNumber} from current consumption velocity.`);
    setTimeout(() => setSuccessBanner(null), 4000);
  };

  const handleUpdateItemQty = (medicineId: string, newQty: number) => {
    if (!activePO) return;
    const qty = Math.max(0, newQty);
    const updatedItems = activePO.items.map((it) => {
      if (it.medicineId === medicineId) {
        return {
          ...it,
          orderQty: qty,
          totalPriceRupees: qty * it.unitPriceRupees
        };
      }
      return it;
    });

    const totalAmountRupees = updatedItems.reduce((acc, it) => acc + it.totalPriceRupees, 0);
    const updatedPO: DraftPurchaseOrder = {
      ...activePO,
      items: updatedItems,
      totalAmountRupees
    };

    setActivePO(updatedPO);
    InventoryIntelligenceService.saveDraftPurchaseOrder(updatedPO);
    setDraftPOs((prev) => prev.map((p) => (p.id === updatedPO.id ? updatedPO : p)));
  };

  const handleApprovePO = (poId: string) => {
    const approved = InventoryIntelligenceService.approveAndReceiveOrder(poId);
    if (approved) {
      loadData();
      setActivePO(approved);
      setSuccessBanner(`Purchase order ${approved.poNumber} marked approved and simulated stock receipt completed.`);
      setTimeout(() => setSuccessBanner(null), 5000);
    }
  };

  const criticalCount = reportItems.filter((r) => r.status === 'CRITICAL' || r.status === 'LOW_STOCK').length;
  const expiringCount = reportItems.filter((r) => r.status === 'EXPIRING_SOON').length;
  const totalSuggestedCost = reportItems.reduce((acc, r) => acc + r.estimatedCostRupees, 0);
  const approvedPOCount = draftPOs.filter((p) => p.status === 'APPROVED').length;

  const filteredItems = reportItems.filter((item) => {
    if (filterStatus === 'ALL') return true;
    return item.status === filterStatus;
  });

  return (
    <div className="space-y-4">
      {/* Orange Accent Header */}
      <div className="bg-white border border-orange-200 border-l-4 border-l-orange-500 rounded-lg px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center shrink-0 mt-0.5">
            <Package className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#263548]">Inventory Intelligence</h2>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-orange-50 text-orange-800 border border-orange-200">
                Simulated AI Analysis
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Analyzes medicine stock levels and dispensation velocity to estimate days remaining, flag stock-out risks, and draft editable supplier purchase orders.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleGenerateNewPO}
          className="self-start sm:self-center shrink-0 px-3.5 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-md flex items-center gap-1.5 transition"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          Generate Smart PO
        </button>
      </div>

      {successBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-4 py-2.5 rounded-lg flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            {successBanner}
          </span>
          <button
            type="button"
            onClick={() => setSuccessBanner(null)}
            className="text-emerald-700 hover:text-emerald-900 p-0.5"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Compact Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500">Stock-Out Risk Alerts</p>
          <p className="text-xl font-bold text-rose-600 mt-0.5">{criticalCount}</p>
          <p className="text-[11px] text-slate-400">Below reorder buffer</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500">Expiring Within 90 Days</p>
          <p className="text-xl font-bold text-amber-600 mt-0.5">{expiringCount}</p>
          <p className="text-[11px] text-slate-400">FEFO review required</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500">Estimated Reorder Budget</p>
          <p className="text-lg font-bold text-[#2457A7] mt-0.5">PKR {totalSuggestedCost.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400">15-day replenishment target</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500">Draft Purchase Orders</p>
          <p className="text-xl font-bold text-[#263548] mt-0.5">{draftPOs.length}</p>
          <p className="text-[11px] text-slate-400">{approvedPOCount} approved</p>
        </div>
      </div>

      {/* Main Split View: Forecast Table + Draft Purchase Order */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#263548]">Consumption &amp; Stock-Out Forecast</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Daily burn rate, estimated days remaining, and suggested reorder quantities.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 text-[11px]">
              {(['ALL', 'CRITICAL', 'LOW_STOCK', 'EXPIRING_SOON', 'OPTIMAL'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`px-2 py-1 rounded border font-medium transition ${
                    filterStatus === st
                      ? 'bg-orange-600 text-white border-orange-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {st === 'ALL' ? 'All' : st.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3.5">Medicine</th>
                  <th className="py-2.5 px-2 text-center">Stock</th>
                  <th className="py-2.5 px-2 text-center">Daily Burn</th>
                  <th className="py-2.5 px-2 text-center">Days Left</th>
                  <th className="py-2.5 px-2 text-center">Suggested Reorder</th>
                  <th className="py-2.5 px-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredItems.map((item) => {
                  const statusColors: Record<string, string> = {
                    CRITICAL: 'bg-rose-50 text-rose-700 border-rose-200',
                    LOW_STOCK: 'bg-amber-50 text-amber-800 border-amber-200',
                    EXPIRING_SOON: 'bg-orange-50 text-orange-800 border-orange-200',
                    OPTIMAL: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                    EXCESS: 'bg-blue-50 text-[#2457A7] border-blue-200'
                  };

                  return (
                    <tr key={item.medicineId} className="hover:bg-slate-50/70 transition">
                      <td className="py-2.5 px-3.5">
                        <div className="font-semibold text-[#263548]">{item.medicineName}</div>
                        <div className="text-[11px] text-slate-500">{item.genericName} · {item.category}</div>
                      </td>
                      <td className="py-2.5 px-2 text-center font-medium text-slate-700 whitespace-nowrap">
                        {item.currentStock}
                        <span className="block text-[10px] text-slate-400">Min: {item.reorderLevel}</span>
                      </td>
                      <td className="py-2.5 px-2 text-center text-slate-600 whitespace-nowrap">
                        ~{item.avgDailyUsage}/day
                        <span className="block text-[10px] text-slate-400">{item.monthlyUsage}/mo</span>
                      </td>
                      <td className="py-2.5 px-2 text-center whitespace-nowrap">
                        <span className={`inline-block font-semibold text-xs px-2 py-0.5 rounded ${
                          item.daysRemaining <= 4
                            ? 'text-rose-700 bg-rose-50'
                            : item.daysRemaining <= 12
                            ? 'text-amber-800 bg-amber-50'
                            : 'text-emerald-800 bg-emerald-50'
                        }`}>
                          {item.daysRemaining}d
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-center font-semibold text-[#2457A7] whitespace-nowrap">
                        {item.suggestedReorderQty > 0 ? (
                          <>
                            +{item.suggestedReorderQty}
                            <span className="block text-[10px] text-slate-500 font-normal">
                              PKR {item.estimatedCostRupees.toLocaleString()}
                            </span>
                          </>
                        ) : (
                          <span className="text-slate-400 font-normal">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${statusColors[item.status]}`}>
                          {item.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {filteredItems.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No medicines match the selected status filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Draft Purchase Order Editor & Approval */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h3 className="text-sm font-semibold text-[#263548]">Draft Purchase Order</h3>
              <p className="text-xs text-slate-500 mt-0.5">Review and adjust suggested quantities before approving.</p>
            </div>

            {activePO && (
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                activePO.status === 'APPROVED'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}>
                {activePO.status}
              </span>
            )}
          </div>

          {draftPOs.length > 1 && (
            <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {draftPOs.map((po) => (
                <button
                  key={po.id}
                  type="button"
                  onClick={() => setActivePO(po)}
                  className={`px-2.5 py-1 rounded border font-medium whitespace-nowrap transition ${
                    activePO?.id === po.id
                      ? 'bg-[#EAF2FB] text-[#2457A7] border-[#2457A7]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {po.poNumber}
                </button>
              ))}
            </div>
          )}

          {activePO ? (
            <div className="mt-3 space-y-4">
              <div className="bg-slate-50 rounded-md p-3 border border-slate-200 text-xs space-y-1">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">PO Number</span>
                  <span className="font-mono font-semibold text-[#263548]">{activePO.poNumber}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Created</span>
                  <span className="text-slate-700">{new Date(activePO.createdAt).toLocaleString()}</span>
                </div>
                {activePO.approvedBy && (
                  <div className="flex justify-between gap-2 text-emerald-700 font-medium">
                    <span>Approved By</span>
                    <span>{activePO.approvedBy}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                <span className="text-xs font-semibold text-slate-700 block">Line Items ({activePO.items.length})</span>
                {activePO.items.map((it) => (
                  <div
                    key={it.medicineId}
                    className="p-2.5 bg-white border border-slate-200 rounded-md flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[#263548] truncate">{it.medicineName}</p>
                      <p className="text-[11px] text-slate-500">
                        Stock: {it.currentStock} · Unit: PKR {it.unitPriceRupees}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {activePO.status === 'DRAFT' ? (
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] text-slate-500">Qty</span>
                          <input
                            type="number"
                            min="0"
                            step="10"
                            value={it.orderQty}
                            onChange={(e) => handleUpdateItemQty(it.medicineId, parseInt(e.target.value) || 0)}
                            className="w-16 px-2 py-1 bg-white border border-slate-300 rounded text-center font-semibold text-[#2457A7] text-xs focus:outline-none focus:ring-2 focus:ring-[#2457A7]/20 focus:border-[#2457A7]"
                          />
                        </div>
                      ) : (
                        <span className="font-semibold text-[#263548]">{it.orderQty} units</span>
                      )}

                      <span className="font-semibold text-slate-700 min-w-[74px] text-right">
                        PKR {it.totalPriceRupees.toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] text-slate-500">Estimated Total</p>
                  <p className="text-lg font-bold text-[#2457A7]">
                    PKR {activePO.totalAmountRupees.toLocaleString()}
                  </p>
                </div>

                {activePO.status === 'DRAFT' ? (
                  <button
                    type="button"
                    onClick={() => handleApprovePO(activePO.id)}
                    className="px-3.5 py-2 bg-[#2A9D8F] hover:bg-[#238276] text-white text-xs font-semibold rounded-md transition flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve &amp; Receive Stock
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-md border border-emerald-200 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Received into Stock
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-slate-400 text-xs">
              No draft purchase orders available. Select &ldquo;Generate Smart PO&rdquo; to create one.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
