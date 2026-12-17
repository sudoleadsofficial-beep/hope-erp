'use client';

import React, { useEffect, useState } from 'react';
import { Bell, AlertTriangle, Clock, CheckCircle2, RefreshCw, Package } from 'lucide-react';
import { InventoryIntelligenceService } from '@/lib/inventory-intelligence-service';
import { hospitalApi } from '@/lib/api';
import type { Dispensation, InventoryIntelligenceItem, Medicine } from '@/types/hospital';

type AlertHistoryEntry = {
  id: string;
  timestamp: string;
  rule: string;
  summary: string;
  severity: 'Critical' | 'Warning' | 'Info';
  channel: string;
  status: 'Dispatched' | 'Acknowledged';
};

export function PharmacyAlertsScreen() {
  const [items, setItems] = useState<InventoryIntelligenceItem[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'LOW_STOCK' | 'EXPIRING'>('ALL');
  const [isScanning, setIsScanning] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [alertHistory, setAlertHistory] = useState<AlertHistoryEntry[]>([
    {
      id: 'pa-1',
      timestamp: 'Today, 08:30 AM',
      rule: 'Low-Stock Threshold Monitor',
      summary: 'Flagged medicines below minimum reorder level for Pharmacy Chief review',
      severity: 'Critical',
      channel: 'Pharmacy Dashboard & Email (Simulated)',
      status: 'Dispatched'
    },
    {
      id: 'pa-2',
      timestamp: 'Today, 07:00 AM',
      rule: '90-Day Medicine Expiry Scanner',
      summary: 'Generated FEFO batch rotation alert for near-expiry inventory',
      severity: 'Warning',
      channel: 'Pharmacy Desk Alert (Simulated)',
      status: 'Acknowledged'
    },
    {
      id: 'pa-3',
      timestamp: 'Yesterday, 06:00 PM',
      rule: 'Daily Stock Movement Notification',
      summary: 'Dispatched end-of-shift dispensation depletion summary',
      severity: 'Info',
      channel: 'Internal Log (Simulated)',
      status: 'Acknowledged'
    }
  ]);

  const loadAlerts = () => {
    Promise.allSettled([hospitalApi.medicines(), hospitalApi.dispensations()])
      .then(([medsRes, dispsRes]) => {
        const meds: Medicine[] = medsRes.status === 'fulfilled' ? medsRes.value : [];
        const disps: Dispensation[] = dispsRes.status === 'fulfilled' ? dispsRes.value : [];
        setItems(InventoryIntelligenceService.getIntelligenceReport(meds, disps));
      })
      .catch(() => {
        setItems(InventoryIntelligenceService.getIntelligenceReport());
      });
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const lowStockItems = items.filter((i) => i.status === 'CRITICAL' || i.status === 'LOW_STOCK');
  const expiringItems = items.filter((i) => i.status === 'EXPIRING_SOON');
  const activeAlertItems = items.filter(
    (i) => i.status === 'CRITICAL' || i.status === 'LOW_STOCK' || i.status === 'EXPIRING_SOON'
  );

  const visibleAlerts =
    filter === 'LOW_STOCK'
      ? lowStockItems
      : filter === 'EXPIRING'
      ? expiringItems
      : activeAlertItems;

  const handleRunAlertScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      loadAlerts();
      const newEntry: AlertHistoryEntry = {
        id: `pa-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        rule: 'Manual Stock & Expiry Alert Scan',
        summary: `Identified ${lowStockItems.length} low-stock and ${expiringItems.length} near-expiry alerts`,
        severity: lowStockItems.length > 0 ? 'Critical' : 'Info',
        channel: 'Pharmacy Desk Alert (Simulated)',
        status: 'Dispatched'
      };
      setAlertHistory((prev) => [newEntry, ...prev]);
      setIsScanning(false);
      setNotice(`Simulated pharmacy alert scan completed — ${activeAlertItems.length} active stock notifications queued.`);
      setTimeout(() => setNotice(null), 4000);
    }, 450);
  };

  return (
    <div className="space-y-5">
      {/* Accent Header */}
      <div className="bg-white border border-teal-200 border-l-4 border-l-teal-600 rounded-lg px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0 mt-0.5">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#263548]">Pharmacy Alerts</h2>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                Simulated Automation
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Monitors medicine stock levels and batch expiry dates to trigger low-stock alerts, expiry warnings, and pharmacy restock notifications.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRunAlertScan}
          disabled={isScanning}
          className="self-start sm:self-center shrink-0 px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-md flex items-center gap-1.5 transition disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
          {isScanning ? 'Scanning Stock...' : 'Run Alert Check'}
        </button>
      </div>

      {notice && (
        <div className="bg-teal-50 border border-teal-200 text-teal-900 text-xs px-4 py-2.5 rounded-lg flex items-center justify-between">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="text-teal-700 font-semibold">
            Dismiss
          </button>
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">Low-Stock Alerts</p>
          <p className="text-2xl font-bold text-rose-600 mt-1">{lowStockItems.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Below reorder threshold</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">Expiry Alerts (&lt;90d)</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{expiringItems.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">FEFO review required</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">Active Alert Rules</p>
          <p className="text-2xl font-bold text-teal-700 mt-1">3</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Stock, expiry &amp; restock</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">Logged Notifications</p>
          <p className="text-2xl font-bold text-[#263548] mt-1">{alertHistory.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Recent pharmacy runs</p>
        </div>
      </div>

      {/* Active Alert Rules */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: 'Low-Stock Alerts',
            trigger: 'Quantity drops below medicine reorder level',
            output: 'Notifies Pharmacy Chief with suggested restock count',
            icon: AlertTriangle
          },
          {
            title: 'Medicine Expiry Alerts',
            trigger: 'Batch expiry date within 90 days',
            output: 'Flags items for First-Expiry-First-Out (FEFO) dispensing',
            icon: Clock
          },
          {
            title: 'Stock Notifications',
            trigger: 'High daily dispensation burn rate detected',
            output: 'Logs shift depletion alert for procurement review',
            icon: Package
          }
        ].map((rule) => (
          <div key={rule.title} className="bg-teal-50/40 border border-teal-200/80 rounded-lg p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-teal-900 flex items-center gap-1.5">
                <rule.icon className="w-4 h-4 text-teal-600" />
                {rule.title}
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white text-teal-700 border border-teal-200">
                Active
              </span>
            </div>
            <p className="text-xs text-slate-600"><span className="font-medium text-slate-700">Trigger:</span> {rule.trigger}</p>
            <p className="text-xs text-slate-600"><span className="font-medium text-slate-700">Result:</span> {rule.output}</p>
          </div>
        ))}
      </div>

      {/* Current Triggered Stock & Expiry Alerts */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#263548]">Active Stock &amp; Expiry Notifications</h3>
            <p className="text-xs text-slate-500 mt-0.5">Medicines currently meeting low-stock or near-expiry alert conditions.</p>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            {(
              [
                { key: 'ALL', label: `All Alerts (${activeAlertItems.length})` },
                { key: 'LOW_STOCK', label: `Low Stock (${lowStockItems.length})` },
                { key: 'EXPIRING', label: `Expiring Soon (${expiringItems.length})` }
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-2.5 py-1 rounded-md border font-medium transition ${
                  filter === tab.key
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Medicine</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3 text-center">Current Stock</th>
                <th className="py-2.5 px-3 text-center">Reorder Level</th>
                <th className="py-2.5 px-3 text-center">Days Remaining</th>
                <th className="py-2.5 px-4 text-right">Alert Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {visibleAlerts.map((item) => (
                <tr key={item.medicineId} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4">
                    <div className="font-semibold text-[#263548]">{item.medicineName}</div>
                    <div className="text-[11px] text-slate-500">{item.genericName}</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">{item.category}</td>
                  <td className="py-2.5 px-3 text-center font-semibold text-slate-800">{item.currentStock}</td>
                  <td className="py-2.5 px-3 text-center text-slate-600">{item.reorderLevel}</td>
                  <td className="py-2.5 px-3 text-center font-medium text-slate-700">{item.daysRemaining} days</td>
                  <td className="py-2.5 px-4 text-right">
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                        item.status === 'CRITICAL'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : item.status === 'LOW_STOCK'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-teal-50 text-teal-800 border-teal-200'
                      }`}
                    >
                      {item.status.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
              {visibleAlerts.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No active pharmacy alerts match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alert History Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#263548]">Alert History</h3>
          <p className="text-xs text-slate-500 mt-0.5">Recent pharmacy alert evaluations and dispatch log.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Time</th>
                <th className="py-2.5 px-3">Alert Rule</th>
                <th className="py-2.5 px-3">Summary</th>
                <th className="py-2.5 px-3">Channel</th>
                <th className="py-2.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {alertHistory.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">{entry.timestamp}</td>
                  <td className="py-2.5 px-3 font-semibold text-[#263548] whitespace-nowrap">{entry.rule}</td>
                  <td className="py-2.5 px-3 text-slate-600">{entry.summary}</td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{entry.channel}</td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                      {entry.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
