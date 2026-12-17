'use client';

import React, { useState } from 'react';
import {
  BarChart3,
  Download,
  Search,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X
} from 'lucide-react';
import { AiReportingService, type ReportDataOverrides } from '@/lib/ai-reporting-service';
import { generateAiInsightsPDF } from '@/lib/pdf-utils';
import { hospitalApi } from '@/lib/api';
import type { AiReportInsights } from '@/types/hospital';

export function AiReportingPanel() {
  const [queryInput, setQueryInput] = useState('');
  const [overrides, setOverrides] = useState<ReportDataOverrides>({});
  const [report, setReport] = useState<AiReportInsights>(() => AiReportingService.generateExecutiveReport());
  const [queryResult, setQueryResult] = useState<{ title: string; answer: string; relatedData?: any } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadLiveData = () => {
    Promise.allSettled([
      hospitalApi.patients(),
      hospitalApi.appointments(),
      hospitalApi.wards(),
      hospitalApi.invoices(),
      hospitalApi.dispensations(),
      hospitalApi.medicines(),
      hospitalApi.doctors()
    ]).then(([pts, apts, wrds, invs, disps, meds, docs]) => {
      const liveData: ReportDataOverrides = {
        patients: pts.status === 'fulfilled' ? pts.value : undefined,
        appointments: apts.status === 'fulfilled' ? apts.value : undefined,
        wards: wrds.status === 'fulfilled' ? wrds.value : undefined,
        invoices: invs.status === 'fulfilled' ? invs.value : undefined,
        dispensations: disps.status === 'fulfilled' ? disps.value : undefined,
        medicines: meds.status === 'fulfilled' ? meds.value : undefined,
        doctors: docs.status === 'fulfilled' ? docs.value : undefined
      };
      setOverrides(liveData);
      setReport(AiReportingService.generateExecutiveReport(undefined, liveData));
    }).catch(() => {});
  };

  React.useEffect(() => {
    loadLiveData();
  }, []);

  const sampleQueries = [
    'Prepare monthly hospital performance report',
    'Which department received highest patients?',
    'Financial and revenue collection status',
    'Inpatient bed occupancy and ICU capacity',
    'Doctor consultation volume breakdown'
  ];

  const handleRunQuery = (textToRun?: string) => {
    const q = (textToRun || queryInput).trim();
    if (!q) return;

    setIsLoading(true);
    setTimeout(() => {
      const res = AiReportingService.handleReportQuery(q, overrides);
      setQueryResult(res);
      setIsLoading(false);
    }, 350);
  };

  const handleExportPDF = () => {
    generateAiInsightsPDF(report);
  };

  const handleRefreshReport = () => {
    loadLiveData();
    setQueryResult(null);
  };

  return (
    <div className="space-y-4">
      {/* Indigo Accent Header */}
      <div className="bg-white border border-indigo-200 border-l-4 border-l-indigo-600 rounded-lg px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#263548]">Reporting &amp; Insights</h2>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200">
                Simulated AI Analysis
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Summarizes patient, appointment, ward, pharmacy, and billing records into executive briefings, natural-language answers, and exportable PDF reports.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
          <button
            type="button"
            onClick={handleRefreshReport}
            className="px-3 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded-md flex items-center gap-1.5 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportPDF}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-md flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Natural Language Query Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-[#263548]">Ask a Reporting Question</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Run quick operational or financial queries against current hospital records.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleRunQuery()}
              placeholder="e.g., Which department received highest patients? or Financial and revenue status"
              className="w-full text-xs bg-white border border-slate-300 rounded-md pl-9 pr-3 py-2 text-[#263548] focus:outline-none focus:ring-2 focus:ring-[#2457A7]/20 focus:border-[#2457A7]"
            />
          </div>
          <button
            type="button"
            onClick={() => handleRunQuery()}
            disabled={!queryInput.trim() || isLoading}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-md transition disabled:opacity-40 flex items-center justify-center gap-1.5"
          >
            {isLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
            Run Query
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[11px] font-medium text-slate-500 mr-1">Suggested:</span>
          {sampleQueries.map((prompt, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setQueryInput(prompt);
                handleRunQuery(prompt);
              }}
              className="text-[11px] font-medium px-2.5 py-1 bg-slate-50 hover:bg-[#EAF2FB] hover:text-[#2457A7] text-slate-600 rounded border border-slate-200 transition"
            >
              {prompt}
            </button>
          ))}
        </div>

        {queryResult && (
          <div className="mt-3 p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-xs font-semibold text-[#2457A7] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#2A9D8F]" />
                {queryResult.title}
              </span>
              <button
                type="button"
                onClick={() => setQueryResult(null)}
                className="text-slate-400 hover:text-slate-700 p-0.5"
                aria-label="Close query result"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-xs text-[#263548] leading-relaxed whitespace-pre-wrap font-sans">
              {queryResult.answer.split('**').map((part: string, idx: number) =>
                idx % 2 === 1 ? (
                  <strong key={idx} className="font-semibold text-[#2457A7]">
                    {part}
                  </strong>
                ) : (
                  part
                )
              )}
            </div>
          </div>
        )}
      </div>

      {/* Hospital Statistics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-3">
          <p className="text-[11px] font-medium text-slate-500">Patients</p>
          <p className="text-lg font-bold text-[#263548] mt-0.5">{report.kpis.totalPatients}</p>
          <p className="text-[10px] text-slate-400">Registered</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-3">
          <p className="text-[11px] font-medium text-slate-500">Appointments</p>
          <p className="text-lg font-bold text-[#263548] mt-0.5">{report.kpis.totalAppointments}</p>
          <p className="text-[10px] text-slate-400">Scheduled</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-3">
          <p className="text-[11px] font-medium text-slate-500">Bed Occupancy</p>
          <p className="text-lg font-bold text-[#2A9D8F] mt-0.5">{report.kpis.bedOccupancyRate}%</p>
          <p className="text-[10px] text-slate-400">Inpatient wards</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-3">
          <p className="text-[11px] font-medium text-slate-500">Gross Revenue</p>
          <p className="text-sm font-bold text-[#2457A7] mt-1">PKR {report.kpis.totalRevenueRupees.toLocaleString()}</p>
          <p className="text-[10px] text-slate-400">Billed invoices</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-3">
          <p className="text-[11px] font-medium text-slate-500">Receivables</p>
          <p className="text-sm font-bold text-amber-700 mt-1">PKR {report.kpis.unpaidRevenueRupees.toLocaleString()}</p>
          <p className="text-[10px] text-slate-400">Unpaid / pending</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-3">
          <p className="text-[11px] font-medium text-slate-500">Top Specialty</p>
          <p className="text-sm font-bold text-[#263548] mt-1 truncate" title={report.kpis.topDepartment}>
            {report.kpis.topDepartment}
          </p>
          <p className="text-[10px] text-slate-400">Highest OPD share</p>
        </div>
      </div>

      {/* Executive Summary & Operational Trends */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
        <div className="pb-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div>
            <h3 className="text-sm font-semibold text-[#263548]">
              Executive Summary — {report.period}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Generated {new Date(report.generatedAt).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 leading-relaxed font-sans">
          {report.executiveSummary}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Department Share */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-[#263548] uppercase tracking-wide">
              Department Volume Distribution
            </h4>
            <div className="space-y-2.5">
              {report.departmentVolume.map((dept) => (
                <div key={dept.department} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{dept.department}</span>
                    <span className="text-slate-500">{dept.patientCount} patients ({dept.percentage}%)</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded"
                      style={{ width: `${Math.max(5, dept.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Operational Trends & Attention Items */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-[#263548] uppercase tracking-wide">
              Operational Trends
            </h4>
            <ul className="space-y-2">
              {report.observations.map((obs, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2A9D8F] mt-1.5 shrink-0" />
                  <span>{obs}</span>
                </li>
              ))}
            </ul>

            {report.areasRequiringAttention.length > 0 && (
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <p className="text-[11px] font-semibold text-amber-800 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Areas Requiring Attention
                </p>
                {report.areasRequiringAttention.map((area, idx) => (
                  <div key={idx} className="text-xs text-amber-900 bg-amber-50 border border-amber-200 px-3 py-2 rounded-md">
                    {area}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recommended Actions */}
        <div className="pt-4 border-t border-slate-200 space-y-2.5">
          <h4 className="text-xs font-semibold text-[#263548] uppercase tracking-wide">
            Recommended Operational Actions
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {report.recommendedActions.map((rec, i) => (
              <div
                key={i}
                className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 flex items-start gap-2.5"
              >
                <span className="w-5 h-5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center font-semibold text-[11px] shrink-0">
                  {i + 1}
                </span>
                <span>{rec}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
