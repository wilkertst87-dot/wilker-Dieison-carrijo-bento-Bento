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
}> = ({ dataUrl, caption, aspectClass }) => {
  const [failed, setFailed] = useState(false);

  return (
    <figure className="flex flex-col">
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${aspectClass}`}
      >
        {!failed ? (
          <img
            src={dataUrl}
            alt={caption || 'Registro fotográfico da ação de saúde em campo'}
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
        <figcaption className="mt-2 px-1 text-xs leading-snug text-slate-600">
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

  return (
    <article
      aria-label="Pré-visualização do informe oficial"
      className="print-only-container w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      {/* Top Institutional Banner */}
      <header className="border-t-[6px] border-[#1D63B8] bg-[#0F2942] px-5 py-5 text-white sm:px-7 sm:py-6">
        <div className="flex flex-col-reverse items-start justify-between gap-4 sm:flex-row">
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="font-mono text-xs font-semibold tracking-wider text-blue-200 tabular-nums">
              PROJETO: {report.project || '—'}
            </p>
            <p className="font-display text-base font-bold tracking-tight text-white sm:text-lg">
              EPS: {report.eps || '—'}
            </p>
            <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">
              <span className="font-semibold text-blue-200">OBRA: </span>
              {report.workSite || '—'}
            </p>
          </div>

          {/* CSS Construtora Logo Badge */}
          <div className="flex shrink-0 items-center justify-center rounded-xl bg-white px-3.5 py-2 shadow-sm ring-1 ring-white/20">
            {!logoFailed ? (
              <img
                src={CSS_LOGO_SRC}
                alt="Logo CSS Construtora S/A"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="h-9 w-auto object-contain sm:h-11"
              />
            ) : (
              <span className="font-display text-sm font-extrabold tracking-tight text-[#0F2942]">
                CSS
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Program Title Strip */}
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-7">
        <h2 className="font-display text-xl font-extrabold tracking-tight text-[#0F2942] sm:text-2xl">
          {report.programTitle || 'SAÚDE EM AÇÃO'}
        </h2>
        <p className="mt-0.5 font-display text-xs font-bold tracking-wide text-[#1D63B8] sm:text-sm">
          {report.reportSubtitle || 'REPORTE DE AÇÕES & TREINAMENTO – 2026*'}
        </p>
      </div>

      {/* Main Report Body */}
      <div className="space-y-6 px-5 py-6 sm:px-7">
        {/* Type Selection Grid */}
        <section aria-label="Tipo de ação">
          <p className="mb-2.5 font-display text-[11px] font-bold tracking-wider text-slate-500">
            TIPO:
          </p>
          <div className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
            {REPORT_TYPES.map((typeOption) => {
              const checked = report.selectedType === typeOption;
              return (
                <div
                  key={typeOption}
                  className="flex items-center gap-2.5 text-xs sm:text-[13px]"
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border font-display text-[11px] font-extrabold transition-colors ${
                      checked
                        ? 'border-[#1D63B8] bg-[#1D63B8] text-white'
                        : 'border-slate-300 bg-white text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    X
                  </span>
                  <span
                    className={
                      checked
                        ? 'font-semibold text-[#0F2942]'
                        : 'font-normal text-slate-500'
                    }
                  >
                    {typeOption}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Local, Atividade & Data */}
        <section
          aria-label="Dados da atividade"
          className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/70"
        >
          <div className="px-4 py-3 text-xs sm:text-sm">
            <span className="font-display font-bold text-slate-500">LOCAL: </span>
            <span className="font-medium text-slate-900">{report.local || '—'}</span>
          </div>
          <div className="flex flex-col justify-between gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center sm:text-sm">
            <div className="min-w-0">
              <span className="font-display font-bold text-slate-500">ATIVIDADE: </span>
              <span className="font-medium text-slate-900">
                {report.activity || '—'}
              </span>
            </div>
            <div className="shrink-0">
              <span className="font-display font-bold text-slate-500">DATA: </span>
              <span className="font-mono font-semibold text-[#1D63B8] tabular-nums">
                {formatDateBR(report.date) || '—'}
              </span>
            </div>
          </div>
        </section>

        {/* Narrative Description */}
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h3 className="font-display text-base font-extrabold tracking-tight text-[#0F2942] [text-wrap:balance] sm:text-lg">
            {report.headlineTitle || report.activity}
          </h3>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {report.description || 'Adicione a descrição das atividades realizadas em campo.'}
          </p>
          {report.closingPhrase.trim() && (
            <p className="mt-3 font-display text-sm font-bold text-[#1D63B8]">
              {report.closingPhrase}
            </p>
          )}
        </section>

        {/* Photo Documentation Grid */}
        {photoCount > 0 ? (
          <section aria-label="Registros fotográficos">
            <div
              className={`grid gap-4 ${
                photoCount === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {report.photos.map((photo, index) => {
                const isOddLast =
                  photoCount >= 3 && photoCount % 2 === 1 && index === photoCount - 1;
                return (
                  <div
                    key={photo.id}
                    className={isOddLast ? 'sm:col-span-2' : ''}
                  >
                    <PhotoTile
                      dataUrl={photo.dataUrl}
                      caption={photo.caption}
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
        <section className="border-t border-slate-200 pt-4 text-xs sm:text-sm">
          <p className="font-display font-semibold text-[#0F2942]">
            {report.teamSignature ||
              'CSS Construtora S/A – Equipe de Saúde e Segurança do Trabalho.'}
          </p>
          <p className="mt-1.5 text-slate-600">
            <span className="font-display font-bold text-slate-700">
              RESPONSÁVEL PELA AÇÃO:{' '}
            </span>
            <span className="font-semibold text-slate-900">
              {report.responsible || '—'}
            </span>
          </p>
        </section>
      </div>

      {/* Zero Accidents Footer Banner */}
      <footer className="bg-[#0F2942] px-5 py-3.5 text-center">
        <p className="font-display text-xs font-extrabold tracking-widest text-white sm:text-sm">
          {report.zeroAccidentMotto || 'NOSSA META DIÁRIA É ZERO ACIDENTES'}
        </p>
      </footer>
    </article>
  );
};
