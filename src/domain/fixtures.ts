// =============================================================================
// FIXTURES - Dados de Teste para Validar o Modelo
// =============================================================================

import type {
  Character,
  DebateNode,
  PathOption,
  ConversationState,
  Utterance,
  CharacterIntent,
} from "./types";

// -----------------------------------------------------------------------------
// Estado Inicial Vazio (para setup dinâmico)
// -----------------------------------------------------------------------------

export const emptyDebateNode: DebateNode = {
  id: "node-empty",
  topic: "",
  focus: "",
  depthLevel: "basico",
  sceneMode: "confronto",
  activeCharacterIds: [],
  pedagogicObjective: "",
  centralDispute: undefined,
};

export const emptyConversationState: ConversationState = {
  currentNode: emptyDebateNode,
  history: [],
  characters: [], // vazio = sinal para modo setup
  utterances: [],
  pathOptions: [],
  userResponses: [],
};

// -----------------------------------------------------------------------------
// Personagens de Exemplo (legado - mantido para testes)
// -----------------------------------------------------------------------------

export const characters: Character[] = [
  {
    id: "liberal-moderado",
    name: "Eduardo",
    spectrum: "liberal",
    tone: "tecnico",
    description:
      "Economista defensor do livre mercado com abordagem pragmática",
    goals: [
      "Defender eficiência econômica",
      "Argumentar por menor intervenção estatal",
      "Apresentar dados de mercado",
    ],
    isClassic: true,
  },
  {
    id: "socialdemocrata",
    name: "Marina",
    spectrum: "socialdemocrata",
    tone: "moderado",
    description:
      "Cientista política focada em políticas públicas e bem-estar social",
    goals: [
      "Defender serviços públicos universais",
      "Equilibrar mercado com proteção social",
      "Trazer exemplos de políticas bem-sucedidas",
    ],
    isClassic: true,
  },
  {
    id: "conservador",
    name: "Roberto",
    spectrum: "conservador",
    tone: "popular",
    description: "Advogado com visão tradicionalista e foco em valores",
    goals: [
      "Preservar instituições tradicionais",
      "Defender gradualismo nas mudanças",
      "Conectar política com valores culturais",
    ],
    isClassic: true,
  },
  {
    id: "progressista",
    name: "Luiza",
    spectrum: "progressista",
    tone: "inflamado",
    description: "Ativista social focada em justiça e transformação",
    goals: [
      "Questionar estruturas de poder",
      "Defender grupos marginalizados",
      "Propor mudanças estruturais",
    ],
    isClassic: true,
  },
  {
    id: "libertario",
    name: "André",
    spectrum: "libertario",
    tone: "tecnico",
    description: "Empresário defensor da liberdade individual máxima",
    goals: [
      "Minimizar papel do Estado",
      "Defender liberdades individuais",
      "Criticar regulamentações",
    ],
    isClassic: true,
  },
];

// -----------------------------------------------------------------------------
// Nó de Debate Inicial - Tema: Privatizações
// -----------------------------------------------------------------------------

export const initialNodePrivatizacoes: DebateNode = {
  id: "node-privatizacoes-intro",
  topic: "Privatizações de Estatais",
  focus: "Prós e Contras gerais",
  depthLevel: "basico",
  sceneMode: "confronto",
  activeCharacterIds: ["liberal-moderado", "socialdemocrata"],
  pedagogicObjective: "Entender os argumentos básicos de cada lado",
  centralDispute: "Eficiência de mercado vs. Interesse público",
};

// -----------------------------------------------------------------------------
// Caminhos Possíveis a partir do Nó Inicial
// -----------------------------------------------------------------------------

