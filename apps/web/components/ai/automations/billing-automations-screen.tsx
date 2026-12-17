'use client';

import React, { useEffect, useState } from 'react';
import { Receipt, Send, CheckCircle2, Clock, CreditCard } from 'lucide-react';
import { hospitalApi } from '@/lib/api';
import { demoStore } from '@/lib/demo-store';
import type { Invoice } from '@/types/hospital';

type BillingNotificationLog = {
  id: string;
  timestamp: string;
  invoiceNo: string;
  patientName: string;
  type: 'Payment Reminder' | 'Payment Confirmation';
  amountRupees: number;
  channel: string;
  status: 'Delivered (Simulated)';
};

export function BillingAutomationsScreen() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OUTSTANDING' | 'PAID'>('ALL');
  const [notice, setNotice] = useState<string | null>(null);
  const [logs, setLogs] = useState<BillingNotificationLog[]>([
    {
      id: 'bn-1',
      timestamp: 'Today, 09:15 AM',
      invoiceNo: 'INV-001',
      patientName: 'Muhammad Tariq Khan',
      type: 'Payment Confirmation',
      amountRupees: 4500,
      channel: 'WhatsApp Receipt',
      status: 'Delivered (Simulated)'
    },
    {
      id: 'bn-2',
      timestamp: 'Yesterday, 04:30 PM',
      invoiceNo: 'INV-003',
      patientName: 'Zainab Shah',
      type: 'Payment Reminder',
      amountRupees: 3200,
      channel: 'SMS Reminder',
      status: 'Delivered (Simulated)'
    }
  ]);

  useEffect(() => {
    hospitalApi
      .invoices()
      .then((list) => setInvoices(list.length > 0 ? list : demoStore.getInvoices()))
      .catch(() => setInvoices(demoStore.getInvoices()));
  }, []);

  const unpaidInvoices = invoices.filter((inv) => inv.status === 'UNPAID' || inv.status === 'DRAFT');
  const paidInvoices = invoices.filter((inv) => inv.status === 'PAID');
  const unpaidTotal = unpaidInvoices.reduce((sum, inv) => sum + inv.total, 0);

  const filteredInvoices =
    statusFilter === 'OUTSTANDING'
      ? unpaidInvoices
      : statusFilter === 'PAID'
      ? paidInvoices
      : invoices;

  const handleTriggerNotification = (inv: Invoice) => {
    const isPaid = inv.status === 'PAID';
    const type: BillingNotificationLog['type'] = isPaid ? 'Payment Confirmation' : 'Payment Reminder';
    const entry: BillingNotificationLog = {
      id: `bn-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      invoiceNo: inv.invoiceNo,
      patientName: inv.patientName,
      type,
      amountRupees: inv.total,
      channel: isPaid ? 'WhatsApp Receipt' : 'SMS Reminder',
      status: 'Delivered (Simulated)'
    };
    setLogs((prev) => [entry, ...prev]);
    setNotice(`${type} dispatched (simulated) for ${inv.invoiceNo} — ${inv.patientName}.`);
    setTimeout(() => setNotice(null), 4000);
  };

  return (
    <div className="space-y-5">
      {/* Green Accent Header */}
      <div className="bg-white border border-emerald-200 border-l-4 border-l-emerald-600 rounded-lg px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
            <Receipt className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#263548]">Billing &amp; Payments</h2>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                Simulated Automation
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Uses hospital billing invoices to send automated payment reminders, payment confirmations, and outstanding balance notices.
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs px-4 py-2.5 rounded-lg flex items-center justify-between">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-700 font-semibold">
            Dismiss
          </button>
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">Outstanding Invoices</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{unpaidInvoices.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Eligible for reminders</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">Unpaid Balance</p>
          <p className="text-xl font-bold text-[#263548] mt-1">PKR {unpaidTotal.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Pending receivables</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">Paid Invoices</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{paidInvoices.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Receipts confirmed</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">Notifications Logged</p>
          <p className="text-2xl font-bold text-[#263548] mt-1">{logs.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Reminders &amp; receipts</p>
        </div>
      </div>

      {/* Active Billing Rules */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: 'Payment Reminders',
            trigger: 'Invoice remains UNPAID past due window',
            output: 'Sends automated balance reminder via SMS/WhatsApp',
            icon: Clock
          },
          {
            title: 'Payment Confirmations',
            trigger: 'Invoice status updated to PAID',
            output: 'Dispatches digital payment receipt confirmation',
            icon: CheckCircle2
          },
          {
            title: 'Outstanding Invoice Notices',
            trigger: 'Consolidated unpaid patient balances',
            output: 'Notifies billing desk & patient of open statements',
            icon: CreditCard
          }
        ].map((rule) => (
          <div key={rule.title} className="bg-emerald-50/40 border border-emerald-200/80 rounded-lg p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-950 flex items-center gap-1.5">
                <rule.icon className="w-4 h-4 text-emerald-600" />
                {rule.title}
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white text-emerald-700 border border-emerald-200">
                Active
              </span>
            </div>
            <p className="text-xs text-slate-600"><span className="font-medium text-slate-700">Trigger:</span> {rule.trigger}</p>
            <p className="text-xs text-slate-600"><span className="font-medium text-slate-700">Result:</span> {rule.output}</p>
          </div>
        ))}
      </div>

      {/* Invoice Notification Queue */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#263548]">Invoice Notification Queue</h3>
            <p className="text-xs text-slate-500 mt-0.5">Trigger simulated payment reminders or receipt confirmations for hospital invoices.</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            {(
              [
                { key: 'ALL', label: `All (${invoices.length})` },
                { key: 'OUTSTANDING', label: `Outstanding (${unpaidInvoices.length})` },
                { key: 'PAID', label: `Paid (${paidInvoices.length})` }
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-2.5 py-1 rounded-md border font-medium transition ${
                  statusFilter === tab.key
                    ? 'bg-emerald-600 text-white border-emerald-600'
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
                <th className="py-2.5 px-4">Invoice No</th>
                <th className="py-2.5 px-3">Patient</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-mono font-semibold text-[#263548]">{inv.invoiceNo}</td>
                  <td className="py-2.5 px-3 font-medium text-slate-800">{inv.patientName}</td>
                  <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">{inv.date}</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-slate-800 whitespace-nowrap">
                    PKR {inv.total.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                        inv.status === 'PAID'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : inv.status === 'UNPAID'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleTriggerNotification(inv)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white text-[11px] font-semibold transition"
                    >
                      <Send className="w-3 h-3" />
                      {inv.status === 'PAID' ? 'Send Confirmation' : 'Send Reminder'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Billing Notification Log */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#263548]">Notification Delivery Log</h3>
          <p className="text-xs text-slate-500 mt-0.5">Recent automated billing reminders and payment confirmations.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Time</th>
                <th className="py-2.5 px-3">Invoice</th>
                <th className="py-2.5 px-3">Patient</th>
                <th className="py-2.5 px-3">Notification Type</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-4 text-right">Delivery Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {logs.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">{entry.timestamp}</td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-[#263548]">{entry.invoiceNo}</td>
                  <td className="py-2.5 px-3 text-slate-700">{entry.patientName}</td>
                  <td className="py-2.5 px-3 text-slate-700">{entry.type}</td>
                  <td className="py-2.5 px-3 text-right font-medium text-slate-700">PKR {entry.amountRupees.toLocaleString()}</td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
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
