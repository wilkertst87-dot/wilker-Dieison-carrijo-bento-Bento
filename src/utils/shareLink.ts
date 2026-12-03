import { HealthReport, REPORT_TYPES, ReportType } from '../types/report';

const CUSTOM_PUBLIC_URL_KEY = 'saude_em_acao_public_url_v1';

export function isDevPreviewOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.origin.includes('://ais-dev-');
}

export function getSavedPublicUrl(): string {
  try {
    return localStorage.getItem(CUSTOM_PUBLIC_URL_KEY) || '';
  } catch {
    return '';
  }
}

export function setSavedPublicUrl(url: string): void {
  try {
    const cleaned = url.trim().replace(/\/+$/, '');
    if (cleaned) {
      localStorage.setItem(CUSTOM_PUBLIC_URL_KEY, cleaned);
    } else {
      localStorage.removeItem(CUSTOM_PUBLIC_URL_KEY);
    }
  } catch {
    // Ignore storage error
  }
}

export function getStandaloneAppBaseUrl(): string {
  const saved = getSavedPublicUrl();
  if (saved) return saved;
  if (typeof window === 'undefined') return '';
  const basePath = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  return `${window.location.origin}${basePath}`;
}

export function buildDirectAppUrl(overrideBaseUrl?: string): string {
  const base = (overrideBaseUrl ?? getStandaloneAppBaseUrl()).replace(/\/+$/, '');
  return `${base}/?tela=informe&instalar=1`;
}

interface CompactReportPayload {
  p: string; // project
  e: string; // eps
  w: string; // workSite
  pt: string; // programTitle
  rs: string; // reportSubtitle
  t: number; // index in REPORT_TYPES
  l: string; // local
  a: string; // activity
  d: string; // date
  h: string; // headlineTitle
  ds: string; // description
  cp: string; // closingPhrase
  ts: string; // teamSignature
  r: string; // responsible
  m: string; // zeroAccidentMotto
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeReportToShareUrl(
  report: HealthReport,
  overrideBaseUrl?: string
): string {
  const typeIndex = Math.max(0, REPORT_TYPES.indexOf(report.selectedType));
  const payload: CompactReportPayload = {
    p: report.project,
    e: report.eps,
    w: report.workSite,
    pt: report.programTitle,
    rs: report.reportSubtitle,
    t: typeIndex,
    l: report.local,
    a: report.activity,
    d: report.date,
    h: report.headlineTitle,
    ds: report.description,
    cp: report.closingPhrase,
    ts: report.teamSignature,
    r: report.responsible,
    m: report.zeroAccidentMotto,
  };

  const base = (overrideBaseUrl ?? getStandaloneAppBaseUrl()).replace(/\/+$/, '');
  const encoded = toBase64Url(JSON.stringify(payload));
  return `${base}/?tela=informe#informe=${encoded}`;
}

export function parseInitialUrlState(): {
  requestedScreen: 'informe' | 'editor' | null;
  wantsInstall: boolean;
  sharedReport: HealthReport | null;
} {
  if (typeof window === 'undefined') {
    return { requestedScreen: null, wantsInstall: false, sharedReport: null };
  }

  const params = new URLSearchParams(window.location.search);
  const telaParam = params.get('tela');
  const wantsInstall = params.get('instalar') === '1';
  const hash = window.location.hash;

  const requestedScreen =
    telaParam === 'informe' || hash === '#tela=informe'
      ? 'informe'
      : telaParam === 'editor' || hash === '#tela=editor'
        ? 'editor'
        : null;

  if (hash && hash.startsWith('#informe=')) {
    try {
      const rawToken = hash.slice('#informe='.length);
      const parsed = JSON.parse(fromBase64Url(rawToken)) as Partial<CompactReportPayload>;
      const typeIdx = typeof parsed.t === 'number' ? parsed.t : 4;
      const selectedType: ReportType = REPORT_TYPES[typeIdx] ?? 'INTEGRAÇÃO';

      const sharedReport: HealthReport = {
        id: `shared-${Date.now()}`,
        project: parsed.p ?? '* E134',
        eps: parsed.e ?? 'CSS Construtora S/A',
        workSite: parsed.w ?? '',
        programTitle: parsed.pt ?? 'SAÚDE EM AÇÃO',
        reportSubtitle: parsed.rs ?? 'REPORTE DE AÇÕES & TREINAMENTO – 2026*',
        selectedType,
        local: parsed.l ?? '',
        activity: parsed.a ?? '',
        date: parsed.d ?? new Date().toISOString().slice(0, 10),
        headlineTitle: parsed.h ?? '',
        description: parsed.ds ?? '',
        closingPhrase: parsed.cp ?? '',
        teamSignature: parsed.ts ?? '',
        responsible: parsed.r ?? '',
        zeroAccidentMotto: parsed.m ?? 'NOSSA META DIÁRIA É ZERO ACIDENTES',
        photos: [],
        updatedAt: new Date().toISOString(),
      };

      return { requestedScreen: 'informe', wantsInstall, sharedReport };
    } catch {
      return { requestedScreen, wantsInstall, sharedReport: null };
    }
  }

  return { requestedScreen, wantsInstall, sharedReport: null };
}
