import React, { useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  RotateCcw,
  Trash2,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import {
  HealthReport,
  QUICK_TEMPLATES,
  REPORT_TYPES,
  ReportPhoto,
  ReportTemplate,
  ReportType,
} from '../types/report';
import { compressImageFile } from '../utils/imageCompression';

interface ReportFormProps {
  report: HealthReport;
  onChange: (updated: HealthReport) => void;
  onResetToDefault: () => void;
}

export const ReportForm: React.FC<ReportFormProps> = ({
  report,
  onChange,
  onResetToDefault,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [showProjectMeta, setShowProjectMeta] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const updateField = <K extends keyof HealthReport>(
    key: K,
    value: HealthReport[K]
  ) => {
    onChange({
      ...report,
      [key]: value,
      updatedAt: new Date().toISOString(),
    });
  };

  const applyTemplate = (tpl: ReportTemplate) => {
    onChange({
      ...report,
      selectedType: tpl.type,
      activity: tpl.activity,
      headlineTitle: tpl.headlineTitle,
      description: tpl.description,
      closingPhrase: tpl.closingPhrase,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleFilesSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      const compressedPhotos: ReportPhoto[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageFile(file, 1280, 0.84);
        compressedPhotos.push({
          id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          dataUrl,
          caption: '',
        });
      }

      if (compressedPhotos.length === 0) {
        setUploadError('Selecione arquivos de imagem válidos (JPG, PNG ou WebP).');
      } else {
        updateField('photos', [...report.photos, ...compressedPhotos]);
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Erro ao processar as fotos.'
      );
    } finally {
      setIsUploading(false);
      event.target.value = '';
    }
  };

  const updatePhotoCaption = (id: string, caption: string) => {
    updateField(
      'photos',
      report.photos.map((p) => (p.id === id ? { ...p, caption } : p))
    );
  };

  const removePhoto = (id: string) => {
    updateField(
      'photos',
      report.photos.filter((p) => p.id !== id)
    );
  };

  const movePhoto = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= report.photos.length) return;
    const next = [...report.photos];
    [next[index], next[target]] = [next[target], next[index]];
    updateField('photos', next);
  };

  return (
    <div className="space-y-5">
      {/* Quick Templates Strip */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[#0F2942]">
              Modelos Rápidos de Texto
            </h2>
            <p className="text-xs text-slate-500">
              Toque para preencher tipo e descrição automaticamente
            </p>
          </div>
          <button
            type="button"
            onClick={onResetToDefault}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Padrão E134</span>
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {QUICK_TEMPLATES.map((tpl) => {
            const isSelected = report.selectedType === tpl.type;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  isSelected
                    ? 'border-[#1D63B8] bg-blue-50 text-[#0F2942]'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                {tpl.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Type Selection */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <h2 className="mb-3 font-display text-sm font-bold text-[#0F2942]">
          Tipo de Ação
        </h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {REPORT_TYPES.map((typeOption: ReportType) => {
            const checked = report.selectedType === typeOption;
            return (
              <button
                key={typeOption}
                type="button"
                onClick={() => updateField('selectedType', typeOption)}
                aria-pressed={checked}
                className={`flex min-h-[46px] items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  checked
                    ? 'border-[#1D63B8] bg-blue-50/70 text-[#0F2942]'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] font-extrabold ${
                    checked
                      ? 'border-[#1D63B8] bg-[#1D63B8] text-white'
                      : 'border-slate-300 bg-white text-transparent'
                  }`}
                >
                  X
                </span>
                <span className="leading-snug">{typeOption}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Local, Atividade, Data & Descrição */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <h2 className="font-display text-sm font-bold text-[#0F2942]">
          Dados da Ação em Campo
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="field-activity"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Atividade
            </label>
            <input
              id="field-activity"
              type="text"
              value={report.activity}
              onChange={(e) => updateField('activity', e.target.value)}
              placeholder="Ex.: Integração de Primeiros Socorros"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#1D63B8] focus:outline-none focus:ring-2 focus:ring-blue-100 sm:text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="field-date"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Data
            </label>
            <input
              id="field-date"
              type="date"
              value={report.date}
              onChange={(e) => updateField('date', e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-base text-slate-900 focus:border-[#1D63B8] focus:outline-none focus:ring-2 focus:ring-blue-100 sm:text-sm"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="field-local"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Local
          </label>
          <input
            id="field-local"
            type="text"
            value={report.local}
            onChange={(e) => updateField('local', e.target.value)}
            placeholder="Ex.: Canteiro de Loreto E134/Ribeiro Gonçalves PI."
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#1D63B8] focus:outline-none focus:ring-2 focus:ring-blue-100 sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="field-headline"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Título de Destaque no Informe
          </label>
          <input
            id="field-headline"
            type="text"
            value={report.headlineTitle}
            onChange={(e) => updateField('headlineTitle', e.target.value)}
            placeholder="Ex.: INTEGRAÇÃO DE PRIMEIROS SOCORROS NA EMPRESA"
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:border-[#1D63B8] focus:outline-none focus:ring-2 focus:ring-blue-100 sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="field-description"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Descrição / Relato no Campo
          </label>
          <textarea
            id="field-description"
            rows={4}
            value={report.description}
            onChange={(e) => updateField('description', e.target.value)}
            placeholder="Descreva o objetivo da ação, público atendido e orientações repassadas..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#1D63B8] focus:outline-none focus:ring-2 focus:ring-blue-100 sm:text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="field-closing"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Frase de Impacto
            </label>
            <input
              id="field-closing"
              type="text"
              value={report.closingPhrase}
              onChange={(e) => updateField('closingPhrase', e.target.value)}
              placeholder="Ex.: Conhecimento e preparo podem salvar vidas!"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#1D63B8] focus:outline-none focus:ring-2 focus:ring-blue-100 sm:text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="field-responsible"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Responsável pela Ação
            </label>
            <input
              id="field-responsible"
              type="text"
              value={report.responsible}
              onChange={(e) => updateField('responsible', e.target.value)}
              placeholder="Ex.: TET Lidia Medeiros"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#1D63B8] focus:outline-none focus:ring-2 focus:ring-blue-100 sm:text-sm"
            />
          </div>
        </div>
      </section>

      {/* Photos Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[#0F2942]">
              Local de Fotos ({report.photos.length})
            </h2>
            <p className="text-xs text-slate-500">
              Tire foto na hora ou escolha da galeria do celular
            </p>
          </div>
        </div>

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFilesSelected}
          className="hidden"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFilesSelected}
          className="hidden"
        />

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={isUploading}
            onClick={() => cameraInputRef.current?.click()}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#1D63B8] bg-blue-50 px-4 py-2.5 text-sm font-semibold text-[#0F2942] transition-colors hover:bg-blue-100 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Camera className="h-4 w-4 text-[#1D63B8]" />
            <span>{isUploading ? 'Processando...' : 'Tirar Foto (Câmera)'}</span>
          </button>

          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <ImagePlus className="h-4 w-4 text-slate-600" />
            <span>Escolher da Galeria</span>
          </button>
        </div>

        {uploadError && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {uploadError}
          </p>
        )}

        {report.photos.length > 0 && (
          <div className="mt-4 space-y-3">
            {report.photos.map((photo, index) => (
              <div
                key={photo.id}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
              >
                <img
                  src={photo.dataUrl}
                  alt={`Foto ${index + 1}`}
                  referrerPolicy="no-referrer"
                  className="h-16 w-20 shrink-0 rounded-lg border border-slate-200 object-cover"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <input
                    type="text"
                    value={photo.caption}
                    onChange={(e) => updatePhotoCaption(photo.id, e.target.value)}
                    placeholder={`Legenda opcional da foto ${index + 1}...`}
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1D63B8] focus:outline-none"
                  />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => movePhoto(index, -1)}
                      disabled={index === 0}
                      aria-label="Mover foto para cima"
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePhoto(index, 1)}
                      disabled={index === report.photos.length - 1}
                      aria-label="Mover foto para baixo"
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removePhoto(photo.id)}
                      aria-label="Remover foto"
                      className="ml-auto inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remover</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Collapsible Institutional / Obra Settings */}
      <section className="rounded-2xl border border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => setShowProjectMeta((prev) => !prev)}
          aria-expanded={showProjectMeta}
          className="flex min-h-[52px] w-full items-center justify-between px-4 py-3 text-left sm:px-5"
        >
          <div>
            <span className="font-display text-sm font-bold text-[#0F2942]">
              Dados do Projeto, Obra & Cabeçalho
            </span>
            <p className="text-xs text-slate-500">
              {report.project} · {report.eps}
            </p>
          </div>
          {showProjectMeta ? (
            <ChevronUp className="h-4 w-4 text-slate-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" />
          )}
        </button>

        {showProjectMeta && (
          <div className="space-y-3.5 border-t border-slate-200 px-4 py-4 sm:px-5">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="meta-project"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Projeto
                </label>
                <input
                  id="meta-project"
                  type="text"
                  value={report.project}
                  onChange={(e) => updateField('project', e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1D63B8] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="meta-eps"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  EPS / Empresa
                </label>
                <input
                  id="meta-eps"
                  type="text"
                  value={report.eps}
                  onChange={(e) => updateField('eps', e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1D63B8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="meta-worksite"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Obra
              </label>
              <input
                id="meta-worksite"
                type="text"
                value={report.workSite}
                onChange={(e) => updateField('workSite', e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1D63B8] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="meta-program"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Título do Programa
                </label>
                <input
                  id="meta-program"
                  type="text"
                  value={report.programTitle}
                  onChange={(e) => updateField('programTitle', e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1D63B8] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="meta-subtitle"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Subtítulo do Reporte
                </label>
                <input
                  id="meta-subtitle"
                  type="text"
                  value={report.reportSubtitle}
                  onChange={(e) => updateField('reportSubtitle', e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1D63B8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="meta-team"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Assinatura da Equipe
              </label>
              <input
                id="meta-team"
                type="text"
                value={report.teamSignature}
                onChange={(e) => updateField('teamSignature', e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1D63B8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="meta-motto"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Frase de Rodapé (Meta)
              </label>
              <input
                id="meta-motto"
                type="text"
                value={report.zeroAccidentMotto}
                onChange={(e) => updateField('zeroAccidentMotto', e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1D63B8] focus:outline-none"
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
