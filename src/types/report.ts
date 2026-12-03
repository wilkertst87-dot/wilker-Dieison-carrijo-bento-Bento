export type ReportType =
  | 'AÇÃO/BOAS PRÁTICAS'
  | 'CAMPANHA'
  | 'DSS GERAL/COOPERATIVO/ESPECIAL'
  | 'TREINAMENTO/SIMULADOS'
  | 'INTEGRAÇÃO'
  | 'INSPEÇÃO DE CAMPO';

export const REPORT_TYPES: ReportType[] = [
  'AÇÃO/BOAS PRÁTICAS',
  'CAMPANHA',
  'DSS GERAL/COOPERATIVO/ESPECIAL',
  'TREINAMENTO/SIMULADOS',
  'INTEGRAÇÃO',
  'INSPEÇÃO DE CAMPO',
];

export interface ReportPhoto {
  id: string;
  dataUrl: string;
  caption: string;
}

export interface HealthReport {
  id: string;
  project: string;
  eps: string;
  workSite: string;
  programTitle: string;
  reportSubtitle: string;
  selectedType: ReportType;
  local: string;
  activity: string;
  date: string; // YYYY-MM-DD for native date input
  headlineTitle: string;
  description: string;
  closingPhrase: string;
  teamSignature: string;
  responsible: string;
  zeroAccidentMotto: string;
  photos: ReportPhoto[];
  updatedAt: string;
}

export interface ReportTemplate {
  id: string;
  label: string;
  type: ReportType;
  activity: string;
  headlineTitle: string;
  description: string;
  closingPhrase: string;
}

export const QUICK_TEMPLATES: ReportTemplate[] = [
  {
    id: 'tpl-integracao',
    label: 'Integração 1º Socorros',
    type: 'INTEGRAÇÃO',
    activity: 'Integração de Primeiros Socorros',
    headlineTitle: 'INTEGRAÇÃO DE PRIMEIROS SOCORROS NA EMPRESA',
    description:
      'A integração de primeiros socorros tem como objetivo orientar e capacitar os colaboradores sobre como agir diante de situações de emergência no ambiente de trabalho, reforçando a importância da prevenção, do atendimento inicial e do acionamento correto da equipe de saúde.',
    closingPhrase: 'Conhecimento e preparo podem salvar vidas!',
  },
  {
    id: 'tpl-dss',
    label: 'DSS Saúde',
    type: 'DSS GERAL/COOPERATIVO/ESPECIAL',
    activity: 'DSS – Hidratação, Fadiga e Exposição Solar',
    headlineTitle: 'DIÁLOGO SEMANAL DE SAÚDE E PREVENÇÃO EM CAMPO',
    description:
      'Realizamos diálogo com as equipes em frente de serviço reforçando a importância da hidratação constante, uso correto do protetor solar, pausas em áreas sombreadas e identificação precoce de sinais de mal-estar ou estresse térmico.',
    closingPhrase: 'Cuidar da saúde é prevenir acidentes todos os dias!',
  },
  {
    id: 'tpl-campanha',
    label: 'Campanha',
    type: 'CAMPANHA',
    activity: 'Campanha Preventiva de Aferição e Saúde',
    headlineTitle: 'CAMPANHA DE SAÚDE PREVENTIVA E BEM-ESTAR',
    description:
      'A equipe de Enfermagem do Trabalho promoveu ação preventiva com aferição de pressão arterial, glicemia capilar e orientações individuais sobre alimentação saudável, controle do estresse e acompanhamento médico periódico.',
    closingPhrase: 'Prevenção contínua garante mais segurança no canteiro!',
  },
  {
    id: 'tpl-treinamento',
    label: 'Simulado Resgate',
    type: 'TREINAMENTO/SIMULADOS',
    activity: 'Simulado Prático de Atendimento e Remoção',
    headlineTitle: 'TREINAMENTO E SIMULADO DE RESPOSTA A EMERGÊNCIAS',
    description:
      'Executamos simulado prático de atendimento pré-hospitalar e remoção segura em área operacional, validando o tempo de resposta, a comunicação via rádio com a equipe de saúde e a imobilização adequada da vítima.',
    closingPhrase: 'Equipe treinada atua com rapidez, técnica e segurança!',
  },
  {
    id: 'tpl-acao',
    label: 'Boas Práticas',
    type: 'AÇÃO/BOAS PRÁTICAS',
    activity: 'Ação de Saúde Ocupacional e Ergonomia',
    headlineTitle: 'AÇÃO DE BOAS PRÁTICAS E CUIDADO COM O COLABORADOR',
    description:
      'Realizamos acompanhamento preventivo junto aos colaboradores nas frentes de trabalho, orientando sobre postura ergonômica no manuseio de cargas, alongamento laboral e disponibilidade de água potável nos pontos de apoio.',
    closingPhrase: 'Saúde e segurança caminham juntas em cada etapa da obra!',
  },
  {
    id: 'tpl-inspecao',
    label: 'Inspeção Ambulatório',
    type: 'INSPEÇÃO DE CAMPO',
    activity: 'Inspeção de Maletas de Primeiros Socorros e DEA',
    headlineTitle: 'INSPEÇÃO DE CAMPO – RECURSOS DE ATENDIMENTO MÉDICO',
    description:
      'Realizada inspeção técnica nos kits de primeiros socorros, pranchas rígidas, colares cervicais, cilindros de oxigênio e pontos de hidratação das frentes de serviço, garantindo validade, higienização e prontidão total dos insumos.',
    closingPhrase: 'Prontidão e inspeção garantem atendimento imediato quando necessário!',
  },
];

export const createDefaultReport = (): HealthReport => ({
  id: 'report-default-e134',
  project: '* E134',
  eps: 'CSS Construtora S/A',
  workSite: 'Construção LT 800 KV Graça Aranha - Silvania CC Trecho 2C',
  programTitle: 'SAÚDE EM AÇÃO',
  reportSubtitle: 'REPORTE DE AÇÕES & TREINAMENTO – 2026*',
  selectedType: 'INTEGRAÇÃO',
  local: 'Canteiro de Loreto E134/Ribeiro Gonçalves PI.',
  activity: 'Integração de Primeiros Socorros',
  date: '2026-12-01',
  headlineTitle: 'INTEGRAÇÃO DE PRIMEIROS SOCORROS NA EMPRESA',
  description:
    'A integração de primeiros socorros tem como objetivo orientar e capacitar os colaboradores sobre como agir diante de situações de emergência no ambiente de trabalho, reforçando a importância da prevenção, do atendimento inicial e do acionamento correto da equipe de saúde.',
  closingPhrase: 'Conhecimento e preparo podem salvar vidas!',
  teamSignature: 'CSS Construtora S/A – Equipe de Saúde e Segurança do Trabalho.',
  responsible: 'TET Lidia Medeiros',
  zeroAccidentMotto: 'NOSSA META DIÁRIA É ZERO ACIDENTES',
  photos: [
    {
      id: 'sample-1',
      dataUrl: `${import.meta.env.BASE_URL}src/assets/images/first_aid_training_1796221933976.jpg`,
      caption: 'Demonstração prática de atendimento inicial e curativos em campo.',
    },
    {
      id: 'sample-2',
      dataUrl: `${import.meta.env.BASE_URL}src/assets/images/safety_briefing_team_1796221934227.jpg`,
      caption: 'Orientações de prevenção e acionamento da equipe de saúde na integração.',
    },
  ],
  updatedAt: new Date().toISOString(),
});

export function formatDateBR(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
