'use client';

import React, { useState } from 'react';
import {
  Workflow,
  Brain,
  Bot,
  MessageSquare,
  Bell,
  Receipt,
  CalendarClock,
  Package,
  BarChart3,
  BookOpen,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';
import { PatientCommunicationWorkspace } from '@/components/communication/patient-communication-workspace';
import { PharmacyAlertsScreen } from '@/components/ai/automations/pharmacy-alerts-screen';
import { BillingAutomationsScreen } from '@/components/ai/automations/billing-automations-screen';
import { AutomatedReportsScreen } from '@/components/ai/automations/automated-reports-screen';
import { InventoryIntelligencePanel } from '@/components/pharmacy/inventory-intelligence-panel';
import { AiReportingPanel } from '@/components/reports/ai-reporting-panel';
import { FormularyKnowledgeScreen } from '@/components/ai/intelligence/formulary-knowledge-screen';

type PrimaryTab = 'automations' | 'intelligence';
type AutomationSection = null | 'communications' | 'pharmacy-alerts' | 'billing' | 'reports';
type IntelligenceSection = null | 'inventory' | 'reporting' | 'formulary';

const AUTOMATION_CARDS = [
  {
    id: 'communications' as const,
    title: 'Patient Communications',
    description: 'Bilingual WhatsApp & SMS confirmations, 24h reminders, rescheduling/cancellation notices, follow-ups, simulator and delivery logs.',
    highlights: ['Appointment confirmations & reminders', 'Rescheduling & cancellation alerts', 'Interactive simulator & reply log'],
    icon: MessageSquare,
    cardBg: 'bg-blue-50/70 border-blue-200 hover:border-blue-400',
    iconBg: 'bg-blue-600 text-white',
    titleColor: 'text-blue-950',
    actionColor: 'text-blue-700',
    dotColor: 'bg-blue-500'
  },
  {
    id: 'pharmacy-alerts' as const,
    title: 'Pharmacy Alerts',
    description: 'Automated monitoring for low-stock thresholds, near-expiry medicine batches (<90 days), stock notifications and alert history.',
    highlights: ['Low-stock threshold alerts', 'Medicine expiry (<90d) alerts', 'Stock notifications & alert history'],
    icon: Bell,
    cardBg: 'bg-teal-50/70 border-teal-200 hover:border-teal-400',
    iconBg: 'bg-teal-600 text-white',
    titleColor: 'text-teal-950',
    actionColor: 'text-teal-700',
    dotColor: 'bg-teal-500'
  },
  {
    id: 'billing' as const,
    title: 'Billing & Payments',
    description: 'Automated reminders for unpaid balances, digital payment confirmations, and outstanding invoice notifications.',
    highlights: ['Unpaid invoice reminders', 'Payment receipt confirmations', 'Outstanding balance queue & log'],
    icon: Receipt,
    cardBg: 'bg-emerald-50/70 border-emerald-200 hover:border-emerald-400',
    iconBg: 'bg-emerald-600 text-white',
    titleColor: 'text-emerald-950',
    actionColor: 'text-emerald-700',
    dotColor: 'bg-emerald-500'
  },
  {
    id: 'reports' as const,
    title: 'Automated Reports',
    description: 'Scheduled daily operations digests, weekly financial & stock summaries, cadence management and execution history.',
    highlights: ['Daily operations digest', 'Financial & stock schedules', 'One-click PDF & execution log'],
    icon: CalendarClock,
    cardBg: 'bg-purple-50/70 border-purple-200 hover:border-purple-400',
    iconBg: 'bg-purple-600 text-white',
    titleColor: 'text-purple-950',
    actionColor: 'text-purple-700',
    dotColor: 'bg-purple-500'
  }
];

const INTELLIGENCE_CARDS = [
  {
    id: 'inventory' as const,
    title: 'Inventory Intelligence',
    description: 'Consumption velocity forecasting, stock-out risk detection, days-remaining estimates, reorder budgets and editable Smart POs.',
    highlights: ['Stock-out risk & days remaining', 'Suggested reorder quantities & budget', 'Editable Smart Purchase Orders'],
    icon: Package,
    cardBg: 'bg-orange-50/70 border-orange-200 hover:border-orange-400',
    iconBg: 'bg-orange-500 text-white',
    titleColor: 'text-orange-950',
    actionColor: 'text-orange-700',
    dotColor: 'bg-orange-500'
  },
  {
    id: 'reporting' as const,
    title: 'Reporting & Insights',
    description: 'Hospital KPIs, natural-language operational & financial queries, executive summaries, department trends and PDF exports.',
    highlights: ['Natural-language hospital queries', 'Executive summary & trends', 'Exportable executive PDF report'],
    icon: BarChart3,
    cardBg: 'bg-indigo-50/70 border-indigo-200 hover:border-indigo-400',
    iconBg: 'bg-indigo-600 text-white',
    titleColor: 'text-indigo-950',
    actionColor: 'text-indigo-700',
    dotColor: 'bg-indigo-500'
  },
  {
    id: 'formulary' as const,
    title: 'Formulary Knowledge',
    description: 'Approved hospital drug reference with instant search across generics, Pakistani brands, compositions, indications and safety warnings.',
    highlights: ['Generic & Pakistani brand lookup', 'Drug composition & classification', 'Clinical indications & safety notes'],
    icon: BookOpen,
    cardBg: 'bg-cyan-50/70 border-cyan-200 hover:border-cyan-400',
    iconBg: 'bg-cyan-600 text-white',
    titleColor: 'text-cyan-950',
    actionColor: 'text-cyan-700',
    dotColor: 'bg-cyan-500'
  }
];

const AUTOMATION_LABELS: Record<Exclude<AutomationSection, null>, string> = {
  communications: 'Patient Communications',
  'pharmacy-alerts': 'Pharmacy Alerts',
  billing: 'Billing & Payments',
  reports: 'Automated Reports'
};

const INTELLIGENCE_LABELS: Record<Exclude<IntelligenceSection, null>, string> = {
  inventory: 'Inventory Intelligence',
  reporting: 'Reporting & Insights',
  formulary: 'Formulary Knowledge'
};

export function AiCenterWorkspace() {
  const [primaryTab, setPrimaryTab] = useState<PrimaryTab>('automations');
  const [activeAutomation, setActiveAutomation] = useState<AutomationSection>(null);
  const [activeIntelligence, setActiveIntelligence] = useState<IntelligenceSection>(null);

  const openAssistant = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('hope:open-ai-assistant'));
    }
  };

  const handleSelectPrimaryTab = (tab: PrimaryTab) => {
    setPrimaryTab(tab);
    setActiveAutomation(null);
    setActiveIntelligence(null);
  };

  return (
    <div className="space-y-5 pb-16">
      {/* Main Module Navigation Bar */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-[#263548]">AI &amp; Automation</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a workspace below to manage automated hospital workflows or open AI-assisted clinical and operational tools.
            </p>
          </div>

          <button
            type="button"
            onClick={openAssistant}
            className="self-start sm:self-center shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#2457A7] bg-[#2457A7] text-white hover:bg-[#1d4685] text-xs font-semibold transition"
          >
            <Bot className="w-4 h-4" />
            Ask AI Assistant
          </button>
        </div>

        {/* Two Main Tabs */}
        <div className="px-5 flex items-center gap-6 bg-slate-50/80 overflow-x-auto">
          <button
            type="button"
            onClick={() => handleSelectPrimaryTab('automations')}
            className={`py-3 text-xs font-semibold border-b-2 inline-flex items-center gap-2 whitespace-nowrap transition ${
              primaryTab === 'automations'
                ? 'border-[#2457A7] text-[#2457A7]'
                : 'border-transparent text-slate-600 hover:text-[#263548]'
            }`}
          >
            <Workflow className="w-4 h-4" />
            Automations
            <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
              4
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectPrimaryTab('intelligence')}
            className={`py-3 text-xs font-semibold border-b-2 inline-flex items-center gap-2 whitespace-nowrap transition ${
              primaryTab === 'intelligence'
                ? 'border-[#2457A7] text-[#2457A7]'
                : 'border-transparent text-slate-600 hover:text-[#263548]'
            }`}
          >
            <Brain className="w-4 h-4" />
            AI Intelligence
            <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800">
              3
            </span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: AUTOMATIONS                                                */}
      {/* ================================================================= */}
      {primaryTab === 'automations' && activeAutomation === null && (
        <div className="space-y-4">
          <div className="px-1">
            <h3 className="text-sm font-bold text-[#263548]">Automation Modules</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose an automation category to open its dedicated workflow controls, alerts, and delivery logs.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {AUTOMATION_CARDS.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => setActiveAutomation(card.id)}
                className={`text-left rounded-lg border p-5 transition flex flex-col justify-between gap-4 ${card.cardBg}`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${card.iconBg}`}>
                        <card.icon className="w-4 h-4" />
                      </div>
                      <h4 className={`text-sm font-bold ${card.titleColor}`}>{card.title}</h4>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white/90 text-slate-600 border border-slate-200">
                      Simulated
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">
                    {card.description}
                  </p>

                  <ul className="space-y-1 pt-1">
                    {card.highlights.map((item) => (
                      <li key={item} className="text-xs text-slate-600 flex items-center gap-2">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${card.dotColor}`} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={`pt-3 border-t border-slate-200/70 flex items-center justify-between text-xs font-semibold ${card.actionColor}`}>
                  <span>Open {card.title}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Dedicated Automation Subsection Screen */}
      {primaryTab === 'automations' && activeAutomation !== null && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-4 py-2.5">
            <button
              type="button"
              onClick={() => setActiveAutomation(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2457A7] hover:text-[#1d4685] px-2 py-1 rounded hover:bg-[#EAF2FB] transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Automations
            </button>
            <div className="text-xs text-slate-500">
              <span>Automations</span>
              <span className="mx-1.5">/</span>
              <span className="font-semibold text-[#263548]">{AUTOMATION_LABELS[activeAutomation]}</span>
            </div>
          </div>

          {activeAutomation === 'communications' && <PatientCommunicationWorkspace />}
          {activeAutomation === 'pharmacy-alerts' && <PharmacyAlertsScreen />}
          {activeAutomation === 'billing' && <BillingAutomationsScreen />}
          {activeAutomation === 'reports' && <AutomatedReportsScreen />}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: AI INTELLIGENCE                                            */}
      {/* ================================================================= */}
      {primaryTab === 'intelligence' && activeIntelligence === null && (
        <div className="space-y-4">
          <div className="px-1">
            <h3 className="text-sm font-bold text-[#263548]">AI Intelligence Modules</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose an analytical workspace to open its dedicated forecasting, executive reporting, or clinical formulary tools.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {INTELLIGENCE_CARDS.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => setActiveIntelligence(card.id)}
                className={`text-left rounded-lg border p-5 transition flex flex-col justify-between gap-4 ${card.cardBg}`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${card.iconBg}`}>
                        <card.icon className="w-4 h-4" />
                      </div>
                      <h4 className={`text-sm font-bold ${card.titleColor}`}>{card.title}</h4>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">
                    {card.description}
                  </p>

                  <ul className="space-y-1 pt-1">
                    {card.highlights.map((item) => (
                      <li key={item} className="text-xs text-slate-600 flex items-center gap-2">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${card.dotColor}`} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={`pt-3 border-t border-slate-200/70 flex items-center justify-between text-xs font-semibold ${card.actionColor}`}>
                  <span>Open {card.title}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Dedicated AI Intelligence Subsection Screen */}
      {primaryTab === 'intelligence' && activeIntelligence !== null && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-4 py-2.5">
            <button
              type="button"
              onClick={() => setActiveIntelligence(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2457A7] hover:text-[#1d4685] px-2 py-1 rounded hover:bg-[#EAF2FB] transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to AI Intelligence
            </button>
            <div className="text-xs text-slate-500">
              <span>AI Intelligence</span>
              <span className="mx-1.5">/</span>
              <span className="font-semibold text-[#263548]">{INTELLIGENCE_LABELS[activeIntelligence]}</span>
            </div>
          </div>

          {activeIntelligence === 'inventory' && <InventoryIntelligencePanel />}
          {activeIntelligence === 'reporting' && <AiReportingPanel />}
          {activeIntelligence === 'formulary' && <FormularyKnowledgeScreen />}
        </div>
      )}
    </div>
  );
}
