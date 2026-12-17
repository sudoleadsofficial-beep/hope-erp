'use client';

import React, { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { VERIFIED_MEDICINE_CATALOG, type CatalogItem } from '@/lib/ai-medicine-knowledge';

export function FormularyKnowledgeScreen() {
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogClassFilter, setCatalogClassFilter] = useState('ALL');

  const therapeuticClasses = useMemo(() => {
    const unique = Array.from(new Set(VERIFIED_MEDICINE_CATALOG.map((m) => m.therapeuticClass)));
    return unique.sort();
  }, []);

  const filteredCatalog = useMemo(() => {
    return VERIFIED_MEDICINE_CATALOG.filter((med: CatalogItem) => {
      if (catalogClassFilter !== 'ALL' && med.therapeuticClass !== catalogClassFilter) {
        return false;
      }
      if (!catalogSearch.trim()) return true;
      const q = catalogSearch.toLowerCase();
      return (
        med.name.toLowerCase().includes(q) ||
        med.genericName.toLowerCase().includes(q) ||
        med.therapeuticClass.toLowerCase().includes(q) ||
        med.composition.toLowerCase().includes(q) ||
        med.brandsPakistan.some((b: string) => b.toLowerCase().includes(q)) ||
        med.indications.some((ind: string) => ind.toLowerCase().includes(q))
      );
    });
  }, [catalogSearch, catalogClassFilter]);

  return (
    <div className="space-y-5">
      {/* Cyan Accent Header */}
      <div className="bg-white border border-cyan-200 border-l-4 border-l-cyan-600 rounded-lg px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-cyan-50 border border-cyan-200 text-cyan-700 flex items-center justify-center shrink-0 mt-0.5">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#263548]">Formulary Knowledge</h2>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-cyan-50 text-cyan-800 border border-cyan-200">
                Clinical Reference
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Search approved hospital formulary entries to inspect generic names, Pakistani brand equivalents, compositions, indications, and safety contraindications.
            </p>
          </div>
        </div>
      </div>

      {/* Search & Classification Table Container */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by medicine, generic, brand, composition, or indication..."
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                className="text-xs pl-8 pr-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-600 text-[#263548] w-full"
              />
            </div>

            <select
              value={catalogClassFilter}
              onChange={(e) => setCatalogClassFilter(e.target.value)}
              className="text-xs px-3 py-2 bg-white border border-slate-300 rounded-md text-[#263548] focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-600"
              aria-label="Filter by therapeutic class"
            >
              <option value="ALL">All Classifications ({VERIFIED_MEDICINE_CATALOG.length})</option>
              {therapeuticClasses.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <span className="text-xs text-slate-500 whitespace-nowrap">
            Showing <strong className="text-cyan-800">{filteredCatalog.length}</strong> of{' '}
            <strong className="text-[#263548]">{VERIFIED_MEDICINE_CATALOG.length}</strong> entries
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-cyan-50/60 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Medicine &amp; Generic</th>
                <th className="py-3 px-3">Classification</th>
                <th className="py-3 px-3">Composition</th>
                <th className="py-3 px-3">Pakistani Brands</th>
                <th className="py-3 px-4">Indications &amp; Safety Warnings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredCatalog.map((med: CatalogItem) => (
                <tr key={med.id} className="hover:bg-cyan-50/20 align-top transition">
                  <td className="py-3.5 px-4 min-w-[180px]">
                    <div className="font-semibold text-cyan-800">{med.name}</div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{med.genericName}</div>
                    {med.containsParacetamol && (
                      <span className="inline-block mt-1.5 text-[10px] font-semibold px-2 py-0.5 rounded bg-cyan-50 text-cyan-800 border border-cyan-200">
                        Contains Paracetamol
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-slate-700 min-w-[140px]">{med.therapeuticClass}</td>
                  <td className="py-3.5 px-3 text-slate-700 min-w-[180px]">{med.composition}</td>
                  <td className="py-3.5 px-3 text-slate-700 min-w-[160px]">{med.brandsPakistan.join(', ')}</td>
                  <td className="py-3.5 px-4 min-w-[250px] space-y-2">
                    <div className="text-slate-700 leading-relaxed">
                      <span className="font-semibold text-slate-600">Indications: </span>
                      {med.indications.join(', ')}
                    </div>
                    <div className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5 leading-relaxed">
                      <span className="font-semibold">Safety: </span>
                      {med.contraindications}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredCatalog.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    No formulary medicines match your search criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
