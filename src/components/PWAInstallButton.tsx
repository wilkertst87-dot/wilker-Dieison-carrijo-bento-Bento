import React, { useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onOpenShortcutCreator?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  onOpenShortcutCreator,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#047857] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#065f46] whitespace-nowrap shrink-0"
      >
        <Smartphone className="h-3.5 w-3.5" />
        <span>Instalar App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#047857] bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-[#065f46] transition-colors hover:bg-emerald-100 whitespace-nowrap shrink-0"
        >
          <Smartphone className="h-3.5 w-3.5" />
          <span>Instalar</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={`${import.meta.env.BASE_URL}pwa-192x192.png`}
                    alt="Ícone Enfermagem do Trabalho"
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-xl border border-slate-200 object-cover"
                  />
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0F2942]">
                      Instalar no iPhone / iPad
                    </h3>
                    <p className="text-xs text-slate-500">Saúde SST</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fechar"
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2 text-xs leading-relaxed text-slate-700">
                <li>
                  1. Toque no ícone de <strong>Compartilhar</strong> na barra do Safari.
                </li>
                <li>
                  2. Role para baixo e toque em <strong>Adicionar à Tela de Início</strong>.
                </li>
                <li>
                  3. Confirme em <strong>Adicionar</strong> para fixar o ícone na tela do celular.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 min-h-[42px] w-full rounded-xl bg-[#0F2942] py-2 text-xs font-semibold text-white hover:bg-[#173a5e]"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
