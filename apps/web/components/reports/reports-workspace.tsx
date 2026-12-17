'use client';

import { useEffect, useState } from 'react';
import { invoices, patients } from '@/lib/mock-data';
import { IS_DEMO_MODE, hospitalApi } from '@/lib/api';
import { generatePatientReportPDF, generateInvoicePDF } from '@/lib/pdf-utils';
import { formatRupees } from '@/lib/utils';
import type { Patient, Invoice } from '@/types/hospital';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sparkles } from 'lucide-react';
import { AiReportingPanel } from './ai-reporting-panel';

export function ReportsWorkspace() {
  const [reportType, setReportType] = useState<'patient' | 'invoice' | 'ai'>('patient');
  const [searchTerm, setSearchTerm] = useState('');
  const [savedPatients, setSavedPatients] = useState<Patient[]>(IS_DEMO_MODE ? patients : []);
  const [savedInvoices, setSavedInvoices] = useState<Invoice[]>(IS_DEMO_MODE ? invoices : []);

  useEffect(() => {
    let mounted = true;

    async function loadReportsData() {
      const [patientsData, invoicesData] = await Promise.all([
        hospitalApi.patients(),
        hospitalApi.invoices()
      ]);

      if (!mounted) return;
      setSavedPatients(patientsData);
      setSavedInvoices(invoicesData);
    }

    loadReportsData().catch((error) => {
      console.error('Failed to load reports data', error);
    });

    return () => {
      mounted = false;
    };
  }, []);

  const patientReports = savedPatients.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.id.includes(searchTerm)
  );

  const invoiceReports = savedInvoices.filter((inv) =>
    inv.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inv.invoiceNo.includes(searchTerm) ||
    inv.patientId.includes(searchTerm)
  );

  const handleDownloadPatientReport = (patient: Patient) => {
    generatePatientReportPDF(patient);
  };

  const handleDownloadInvoiceReport = (invoice: Invoice) => {
    generateInvoicePDF(invoice);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-gray-300 bg-white p-6">
        <div className="mb-6">
          <div className="flex gap-4 mb-6 flex-wrap">
            <button
              onClick={() => {
                setReportType('patient');
                setSearchTerm('');
              }}
              className={`px-6 py-2 font-semibold rounded ${
                reportType === 'patient'
                  ? 'bg-[#2457A7] text-white'
                  : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
              }`}
            >
              Patient Reports
            </button>
            <button
              onClick={() => {
                setReportType('invoice');
                setSearchTerm('');
              }}
              className={`px-6 py-2 font-semibold rounded ${
                reportType === 'invoice'
                  ? 'bg-[#2457A7] text-white'
                  : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
              }`}
            >
              Invoice Reports
            </button>
            <button
              onClick={() => {
                setReportType('ai');
                setSearchTerm('');
              }}
              className={`px-6 py-2 font-semibold rounded flex items-center gap-1.5 ${
                reportType === 'ai'
                  ? 'bg-[#2457A7] text-white'
                  : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
              }`}
            >
              <Sparkles className="h-4 w-4 text-[#2A9D8F]" />
              AI Insights & Executive Summary
            </button>
          </div>

          {reportType !== 'ai' && (
            <div className="flex gap-4">
              <Input
                placeholder={
                  reportType === 'patient'
                    ? 'Search patient by name or ID...'
                    : 'Search invoice by patient name, invoice number, or ID...'
                }
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1"
              />
              <Button variant="outline" onClick={() => setSearchTerm('')}>Clear</Button>
            </div>
          )}
        </div>

        {reportType === 'ai' ? (
          <AiReportingPanel />
        ) : (
          <div className="overflow-x-auto">
            {reportType === 'patient' ? (
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-gray-300 bg-gray-50">
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">ID</th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Name</th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Age</th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Contact</th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Disease</th>
                    <th className="border border-gray-300 px-4 py-2 text-center text-sm font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {patientReports.map((patient) => (
                    <tr key={patient.id} className="border-b border-gray-300 hover:bg-gray-50">
                      <td className="border border-gray-300 px-4 py-2">{patient.id}</td>
                      <td className="border border-gray-300 px-4 py-2">{patient.name}</td>
                      <td className="border border-gray-300 px-4 py-2">{patient.age}</td>
                      <td className="border border-gray-300 px-4 py-2">{patient.contact}</td>
                      <td className="border border-gray-300 px-4 py-2">{patient.disease}</td>
                      <td className="border border-gray-300 px-4 py-2 text-center">
                        <Button
                          size="sm"
                          className="bg-[#2457A7] text-white hover:bg-[#1D4687]"
                          onClick={() => handleDownloadPatientReport(patient)}
                        >
                          Download PDF
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-gray-300 bg-gray-50">
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Invoice No</th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Patient</th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Date</th>
                    <th className="border border-gray-300 px-4 py-2 text-right text-sm font-semibold">Total</th>
                    <th className="border border-gray-300 px-4 py-2 text-center text-sm font-semibold">Status</th>
                    <th className="border border-gray-300 px-4 py-2 text-center text-sm font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {invoiceReports.map((invoice) => (
                    <tr key={invoice.id} className="border-b border-gray-300 hover:bg-gray-50">
                      <td className="border border-gray-300 px-4 py-2">{invoice.invoiceNo}</td>
                      <td className="border border-gray-300 px-4 py-2">{invoice.patientName}</td>
                      <td className="border border-gray-300 px-4 py-2">{invoice.date}</td>
                      <td className="border border-gray-300 px-4 py-2 text-right">
                        {formatRupees(invoice.total)}
                      </td>
                      <td className="border border-gray-300 px-4 py-2 text-center">
                        <span
                          className={`inline-block rounded px-2 py-1 text-xs font-semibold ${
                            invoice.status === 'PAID'
                              ? 'text-[#25845B] bg-[#EBF5F0]'
                              : invoice.status === 'UNPAID' || invoice.status === 'DRAFT'
                              ? 'text-[#D99A32] bg-[#FEF7ED]'
                              : 'text-[#718096] bg-[#F1F5F9]'
                          }`}
                        >
                          {invoice.status}
                        </span>
                      </td>
                      <td className="border border-gray-300 px-4 py-2 text-center">
                        <Button
                          size="sm"
                          className="bg-[#2457A7] text-white hover:bg-[#1D4687]"
                          onClick={() => handleDownloadInvoiceReport(invoice)}
                        >
                          Download PDF
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
