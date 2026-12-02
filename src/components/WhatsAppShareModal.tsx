import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import { HealthReport, formatDateBR } from '../types/report';
import {
  formatReportAsWhatsAppText,
  renderReportToBlob,
} from '../utils/renderReportCanvas';
import { encodeReportToShareUrl } from '../utils/shareLink';

interface WhatsAppShareModalProps {
  report: HealthReport;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export const WhatsAppShareModal: React.FC<WhatsAppShareModalProps> = ({
  report,
  onClose,
  onNotify,
}) => {
  const [groupNote, setGroupNote] = useState('');
  const [includeLink, setIncludeLink] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const formattedText = useMemo(() => {
    const base = formatReportAsWhatsAppText(report);
    const note = groupNote.trim();
    const withNote = note ? `${note}\n\n${base}` : base;
    if (includeLink) {
      return `${withNote}\n\n🔗 Abrir informe: ${encodeReportToShareUrl(report)}`;
    }
    return withNote;
  }, [report, groupNote, includeLink]);

  const whatsappDirectUrl = useMemo(() => {
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(formattedText)}`;
  }, [formattedText]);

  const triggerPngDownload = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const safeDate = formatDateBR(report.date).replace(/\//g, '-') || 'hoje';
    const link = document.createElement('a');
    link.href = url;
    link.download = `saude-em-acao-${safeDate}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(formattedText);
      setCopied(true);
      onNotify('Texto formatado copiado para colar no grupo do WhatsApp.');
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      onNotify('Não foi possível copiar automaticamente.');
    }
  };

  const handleShareImageAndText = async () => {
    setIsGenerating(true);
    try {
      const blob = await renderReportToBlob(report);
      const safeDate = formatDateBR(report.date).replace(/\//g, '-') || 'hoje';
      const file = new File([blob], `saude-em-acao-${safeDate}.png`, {
        type: 'image/png',
      });

      if (
        typeof navigator !== 'undefined' &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: `${report.programTitle} — ${report.activity}`,
          text: formattedText,
          files: [file],
        });
        onNotify('Informe enviado para compartilhamento.');
        onClose();
      } else {
        triggerPngDownload(blob);
        try {
          await navigator.clipboard.writeText(formattedText);
          onNotify('Imagem PNG baixada e texto copiado! Anexe no grupo do WhatsApp.');
        } catch {
          onNotify('Imagem PNG baixada! Anexe no grupo do WhatsApp.');
        }
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        onNotify('Erro ao preparar imagem para compartilhamento.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadAndCopyBundle = async () => {
    setIsGenerating(true);
    try {
      const blob = await renderReportToBlob(report);
      triggerPngDownload(blob);
      try {
        await navigator.clipboard.writeText(formattedText);
        setCopied(true);
        onNotify('PNG baixado e texto copiado para o WhatsApp Web.');
      } catch {
        onNotify('PNG baixado com sucesso.');
      }
    } catch {
      onNotify('Não foi possível gerar a imagem PNG.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="whatsapp-modal-title"
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-3xl border border-slate-200 bg-white shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="mx-auto my-2.5 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2
              id="whatsapp-modal-title"
              className="font-display text-base font-bold text-[#0F2942]"
            >
              Divulgar Informe no WhatsApp
            </h2>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {report.activity || 'Informe sem título'} · {formatDateBR(report.date)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[75vh] space-y-4 overflow-y-auto px-5 py-4">
          <div>
            <label
              htmlFor="whatsapp-group-note"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Chamada opcional para o grupo (antes do relatório)
            </label>
            <input
              id="whatsapp-group-note"
              type="text"
              value={groupNote}
              onChange={(e) => setGroupNote(e.target.value)}
              placeholder="Ex.: Bom dia equipe! Segue o informe de hoje do canteiro:"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D63B8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={includeLink}
              onChange={(e) => setIncludeLink(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#1D63B8] focus:ring-[#1D63B8]"
            />
            <span>Incluir link direto para abrir este informe no aplicativo</span>
          </label>

          {/* Primary Actions */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleShareImageAndText}
              disabled={isGenerating}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#065f46] disabled:opacity-60"
            >
              <Share2 className="h-4 w-4" />
              <span>
                {isGenerating
                  ? 'Preparando cartão do informe...'
                  : 'Enviar Cartão (Imagem + Texto) no Celular'}
              </span>
            </button>

            <a
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#047857] bg-emerald-50 px-4 py-3 text-sm font-semibold text-[#065f46] transition-colors hover:bg-emerald-100"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Abrir Direto no WhatsApp (Escolher Grupo)</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleDownloadAndCopyBundle}
                disabled={isGenerating}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60"
              >
                <Download className="h-4 w-4 text-slate-600" />
                <span>Baixar PNG + Copiar</span>
              </button>

              <button
                type="button"
                onClick={handleCopyText}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-700" />
                    <span className="text-emerald-700">Texto Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-slate-600" />
                    <span>Copiar Somente Texto</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Preview of WhatsApp Text */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="mb-1.5 font-display text-[11px] font-bold tracking-wider text-slate-500">
              PRÉVIA DA MENSAGEM NO WHATSAPP
            </p>
            <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700">
              {formattedText}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