export const pathOptionsPrivatizacoes: PathOption[] = [
  {
    id: "path-dados-economicos",
    label: "Ver dados econômicos",
    description: "Aprofundar com números e casos reais de privatizações",
    targetNodeHint: "node-privatizacoes-dados",
    type: "aprofundar",
  },
  {
    id: "path-impacto-social",
    label: "Impacto nos serviços",
    description: "Como privatizações afetam a qualidade dos serviços públicos",
    targetNodeHint: "node-privatizacoes-servicos",
    type: "aprofundar",
  },
  {
    id: "path-chamar-critico",
    label: "Chamar um crítico radical",
    description: "Trazer alguém que critique ambos os lados",
    targetNodeHint: "node-privatizacoes-critica",
    type: "chamar_personagem",
  },
  {
    id: "path-explicacao",
    label: "Explicar termos técnicos",
    description: "Pausa para entender conceitos como 'estatal', 'concessão'",
    targetNodeHint: "node-privatizacoes-explicacao",
    type: "explicacao",
  },
  {
    id: "path-resumo",
    label: "Resumo neutro",
    description: "Ver um resumo equilibrado do debate até aqui",
    targetNodeHint: "node-privatizacoes-resumo",
    type: "resumo",
  },
];

// -----------------------------------------------------------------------------
// Exemplo de Falas (Utterances)
// -----------------------------------------------------------------------------

export const sampleUtterances: Utterance[] = [
  {
    characterId: "liberal-moderado",
    miniSpeech: `A questão das privatizações não é ideológica, é pragmática.
Quando olhamos para empresas estatais no Brasil, vemos um padrão:
ineficiência operacional, uso político de cargos, e prejuízos bilionários
que o contribuinte paga. O setor privado tem incentivos claros para
otimizar custos e melhorar serviços, porque senão quebra.`,
    summary:
      "Defende privatização com base em eficiência e critica uso político de estatais.",
    keywords: ["eficiência", "incentivos", "contribuinte", "pragmatismo"],
    questionToUser:
      "Você acha que empresas estatais conseguem ser tão eficientes quanto privadas? Por quê?",
  },
  {
    characterId: "socialdemocrata",
    miniSpeech: `Eficiência não pode ser o único critério. Serviços essenciais
como água, energia e transporte têm uma dimensão de direito que o mercado
não captura. Quando privatizamos, criamos monopólios privados que podem
explorar a população. Veja o caso da água em algumas cidades: tarifas
dispararam e o serviço nas periferias piorou.`,
    summary:
      "Argumenta que serviços essenciais são direitos e alerta para riscos de monopólios privados.",
    keywords: ["direitos", "monopólio", "serviços essenciais", "desigualdade"],
    questionToUser:
      "Existem setores que você acha que nunca deveriam ser privatizados? Quais e por quê?",
  },
];

// -----------------------------------------------------------------------------
// Estado Inicial Completo da Conversa
// -----------------------------------------------------------------------------

export const initialConversationState: ConversationState = {
  currentNode: initialNodePrivatizacoes,
  history: [],
  characters: characters.filter((c) =>
    ["liberal-moderado", "socialdemocrata"].includes(c.id)
  ),
  utterances: [],
  pathOptions: pathOptionsPrivatizacoes,
  userResponses: [],
};

// -----------------------------------------------------------------------------
// Exemplo de Intents para um Turno
// -----------------------------------------------------------------------------

export const sampleCharacterIntents: CharacterIntent[] = [
  {
    characterId: "liberal-moderado",
    intent: "apresentar_argumento",
  },
  {
    characterId: "socialdemocrata",
    intent: "criticar",
    targetCharacterId: "liberal-moderado",
  },
];

// -----------------------------------------------------------------------------
// Segundo Nó - Após escolher "Ver dados econômicos"
// -----------------------------------------------------------------------------

export const nodePrivatizacoesDados: DebateNode = {
  id: "node-privatizacoes-dados",
  topic: "Privatizações de Estatais",
  focus: "Análise de dados e casos históricos",
  depthLevel: "intermediario",
  sceneMode: "explicacao",
  activeCharacterIds: ["liberal-moderado", "socialdemocrata"],
  pedagogicObjective: "Avaliar evidências empíricas de privatizações",
  centralDispute: "Interpretação dos dados históricos",
};

// -----------------------------------------------------------------------------
// Helper: Criar estado a partir de um nó
// -----------------------------------------------------------------------------

export function createStateFromNode(
  node: DebateNode,
  allCharacters: Character[] = characters
): ConversationState {
  const activeCharacters = allCharacters.filter((c) =>
    node.activeCharacterIds.includes(c.id)
  );

  return {
    currentNode: node,
    history: [],
    characters: activeCharacters,
    utterances: [],
    pathOptions: [],
    userResponses: [],
  };
}
