import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ImageDown,
  Link2,
  MessageCircle,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  buildDirectAppUrl,
  getSavedPublicUrl,
  isDevPreviewOrigin,
  setSavedPublicUrl,
} from '../utils/shareLink';

interface DirectLinkModalProps {
  onClose: () => void;
  onNotify: (message: string) => void;
}

export const DirectLinkModal: React.FC<DirectLinkModalProps> = ({
  onClose,
  onNotify,
}) => {
  const [copied, setCopied] = useState(false);
  const [customPublicUrl, setCustomPublicUrl] = useState<string>(() => getSavedPublicUrl());
  const inDevPreview = isDevPreviewOrigin();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const cleanedCustomUrl = customPublicUrl.trim().replace(/\/+$/, '');
  const hasPublicLink =
    !inDevPreview || (cleanedCustomUrl.length > 0 && !cleanedCustomUrl.includes('ais-dev-'));

  const activeBaseUrl = useMemo(() => {
    if (cleanedCustomUrl) return cleanedCustomUrl;
    return typeof window !== 'undefined' ? window.location.origin : '';
  }, [cleanedCustomUrl]);

  const directLink = useMemo(
    () => (hasPublicLink ? buildDirectAppUrl(activeBaseUrl) : ''),
    [hasPublicLink, activeBaseUrl]
  );

  const handlePublicUrlChange = (value: string) => {
    setCustomPublicUrl(value);
    setSavedPublicUrl(value);
  };

  const handleCopy = async () => {
    if (!directLink) return;
    try {
      await navigator.clipboard.writeText(directLink);
      setCopied(true);
      onNotify('Link copiado! Cole no Chrome ou no Shortcut Maker.');
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      onNotify('Selecione o link e copie manualmente.');
    }
  };

  const handleDownloadIcon = () => {
    const link = document.createElement('a');
    link.href = `${import.meta.env.BASE_URL}pwa-512x512.png`;
    link.download = 'icone-enfermagem-do-trabalho.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify('Ícone baixado na galeria para usar no Shortcut Maker.');
  };

  const handleInstall = async () => {
    const ok = await install();
    if (ok) {
      onNotify('Aplicativo instalado na tela inicial!');
      onClose();
    }
  };

  const whatsappUrl = directLink
    ? `https://api.whatsapp.com/send?text=${encodeURIComponent(
        `Abra direto no Chrome o aplicativo Saúde em Ação:\n${directLink}`
      )}`
    : '#';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="direct-link-modal-title"
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-slate-200 bg-white shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto my-2.5 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden" />

        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={`${import.meta.env.BASE_URL}pwa-192x192.png`}
              alt="Ícone Enfermagem do Trabalho"
              referrerPolicy="no-referrer"
              className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover"
            />
            <div className="min-w-0">
              <h2
                id="direct-link-modal-title"
                className="flex items-center gap-1.5 font-display text-base font-bold text-[#0F2942]"
              >
                <Link2 className="h-4 w-4 shrink-0 text-[#1D63B8]" />
                <span className="truncate">Link Direto p/ Chrome e Shortcut Maker</span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Abre direto no aplicativo, sem passar pelo Google AI
              </p>
            </div>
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

        <div className="space-y-4 px-5 py-5">
          {!hasPublicLink && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
              <p className="font-display font-bold">
                Como gerar seu link próprio em 2 passos simples:
              </p>
              <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                <li>
                  No topo desta tela do Google AI Studio, clique em <strong>Publish</strong> (ou salve no <strong>GitHub</strong> e publique grátis na <strong>Vercel</strong>).
                </li>
                <li>
                  Cole o link gerado abaixo para copiar e usar no <strong>Chrome</strong> ou no <strong>Shortcut Maker</strong>.
                </li>
              </ol>
            </div>
          )}

          {inDevPreview && (
            <div>
              <label
                htmlFor="custom-public-url"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Cole aqui o link público publicado
              </label>
              <input
                id="custom-public-url"
                type="url"
                value={customPublicUrl}
                onChange={(e) => handlePublicUrlChange(e.target.value)}
                placeholder="https://seu-app.vercel.app ou https://...run.app"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-base text-slate-800 placeholder:text-slate-400 focus:border-[#1D63B8] focus:outline-none focus:ring-2 focus:ring-blue-100 sm:text-xs"
              />
            </div>
          )}

          {hasPublicLink && (
            <div className="rounded-xl border border-[#1D63B8]/30 bg-blue-50/40 p-4">
              <p className="font-display text-xs font-bold text-[#0F2942]">
                Link Direto (Cole no Chrome ou Shortcut Maker)
              </p>
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={directLink}
                  onFocus={(e) => e.target.select()}
                  className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs text-slate-800"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#1D63B8] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#174f96] whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleDownloadIcon}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              <ImageDown className="h-4 w-4 text-[#1D63B8]" />
              <span>Baixar Ícone p/ Shortcut Maker</span>
            </button>

            {hasPublicLink ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#047857] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065f46]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Enviar no WhatsApp</span>
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex min-h-[44px] cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-500"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Enviar no WhatsApp</span>
              </button>
            )}
          </div>

          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={handleInstall}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F2942] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#173a5e]"
            >
              <Smartphone className="h-4 w-4" />
              <span>Instalar Ícone Direto no Celular</span>
            </button>
          )}

          {!isInstalled && isIOS && (
            <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
              No iPhone (Safari): toque em <strong>Compartilhar</strong> →{' '}
              <strong>Adicionar à Tela de Início</strong>.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
