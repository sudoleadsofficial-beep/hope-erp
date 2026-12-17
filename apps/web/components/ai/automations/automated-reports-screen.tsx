'use client';

import React, { useEffect, useState } from 'react';
import { CalendarClock, Download, Play, CheckCircle2, FileText } from 'lucide-react';
import { AiReportingService, type ReportDataOverrides } from '@/lib/ai-reporting-service';
import { generateAiInsightsPDF } from '@/lib/pdf-utils';
import { hospitalApi } from '@/lib/api';

type ScheduledReportConfig = {
  id: string;
  name: string;
  cadence: string;
  dataSource: string;
  recipients: string;
  enabled: boolean;
  nextRun: string;
};

type ReportExecutionRecord = {
  id: string;
  executedAt: string;
  reportName: string;
  format: string;
  recipients: string;
  status: 'Completed (Simulated)';
};

export function AutomatedReportsScreen() {
  const [overrides, setOverrides] = useState<ReportDataOverrides>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [schedules, setSchedules] = useState<ScheduledReportConfig[]>([
    {
      id: 'sr-daily',
      name: 'Daily Operations Digest',
      cadence: 'Daily at 08:00 AM',
      dataSource: 'OPD appointments, ward occupancy & ER admissions',
      recipients: 'Medical Superintendent, Administration',
      enabled: true,
      nextRun: 'Tomorrow, 08:00 AM'
    },
    {
      id: 'sr-weekly',
      name: 'Financial & Stock Report',
      cadence: 'Every Monday at 09:00 AM',
      dataSource: 'Billed revenue, receivables & pharmacy stock velocity',
      recipients: 'Finance Lead, Chief Pharmacist',
      enabled: true,
      nextRun: 'Next Monday, 09:00 AM'
    },
    {
      id: 'sr-monthly',
      name: 'Monthly Executive Performance Briefing',
      cadence: '1st of every month at 08:30 AM',
      dataSource: 'Department volume, occupancy trends & revenue totals',
      recipients: 'Hospital Executive Board',
      enabled: true,
      nextRun: '1st of Next Month, 08:30 AM'
    }
  ]);

  const [executions, setExecutions] = useState<ReportExecutionRecord[]>([
    {
      id: 'ex-1',
      executedAt: 'Today, 08:00 AM',
      reportName: 'Daily Operations Digest',
      format: 'Executive PDF',
      recipients: 'Medical Superintendent, Administration',
      status: 'Completed (Simulated)'
    },
    {
      id: 'ex-2',
      executedAt: 'Monday, 09:00 AM',
      reportName: 'Financial & Stock Report',
      format: 'Executive PDF',
      recipients: 'Finance Lead, Chief Pharmacist',
      status: 'Completed (Simulated)'
    }
  ]);

  useEffect(() => {
    Promise.allSettled([
      hospitalApi.patients(),
      hospitalApi.appointments(),
      hospitalApi.wards(),
      hospitalApi.invoices(),
      hospitalApi.dispensations(),
      hospitalApi.medicines(),
      hospitalApi.doctors()
    ])
      .then(([pts, apts, wrds, invs, disps, meds, docs]) => {
        setOverrides({
          patients: pts.status === 'fulfilled' ? pts.value : undefined,
          appointments: apts.status === 'fulfilled' ? apts.value : undefined,
          wards: wrds.status === 'fulfilled' ? wrds.value : undefined,
          invoices: invs.status === 'fulfilled' ? invs.value : undefined,
          dispensations: disps.status === 'fulfilled' ? disps.value : undefined,
          medicines: meds.status === 'fulfilled' ? meds.value : undefined,
          doctors: docs.status === 'fulfilled' ? docs.value : undefined
        });
      })
      .catch(() => {});
  }, []);

  const handleToggleSchedule = (id: string) => {
    setSchedules((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
    );
  };

  const handleRunReport = (schedule: ScheduledReportConfig, downloadPdf = false) => {
    const report = AiReportingService.generateExecutiveReport(schedule.name, overrides);
    if (downloadPdf) {
      generateAiInsightsPDF(report);
    }
    const record: ReportExecutionRecord = {
      id: `ex-${Date.now()}`,
      executedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      reportName: schedule.name,
      format: 'Executive PDF',
      recipients: schedule.recipients,
      status: 'Completed (Simulated)'
    };
    setExecutions((prev) => [record, ...prev]);
    setNotice(
      downloadPdf
        ? `Generated and downloaded PDF for "${schedule.name}".`
        : `Simulated scheduled execution completed for "${schedule.name}".`
    );
    setTimeout(() => setNotice(null), 4000);
  };

  const activeCount = schedules.filter((s) => s.enabled).length;

  return (
    <div className="space-y-5">
      {/* Purple Accent Header */}
      <div className="bg-white border border-purple-200 border-l-4 border-l-purple-600 rounded-lg px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center shrink-0 mt-0.5">
            <CalendarClock className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#263548]">Automated Reports</h2>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-purple-50 text-purple-800 border border-purple-200">
                Simulated Automation
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Schedules daily operations digests and financial/stock summaries from hospital records, with one-click simulated execution and PDF export.
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <div className="bg-purple-50 border border-purple-200 text-purple-900 text-xs px-4 py-2.5 rounded-lg flex items-center justify-between">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0" />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="text-purple-700 font-semibold">
            Dismiss
          </button>
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">Active Schedules</p>
          <p className="text-2xl font-bold text-purple-700 mt-1">{activeCount} / {schedules.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Automated report jobs</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">Execution Runs</p>
          <p className="text-2xl font-bold text-[#263548] mt-1">{executions.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Logged history</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">Next Scheduled Run</p>
          <p className="text-sm font-bold text-[#263548] mt-1.5">Tomorrow, 08:00 AM</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Daily Operations Digest</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500">Output Format</p>
          <p className="text-sm font-bold text-purple-700 mt-1.5 flex items-center gap-1">
            <FileText className="w-4 h-4" /> Executive PDF
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Ready for download</p>
        </div>
      </div>

      {/* Report Schedules Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#263548]">Scheduled Reports</h3>
          <p className="text-xs text-slate-500 mt-0.5">Configure report schedules, trigger immediate simulated runs, or export a PDF snapshot.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Report</th>
                <th className="py-2.5 px-3">Schedule</th>
                <th className="py-2.5 px-3">Recipients</th>
                <th className="py-2.5 px-3 text-center">State</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {schedules.map((sch) => (
                <tr key={sch.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#263548]">{sch.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{sch.dataSource}</div>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <div className="font-medium text-slate-700">{sch.cadence}</div>
                    <div className="text-[11px] text-slate-400">Next: {sch.enabled ? sch.nextRun : 'Paused'}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">{sch.recipients}</td>
                  <td className="py-3 px-3 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleToggleSchedule(sch.id)}
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded border transition ${
                        sch.enabled
                          ? 'bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100'
                          : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {sch.enabled ? 'Active' : 'Paused'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleRunReport(sch, false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-purple-300 bg-purple-50 text-purple-800 hover:bg-purple-600 hover:text-white text-[11px] font-semibold transition"
                      >
                        <Play className="w-3 h-3" />
                        Run Now
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRunReport(sch, true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-[11px] font-medium transition"
                      >
                        <Download className="w-3 h-3" />
                        PDF
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Execution History */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#263548]">Execution History</h3>
          <p className="text-xs text-slate-500 mt-0.5">Log of completed scheduled and manual report generations.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Executed</th>
                <th className="py-2.5 px-3">Report</th>
                <th className="py-2.5 px-3">Format</th>
                <th className="py-2.5 px-3">Recipients</th>
                <th className="py-2.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {executions.map((ex) => (
                <tr key={ex.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">{ex.executedAt}</td>
                  <td className="py-2.5 px-3 font-semibold text-[#263548]">{ex.reportName}</td>
                  <td className="py-2.5 px-3 text-slate-600">{ex.format}</td>
                  <td className="py-2.5 px-3 text-slate-600">{ex.recipients}</td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-purple-50 text-purple-800 border border-purple-200">
                      {ex.status}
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
