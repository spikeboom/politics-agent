import type { Tone } from "./types";

export interface PoliticalPersonality {
  id: string;
  label: string;
  description: string;
  coreBelief: string;
  defaultTone: Tone;
  isClassic: boolean;
  keywords: string[];
}

/**
 * Personalidades políticas clássicas (fixas)
 */
export const CLASSIC_PERSONALITIES: PoliticalPersonality[] = [
  {
    id: "liberal",
    label: "Liberal Clássico",
    description:
      "Defende livre mercado, estado mínimo e liberdades individuais. Acredita que a economia funciona melhor sem intervenção governamental.",
    coreBelief: "A liberdade econômica é a base de todas as outras liberdades.",
    defaultTone: "tecnico",
    isClassic: true,
    keywords: ["mercado", "privatização", "liberdade", "empreendedorismo", "desregulamentação"],
  },
  {
    id: "socialdemocrata",
    label: "Social-Democrata",
    description:
      "Defende economia mista com forte estado de bem-estar social. Busca equilibrar mercado com proteção social.",
    coreBelief: "O estado deve garantir igualdade de oportunidades para todos.",
    defaultTone: "moderado",
    isClassic: true,
    keywords: ["bem-estar", "saúde pública", "educação", "direitos trabalhistas", "redistribuição"],
  },
  {
    id: "conservador",
    label: "Conservador",
    description:
      "Valoriza tradição, família e mudanças graduais. Defende ordem social e instituições estabelecidas.",
    coreBelief: "A tradição contém sabedoria acumulada que não deve ser descartada.",
    defaultTone: "popular",
    isClassic: true,
    keywords: ["tradição", "família", "ordem", "valores", "segurança"],
  },
  {
    id: "libertario",
    label: "Libertário",
    description:
      "Defende liberdade máxima individual contra qualquer intervenção estatal, seja econômica ou comportamental.",
    coreBelief: "O indivíduo é soberano sobre si mesmo e sua propriedade.",
    defaultTone: "inflamado",
    isClassic: true,
    keywords: ["liberdade", "propriedade", "anti-estado", "voluntarismo", "autonomia"],
  },
  {
    id: "progressista",
    label: "Progressista",
    description:
      "Defende mudanças estruturais para combater desigualdades. Foco em justiça social e direitos de minorias.",
    coreBelief: "A sociedade deve evoluir para ser mais justa e inclusiva.",
    defaultTone: "inflamado",
    isClassic: true,
    keywords: ["igualdade", "inclusão", "direitos", "reforma", "justiça social"],
  },
  {
    id: "centrista",
    label: "Centrista",
    description:
      "Pragmático, busca consenso e soluções técnicas. Evita extremos e valoriza dados sobre ideologia.",
    coreBelief: "Boas políticas transcendem esquerda e direita.",
    defaultTone: "moderado",
    isClassic: true,
    keywords: ["pragmatismo", "consenso", "dados", "equilíbrio", "diálogo"],
  },
];

/**
 * Obtém personalidade por ID
 */
export function getPersonalityById(id: string, pool: PoliticalPersonality[]): PoliticalPersonality | undefined {
  return pool.find((p) => p.id === id);
}

/**
 * Filtra personalidades por relevância ao tema usando keywords
 */
export function filterByRelevance(
  personalities: PoliticalPersonality[],
  topic: string
): PoliticalPersonality[] {
  const topicLower = topic.toLowerCase();

  return personalities.filter((p) =>
    p.keywords.some((keyword) => topicLower.includes(keyword.toLowerCase()))
  );
}

/**
 * Seleciona personalidades para um debate
 * Garante pelo menos 1 clássica e diversidade
 */
export function selectPersonalities(
  pool: PoliticalPersonality[],
  count: number = 3
): PoliticalPersonality[] {
  const classics = pool.filter((p) => p.isClassic);
  const crazies = pool.filter((p) => !p.isClassic);

  const selected: PoliticalPersonality[] = [];

  // 1. Sempre pelo menos 1 clássica
  if (classics.length > 0) {
    const randomClassic = classics[Math.floor(Math.random() * classics.length)];
    selected.push(randomClassic);
  }

  // 2. Chance de incluir 1 maluca (50%)
  if (crazies.length > 0 && Math.random() > 0.5) {
    const randomCrazy = crazies[Math.floor(Math.random() * crazies.length)];
    selected.push(randomCrazy);
  }

  // 3. Preencher resto com clássicas diferentes
  const remaining = count - selected.length;
  const availableClassics = classics.filter(
    (c) => !selected.some((s) => s.id === c.id)
  );

  for (let i = 0; i < remaining && availableClassics.length > 0; i++) {
    const idx = Math.floor(Math.random() * availableClassics.length);
    selected.push(availableClassics[idx]);
    availableClassics.splice(idx, 1);
  }

  return selected;
}
