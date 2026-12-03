import React, { useState } from 'react';
import { Camera } from 'lucide-react';
import { HealthReport, REPORT_TYPES, formatDateBR } from '../types/report';

interface ReportPreviewCardProps {
  report: HealthReport;
}

const PhotoTile: React.FC<{
  dataUrl: string;
  caption: string;
  aspectClass: string;
  index: number;
}> = ({ dataUrl, caption, aspectClass, index }) => {
  const [failed, setFailed] = useState(false);

  return (
    <figure className="flex break-inside-avoid flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className={`relative w-full overflow-hidden bg-slate-100 ${aspectClass}`}>
        {!failed ? (
          <img
            src={dataUrl}
            alt={caption || `Registro fotográfico ${index + 1} da ação em campo`}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-100 p-4 text-center text-slate-500">
            <Camera className="h-6 w-6 text-slate-400" />
            <span className="text-xs font-medium">Imagem indisponível</span>
          </div>
        )}
      </div>
      {caption.trim() && (
        <figcaption className="border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-xs font-medium leading-snug text-slate-700">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};

const CSS_LOGO_SRC = `${import.meta.env.BASE_URL}assets/aistudio/WhatsApp_Image_2026-04-13_at_17.02.26_173b9435.jpeg`;

export const ReportPreviewCard: React.FC<ReportPreviewCardProps> = ({ report }) => {
  const photoCount = report.photos.length;
  const [logoFailed, setLogoFailed] = useState(false);
  const hasDescription = report.description.trim().length > 0;
  const hasClosing = report.closingPhrase.trim().length > 0;

  return (
    <article
      aria-label="Pré-visualização do informe oficial"
      className="print-only-container w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm print:rounded-none print:border-0 print:shadow-none"
    >
      {/* Top Institutional Banner */}
      <header className="border-t-[6px] border-[#1D63B8] bg-[#0F2942] px-5 py-5 text-white sm:px-7 sm:py-6">
        <div className="flex flex-col-reverse items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="font-mono text-xs font-semibold tracking-wider text-blue-200 tabular-nums sm:text-[13px]">
              PROJETO: {report.project || '—'}
            </p>
            <p className="font-display text-lg font-extrabold tracking-tight text-white sm:text-xl">
              EPS: {report.eps || '—'}
            </p>
            <p className="text-sm leading-snug text-slate-100">
              <span className="font-semibold text-blue-200">OBRA: </span>
              {report.workSite || '—'}
            </p>
          </div>

          {/* CSS Construtora Logo Badge */}
          <div className="flex shrink-0 items-center justify-center rounded-xl bg-white px-4 py-2.5 shadow-sm ring-1 ring-white/20">
            {!logoFailed ? (
              <img
                src={CSS_LOGO_SRC}
                alt="Logo CSS Construtora S/A"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="h-10 w-auto object-contain sm:h-12"
              />
            ) : (
              <span className="font-display text-base font-extrabold tracking-tight text-[#0F2942]">
                CSS
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Program Title Strip */}
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-7 sm:py-5">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#0F2942] sm:text-3xl">
          {report.programTitle || 'SAÚDE EM AÇÃO'}
        </h2>
        <p className="mt-1 font-display text-xs font-bold tracking-wide text-[#1D63B8] sm:text-sm">
          {report.reportSubtitle || 'REPORTE DE AÇÕES & TREINAMENTO – 2026*'}
        </p>
      </div>

      {/* Main Report Body */}
      <div className="space-y-5 px-5 py-5 sm:space-y-6 sm:px-7 sm:py-6">
        {/* Type Selection Grid */}
        <section aria-label="Tipo de ação">
          <p className="mb-2.5 font-display text-xs font-bold tracking-wider text-slate-500">
            TIPO DE AÇÃO
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {REPORT_TYPES.map((typeOption) => {
              const checked = report.selectedType === typeOption;
              return (
                <div
                  key={typeOption}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs sm:text-sm ${
                    checked
                      ? 'border-[#1D63B8] bg-blue-50/70 font-bold text-[#0F2942]'
                      : 'border-slate-200 bg-white font-medium text-slate-500'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border font-display text-[11px] font-extrabold ${
                      checked
                        ? 'border-[#1D63B8] bg-[#1D63B8] text-white'
                        : 'border-slate-300 bg-white text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    X
                  </span>
                  <span className="leading-snug">{typeOption}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Local, Atividade & Data */}
        <section
          aria-label="Dados da atividade"
          className="grid grid-cols-1 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/80 sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        >
          <div className="px-4 py-3 sm:col-span-3 sm:border-b sm:border-slate-200">
            <span className="block font-display text-[11px] font-bold tracking-wider text-slate-500">
              LOCAL
            </span>
            <span className="mt-0.5 block text-sm font-semibold text-slate-900">
              {report.local || '—'}
            </span>
          </div>
          <div className="px-4 py-3 sm:col-span-2">
            <span className="block font-display text-[11px] font-bold tracking-wider text-slate-500">
              ATIVIDADE
            </span>
            <span className="mt-0.5 block text-sm font-semibold text-slate-900">
              {report.activity || '—'}
            </span>
          </div>
          <div className="px-4 py-3">
            <span className="block font-display text-[11px] font-bold tracking-wider text-slate-500">
              DATA
            </span>
            <span className="mt-0.5 block font-mono text-sm font-bold text-[#1D63B8] tabular-nums">
              {formatDateBR(report.date) || '—'}
            </span>
          </div>
        </section>

        {/* Narrative Description */}
        <section className="break-inside-avoid rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h3 className="font-display text-lg font-extrabold tracking-tight text-[#0F2942] [text-wrap:balance] sm:text-xl">
            {report.headlineTitle || report.activity || 'Resumo da Ação'}
          </h3>
          {hasDescription && (
            <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-[15px]">
              {report.description}
            </p>
          )}
          {hasClosing && (
            <p className="mt-3 font-display text-sm font-bold text-[#1D63B8] sm:text-[15px]">
              {report.closingPhrase}
            </p>
          )}
        </section>

        {/* Photo Documentation Grid */}
        {photoCount > 0 ? (
          <section aria-label="Registros fotográficos" className="space-y-3">
            <div className="flex items-center justify-between text-xs font-bold tracking-wider text-slate-500">
              <span className="font-display">REGISTROS FOTOGRÁFICOS</span>
              <span className="font-mono tabular-nums">
                {photoCount} {photoCount === 1 ? 'foto' : 'fotos'}
              </span>
            </div>

            <div
              className={`grid gap-3.5 sm:gap-4 ${
                photoCount === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {report.photos.map((photo, index) => {
                const isOddLast =
                  photoCount >= 3 && photoCount % 2 === 1 && index === photoCount - 1;
                return (
                  <div key={photo.id} className={isOddLast ? 'sm:col-span-2' : ''}>
                    <PhotoTile
                      dataUrl={photo.dataUrl}
                      caption={photo.caption}
                      index={index}
                      aspectClass={
                        photoCount === 1 || isOddLast ? 'aspect-[16/10]' : 'aspect-[4/3]'
                      }
                    />
                  </div>
                );
              })}
            </div>
          </section>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
            <Camera className="h-6 w-6 text-slate-400" />
            <p className="mt-2 text-xs font-medium text-slate-500">
              Nenhuma foto anexada ainda. Adicione fotos no editor para compor o informe.
            </p>
          </div>
        )}

        {/* Signature Block */}
        <section className="break-inside-avoid border-t border-slate-200 pt-4 text-sm">
          <p className="font-display font-bold text-[#0F2942]">
            {report.teamSignature ||
              'CSS Construtora S/A – Equipe de Saúde e Segurança do Trabalho.'}
          </p>
          <p className="mt-1.5 text-slate-700">
            <span className="font-display text-xs font-bold tracking-wide text-slate-500">
              RESPONSÁVEL PELA AÇÃO:{' '}
            </span>
            <span className="font-semibold text-slate-900">
              {report.responsible || '—'}
            </span>
          </p>
        </section>
      </div>

      {/* Zero Accidents Footer Banner */}
      <footer className="bg-[#0F2942] px-5 py-4 text-center">
        <p className="font-display text-xs font-extrabold tracking-widest text-white sm:text-sm">
          {report.zeroAccidentMotto || 'NOSSA META DIÁRIA É ZERO ACIDENTES'}
        </p>
      </footer>
    </article>
  );
};
