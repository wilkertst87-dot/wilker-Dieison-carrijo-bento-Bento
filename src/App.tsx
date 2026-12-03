import React, { useEffect, useState } from 'react';
import {
  BookmarkCheck,
  Copy,
  Download,
  FilePlus2,
  FileText,
  History,
  Link2,
  MessageCircle,
  PenLine,
  Printer,
  WifiOff,
} from 'lucide-react';
import {
  HealthReport,
  createDefaultReport,
  formatDateBR,
} from './types/report';
import {
  formatReportAsWhatsAppText,
  renderReportToBlob,
} from './utils/renderReportCanvas';
import { renderReportToPdfBlob } from './utils/renderReportPdf';
import { parseInitialUrlState } from './utils/shareLink';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { ReportForm } from './components/ReportForm';
import { ReportPreviewCard } from './components/ReportPreviewCard';
import { ReportHistory } from './components/ReportHistory';
import { WhatsAppShareModal } from './components/WhatsAppShareModal';
import { DirectLinkModal } from './components/DirectLinkModal';
import { PWAInstallButton } from './components/PWAInstallButton';

type MobileTab = 'editor' | 'preview' | 'history';
type DesktopView = 'workspace' | 'history';

const STORAGE_ACTIVE_KEY = 'saude_em_acao_active_report_v1';
const STORAGE_HISTORY_KEY = 'saude_em_acao_history_v1';

