import React, { useState } from 'react';
import { Copy, FolderOpen, MessageCircle, Search, Trash2 } from 'lucide-react';
import { HealthReport, formatDateBR } from '../types/report';

interface ReportHistoryProps {
  reports: HealthReport[];
  activeId: string;
  onLoadReport: (report: HealthReport) => void;
  onShareWhatsApp: (report: HealthReport) => void;
  onDuplicateForToday: (report: HealthReport) => void;
  onDeleteReport: (id: string) => void;
}

export const ReportHistory: React.FC<ReportHistoryProps> = ({
  reports,
  activeId,
  onLoadReport,
  onShareWhatsApp,
  onDuplicateForToday,
  onDeleteReport,
}) => {
  const [query, setQuery] = useState('');

  const filtered = reports.filter((r) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      r.activity.toLowerCase().includes(q) ||
      r.local.toLowerCase().includes(q) ||
      r.selectedType.toLowerCase().includes(q) ||
      r.responsible.toLowerCase().includes(q)
    );
  });

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h2 className="font-display text-base font-bold text-[#0F2942]">
            Relatórios Salvos no Aparelho
          </h2>
          <p className="text-xs text-slate-500">
            Reabra ou duplique informes anteriores para agilizar novos registros em campo.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar atividade ou local..."
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D63B8] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="font-display text-sm font-semibold text-slate-700">
            Nenhum relatório encontrado
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Salve o informe atual para consultá-lo ou reutilizá-lo aqui.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((item) => {
            const isCurrent = item.id === activeId;
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-4 transition-colors ${
                  isCurrent ? 'border-[#1D63B8] bg-blue-50/20' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#1D63B8]">
                      {item.selectedType}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatDateBR(item.date)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.photos.length}{' '}
                      {item.photos.length === 1 ? 'foto' : 'fotos'}
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-sm font-bold text-[#0F2942]">
                    {item.activity || 'Sem título'}
                  </h3>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-600">
                    {item.local}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Resp.: {item.responsible}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onShareWhatsApp(item)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#047857] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#065f46] whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onLoadReport(item)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0F2942] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#173a5e] whitespace-nowrap shrink-0"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    <span>Abrir</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDuplicateForToday(item)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Usar p/ Hoje</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteReport(item.id)}
                    aria-label="Excluir relatório"
                    className="ml-auto inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