function loadInitialReport(): HealthReport {
  try {
    const raw = localStorage.getItem(STORAGE_ACTIVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as HealthReport;
      if (parsed && typeof parsed === 'object' && parsed.selectedType) {
        return parsed;
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return createDefaultReport();
}

function loadInitialHistory(): HealthReport[] {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore corrupted storage
  }
  return [createDefaultReport()];
}

export default function App() {
  const [initialUrlState] = useState(() => parseInitialUrlState());
  const [report, setReport] = useState<HealthReport>(
    () => initialUrlState.sharedReport ?? loadInitialReport()
  );
  const [history, setHistory] = useState<HealthReport[]>(loadInitialHistory);
  const [mobileTab, setMobileTab] = useState<MobileTab>(() =>
    initialUrlState.requestedScreen === 'informe' ? 'preview' : 'editor'
  );
  const [desktopView, setDesktopView] = useState<DesktopView>('workspace');
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [shareTargetReport, setShareTargetReport] = useState<HealthReport | null>(null);
  const [showDirectLinkModal, setShowDirectLinkModal] = useState(false);
  const [dismissInstallBanner, setDismissInstallBanner] = useState(false);
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_KEY, JSON.stringify(report));
    } catch {
      // Storage quota full if too many huge photos; fail silently
    }
  }, [report]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Storage quota safeguard
    }
  }, [history]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleSaveToHistory = () => {
    const snapshot: HealthReport = {
      ...report,
      id:
        report.id === 'report-default-e134'
          ? `report-${Date.now()}`
          : report.id,
      updatedAt: new Date().toISOString(),
    };
    setReport(snapshot);
    setHistory((prev) => {
      const exists = prev.some((item) => item.id === snapshot.id);
      if (exists) {
        return prev.map((item) => (item.id === snapshot.id ? snapshot : item));
      }
      return [snapshot, ...prev];
    });
    showToast('Relatório salvo no histórico do aparelho.');
  };

  const handleNewReport = () => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const fresh: HealthReport = {
      ...report,
      id: `report-${Date.now()}`,
      date: todayIso,
      activity: '',
      headlineTitle: '',
      description: '',
      photos: [],
      updatedAt: new Date().toISOString(),
    };
    setReport(fresh);
    setDesktopView('workspace');
    setMobileTab('editor');
    showToast('Novo informe iniciado mantendo dados da obra.');
  };

  const handleResetToDefault = () => {
    setReport(createDefaultReport());
    showToast('Modelo padrão E134 restaurado.');
  };

  const handleDownloadPng = async () => {
    setIsExporting(true);
    try {
      const blob = await renderReportToBlob(report);
      const url = URL.createObjectURL(blob);
      const safeDate = formatDateBR(report.date).replace(/\//g, '-') || 'hoje';
      const link = document.createElement('a');
      link.href = url;
      link.download = `saude-em-acao-${safeDate}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Imagem PNG do informe baixada com sucesso.');
    } catch {
      showToast('Não foi possível gerar a imagem PNG.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadPdf = async () => {
    setIsExportingPdf(true);
    try {
      const { blob, filename } = await renderReportToPdfBlob(report);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('PDF do informe baixado com sucesso.');
    } catch {
      showToast('Não foi possível gerar o arquivo PDF.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleCopyWhatsAppText = async () => {
    const formatted = formatReportAsWhatsAppText(report);
    try {
      await navigator.clipboard.writeText(formatted);
      showToast('Texto formatado copiado para o WhatsApp.');
    } catch {
      showToast('Não foi possível copiar automaticamente neste navegador.');
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const handleLoadFromHistory = (item: HealthReport) => {
    setReport(item);
    setDesktopView('workspace');
    setMobileTab('preview');
    showToast('Relatório carregado.');
  };

  const handleDuplicateForToday = (item: HealthReport) => {
    const todayIso = new Date().toISOString().slice(0, 10);
    setReport({
      ...item,
      id: `report-${Date.now()}`,
      date: todayIso,
      photos: [],
      updatedAt: new Date().toISOString(),
    });
    setDesktopView('workspace');
    setMobileTab('editor');
    showToast('Modelo duplicado para hoje. Adicione as novas fotos.');
  };

  const handleDeleteFromHistory = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    showToast('Relatório removido do histórico.');
  };

  const actionToolbar = (
    <div className="no-print grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
      <button
        type="button"
        onClick={() => setShareTargetReport(report)}
        className="col-span-2 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065f46] sm:col-span-1 sm:min-h-[44px] whitespace-nowrap shrink-0"
      >
        <MessageCircle className="h-4 w-4" />
        <span>Divulgar no WhatsApp</span>
      </button>

      <button
        type="button"
        onClick={handleDownloadPdf}
        disabled={isExportingPdf}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1D63B8] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#164f96] disabled:opacity-60 whitespace-nowrap shrink-0"
      >
        <FileText className="h-4 w-4" />
        <span>{isExportingPdf ? 'Gerando PDF...' : 'Baixar PDF'}</span>
      </button>

      <button
        type="button"
        onClick={handleDownloadPng}
        disabled={isExporting}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0F2942] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#173a5e] disabled:opacity-60 lg:hidden whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" />
        <span>{isExporting ? 'Gerando...' : 'Baixar PNG'}</span>
      </button>

      <button
        type="button"
        onClick={handleCopyWhatsAppText}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
      >
        <Copy className="h-4 w-4 text-slate-600" />
        <span>Copiar Texto</span>
      </button>

      <button
        type="button"
        onClick={handleSaveToHistory}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
      >
        <BookmarkCheck className="h-4 w-4 text-[#1D63B8]" />
        <span>Salvar</span>
      </button>

      <button
        type="button"
        onClick={handlePrintPdf}
        className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 sm:col-span-1 whitespace-nowrap shrink-0"
      >
        <Printer className="h-4 w-4 text-slate-600" />
        <span>Imprimir</span>
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100 pb-20 lg:pb-12">
      {/* Desktop Top Bar (3-zone contract) */}
      <header className="no-print hidden border-b border-slate-200 bg-white lg:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-3.5">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setDesktopView('workspace');
            }}
            className="flex items-center gap-3 font-display text-lg font-extrabold tracking-tight text-[#0F2942] whitespace-nowrap shrink-0"
          >
            <img
              src={`${import.meta.env.BASE_URL}pwa-192x192.png`}
              alt="Ícone Enfermagem do Trabalho"
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-lg border border-slate-200 object-cover"
            />
            <span>Saúde em Ação</span>
          </a>

          <nav
            aria-label="Navegação principal"
            className="flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => setDesktopView('workspace')}
              className={`py-1 transition-colors hover:text-[#0F2942] whitespace-nowrap shrink-0 ${
                desktopView === 'workspace'
                  ? 'font-semibold text-[#0F2942] underline decoration-[#1D63B8] decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Editor e Informe
            </button>
            <button
              type="button"
              onClick={() => setDesktopView('history')}
              className={`py-1 transition-colors hover:text-[#0F2942] whitespace-nowrap shrink-0 ${
                desktopView === 'history'
                  ? 'font-semibold text-[#0F2942] underline decoration-[#1D63B8] decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Histórico ({history.length})
            </button>
            <button
              type="button"
              onClick={handleNewReport}
              className="py-1 transition-colors hover:text-[#0F2942] whitespace-nowrap shrink-0"
            >
              Novo Informe
            </button>
            <button
              type="button"
              onClick={() => setShowDirectLinkModal(true)}
              className="py-1 transition-colors hover:text-[#0F2942] whitespace-nowrap shrink-0"
            >
              Link do App
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isExporting}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#173a5e] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              <span>{isExporting ? 'Gerando PNG...' : 'Baixar Imagem'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Static Top Header (non-sticky so sticky height stays <9%) */}
      <header className="no-print flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 lg:hidden">
        <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
          <img
            src={`${import.meta.env.BASE_URL}pwa-192x192.png`}
            alt="Ícone Enfermagem do Trabalho"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-lg border border-slate-200 object-cover"
          />
          <span className="font-display text-sm font-extrabold tracking-tight text-[#0F2942]">
            Saúde SST
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton onOpenShortcutCreator={() => setShowDirectLinkModal(true)} />
          <button
            type="button"
            onClick={() => setShowDirectLinkModal(true)}
            aria-label="Gerar link direto para Chrome e Shortcut Maker"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#1D63B8]/30 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-[#0F2942] whitespace-nowrap shrink-0"
          >
            <Link2 className="h-3.5 w-3.5 text-[#1D63B8]" />
            <span>Link</span>
          </button>
          <button
            type="button"
            onClick={handleNewReport}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            <span>Novo</span>
          </button>
        </div>
      </header>

      {!isOnline && (
        <div
          role="status"
          className="no-print flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-700" />
          <span>Modo offline — seus relatórios continuam salvos no aparelho.</span>
        </div>
      )}

      {initialUrlState.wantsInstall && !isInstalled && !dismissInstallBanner && (
        <div className="no-print mx-auto mt-3 max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1D63B8]/30 bg-white p-3.5 shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={`${import.meta.env.BASE_URL}pwa-192x192.png`}
                alt="Ícone Enfermagem do Trabalho"
                referrerPolicy="no-referrer"
                className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover"
              />
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[#0F2942]">
                  Instalar Saúde em Ação no Celular
                </p>
                <p className="text-xs text-slate-600">
                  {isIOS
                    ? 'Toque em Compartilhar no Safari e escolha Adicionar à Tela de Início.'
                    : 'Adicione o ícone na tela inicial para abrir direto sem navegador.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {isInstallable && (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await install();
                    if (ok) showToast('Aplicativo instalado na tela inicial!');
                  }}
                  className="min-h-[42px] rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065f46] whitespace-nowrap"
                >
                  Instalar Agora
                </button>
              )}
              <button
                type="button"
                onClick={() => setDismissInstallBanner(true)}
                className="min-h-[42px] rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 whitespace-nowrap"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-xl bg-[#0F2942] px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:py-8 print:max-w-none print:p-0">
        {/* Desktop View */}
        <div className="hidden lg:block print:block">
          {desktopView === 'history' ? (
            <ReportHistory
              reports={history}
              activeId={report.id}
              onLoadReport={handleLoadFromHistory}
              onShareWhatsApp={(item) => setShareTargetReport(item)}
              onDuplicateForToday={handleDuplicateForToday}
              onDeleteReport={handleDeleteFromHistory}
            />
          ) : (
            <div className="grid grid-cols-12 items-start gap-8 print:block">
              <div className="no-print col-span-5">
                <ReportForm
                  report={report}
                  onChange={setReport}
                  onResetToDefault={handleResetToDefault}
                />
              </div>

              <div className="col-span-7 space-y-4 print:col-span-12">
                <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5">
                  <div>
                    <h1 className="font-display text-sm font-bold text-[#0F2942]">
                      Pré-visualização do Informe
                    </h1>
                    <p className="text-xs text-slate-500">
                      Pronto para enviar no grupo da obra ou salvar em PDF
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <PWAInstallButton onOpenShortcutCreator={() => setShowDirectLinkModal(true)} />
                    {actionToolbar}
                  </div>
                </div>

                <ReportPreviewCard report={report} />
              </div>
            </div>
          )}
        </div>

        {/* Mobile View */}
        <div className="lg:hidden print:hidden">
          {mobileTab === 'editor' && (
            <div className="space-y-4">
              <ReportForm
                report={report}
                onChange={setReport}
                onResetToDefault={handleResetToDefault}
              />

              <div className="no-print pt-1">
                <button
                  type="button"
                  onClick={() => setMobileTab('preview')}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1D63B8] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-transform active:scale-[0.98]"
                >
                  <FileText className="h-4 w-4" />
                  <span>Gerar e Ver Informe Pronto</span>
                </button>
              </div>
            </div>
          )}

          {mobileTab === 'preview' && (
            <div className="space-y-4">
              <div className="no-print rounded-2xl border border-slate-200 bg-white p-3.5">
                {actionToolbar}
              </div>
              <ReportPreviewCard report={report} />
            </div>
          )}

          {mobileTab === 'history' && (
            <ReportHistory
              reports={history}
              activeId={report.id}
              onLoadReport={handleLoadFromHistory}
              onShareWhatsApp={(item) => setShareTargetReport(item)}
              onDuplicateForToday={handleDuplicateForToday}
              onDeleteReport={handleDeleteFromHistory}
            />
          )}
        </div>
      </main>

      {shareTargetReport && (
        <WhatsAppShareModal
          report={shareTargetReport}
          onClose={() => setShareTargetReport(null)}
          onNotify={showToast}
        />
      )}

      {showDirectLinkModal && (
        <DirectLinkModal
          onClose={() => setShowDirectLinkModal(false)}
          onNotify={showToast}
        />
      )}

      {/* Mobile Fixed Bottom Thumb Navigation (<= 8% of viewport height) */}
      <nav
        aria-label="Menu inferior"
        className="no-print fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div className="grid h-14 grid-cols-3">
          <button
            type="button"
            onClick={() => setMobileTab('editor')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              mobileTab === 'editor'
                ? 'text-[#1D63B8]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <PenLine className="h-5 w-5" />
            <span>Editar</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('preview')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              mobileTab === 'preview'
                ? 'text-[#1D63B8]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="h-5 w-5" />
            <span>Informe</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('history')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              mobileTab === 'history'
                ? 'text-[#1D63B8]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <History className="h-5 w-5" />
            <span>Histórico</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
