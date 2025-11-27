// =============================================================================
// AGENTE DIRETOR DE DEBATE
// Responsável por orquestrar o debate: decidir personagens, intents e caminhos
// =============================================================================

import type {
  DirectorInput,
  DirectorOutput,
  DebateNode,
  CharacterIntent,
  PathOption,
  Character,
  PoliticalSpectrum,
  IntentType,
  ConversationState,
} from "../domain/types";
import { characters as allCharacters } from "../domain/fixtures";

// -----------------------------------------------------------------------------
// Configurações e Mapeamentos
// -----------------------------------------------------------------------------

const TOPIC_KEYWORDS: Record<string, string[]> = {
  privatizacao: ["privatização", "privatizar", "estatal", "estatais", "vender"],
  impostos: ["imposto", "tributo", "taxa", "carga tributária", "fiscal"],
  saude: ["saúde", "sus", "hospital", "médico", "plano de saúde"],
  educacao: ["educação", "escola", "universidade", "ensino", "professor"],
  seguranca: ["segurança", "polícia", "crime", "violência", "arma"],
  economia: ["economia", "inflação", "juros", "pib", "crescimento"],
  liberdade: ["liberdade", "expressão", "censura", "direito", "individual"],
};

const SPECTRUM_OPPOSITES: Record<PoliticalSpectrum, PoliticalSpectrum[]> = {
  liberal: ["progressista", "socialdemocrata"],
  socialdemocrata: ["libertario", "liberal"],
  conservador: ["progressista", "liberal"],
  libertario: ["socialdemocrata", "conservador"],
  progressista: ["conservador", "libertario"],
  centrista: [],
};

const SPECTRUM_FOR_TOPIC: Record<string, PoliticalSpectrum[]> = {
  privatizacao: ["liberal", "socialdemocrata", "libertario"],
  impostos: ["liberal", "socialdemocrata", "libertario"],
  saude: ["socialdemocrata", "liberal", "progressista"],
  educacao: ["progressista", "conservador", "socialdemocrata"],
  seguranca: ["conservador", "progressista", "libertario"],
  economia: ["liberal", "socialdemocrata", "libertario"],
  liberdade: ["libertario", "progressista", "conservador"],
};

// -----------------------------------------------------------------------------
// Funções Auxiliares
// -----------------------------------------------------------------------------

function detectTopic(message: string): string | null {
  const lowerMessage = message.toLowerCase();

  for (const [topic, keywords] of Object.entries(TOPIC_KEYWORDS)) {
    if (keywords.some((kw) => lowerMessage.includes(kw))) {
      return topic;
    }
  }

  return null;
}

function selectCharactersForTopic(
  topic: string,
  currentCharacterIds: string[],
  count: number = 2
): Character[] {
  const preferredSpectrums = SPECTRUM_FOR_TOPIC[topic] || [
    "liberal",
    "socialdemocrata",
  ];

  // Priorizar personagens dos espectros relevantes
  const sorted = [...allCharacters].sort((a, b) => {
    const aIndex = preferredSpectrums.indexOf(a.spectrum);
    const bIndex = preferredSpectrums.indexOf(b.spectrum);
    const aScore = aIndex === -1 ? 999 : aIndex;
    const bScore = bIndex === -1 ? 999 : bIndex;
    return aScore - bScore;
  });

  // Garantir diversidade: não pegar dois do mesmo espectro
  const selected: Character[] = [];
  const usedSpectrums = new Set<PoliticalSpectrum>();

  for (const char of sorted) {
    if (selected.length >= count) break;
    if (!usedSpectrums.has(char.spectrum)) {
      selected.push(char);
      usedSpectrums.add(char.spectrum);
    }
  }

  return selected;
}

function determineIntents(
  characters: Character[],
  isFirstTurn: boolean
): CharacterIntent[] {
  if (isFirstTurn) {
    // Primeiro turno: cada um apresenta seu argumento
    return characters.map((c) => ({
      characterId: c.id,
      intent: "apresentar_argumento" as IntentType,
    }));
  }

  // Turnos seguintes: criar dinâmica de debate
  const intents: CharacterIntent[] = [];

  characters.forEach((char, index) => {
    if (index === 0) {
      intents.push({
        characterId: char.id,
        intent: "defender" as IntentType,
      });
    } else {
      // Outros personagens criticam ou questionam o primeiro
      intents.push({
        characterId: char.id,
        intent: "criticar" as IntentType,
        targetCharacterId: characters[0].id,
      });
    }
  });

  return intents;
}

function generatePathOptions(
  node: DebateNode,
  characters: Character[]
): PathOption[] {
  const paths: PathOption[] = [];

  // Caminho 1: Aprofundar o tema
  paths.push({
    id: `path-aprofundar-${node.id}`,
    label: "Aprofundar o debate",
    description: `Ver argumentos mais detalhados sobre ${node.focus.toLowerCase()}`,
    targetNodeHint: `${node.id}-aprofundado`,
    type: "aprofundar",
  });

  // Caminho 2: Mudar perspectiva (chamar personagem de espectro oposto)
  const currentSpectrums = characters.map((c) => c.spectrum);
  const opposites = currentSpectrums.flatMap((s) => SPECTRUM_OPPOSITES[s]);
  const uniqueOpposites = [...new Set(opposites)].filter(
    (s) => !currentSpectrums.includes(s)
  );

  if (uniqueOpposites.length > 0) {
    const oppositeChar = allCharacters.find((c) =>
      uniqueOpposites.includes(c.spectrum)
    );
    if (oppositeChar) {
      paths.push({
        id: `path-perspectiva-${oppositeChar.id}`,
        label: `Ouvir ${oppositeChar.name}`,
        description: `Trazer a perspectiva ${oppositeChar.spectrum} para o debate`,
        targetNodeHint: `${node.id}-${oppositeChar.spectrum}`,
        type: "mudar_perspectiva",
      });
    }
  }

  // Caminho 3: Explicação técnica
  paths.push({
    id: `path-explicar-${node.id}`,
    label: "Explicar conceitos",
    description: "Pausar para entender termos e conceitos técnicos",
    targetNodeHint: `${node.id}-explicacao`,
    type: "explicacao",
  });

  // Caminho 4: Simular impacto
  paths.push({
    id: `path-impacto-${node.id}`,
    label: "Ver impacto prático",
    description:
      "Como isso afeta diferentes grupos (trabalhadores, empresários, etc.)",
    targetNodeHint: `${node.id}-impacto`,
    type: "simular_impacto",
  });

  // Caminho 5: Resumo
  paths.push({
    id: `path-resumo-${node.id}`,
    label: "Resumo neutro",
    description: "Ver um resumo equilibrado dos argumentos até aqui",
    targetNodeHint: `${node.id}-resumo`,
    type: "resumo",
  });

  return paths;
}

function createUpdatedNode(
  currentNode: DebateNode,
  topic: string | null,
  characters: Character[],
  userMessage: string
): DebateNode {
  const detectedTopic = topic || currentNode.topic;

  // Detectar se usuário quer aprofundar ou simplificar
  const wantsDeeper =
    userMessage.toLowerCase().includes("mais") ||
    userMessage.toLowerCase().includes("detalhe") ||
    userMessage.toLowerCase().includes("aprofund");

  const wantsSimpler =
    userMessage.toLowerCase().includes("simpl") ||
    userMessage.toLowerCase().includes("básico") ||
    userMessage.toLowerCase().includes("não entend");

  let newDepth = currentNode.depthLevel;
  if (wantsDeeper && currentNode.depthLevel === "basico")
    newDepth = "intermediario";
  if (wantsDeeper && currentNode.depthLevel === "intermediario")
    newDepth = "avancado";
  if (wantsSimpler) newDepth = "basico";

  return {
    ...currentNode,
    id: `node-${Date.now()}`,
    topic: detectedTopic,
    activeCharacterIds: characters.map((c) => c.id),
    depthLevel: newDepth,
  };
}

// -----------------------------------------------------------------------------
// Função Principal: runDirector
// -----------------------------------------------------------------------------

export function runDirector(input: DirectorInput): DirectorOutput {
  const { userMessage, state } = input;
  const { currentNode, history } = state;

  // 1. Detectar tópico da mensagem do usuário
  const detectedTopic = detectTopic(userMessage);

  // 2. Selecionar personagens apropriados
  const topic = detectedTopic || currentNode.topic.toLowerCase();
  const selectedCharacters = selectCharactersForTopic(
    topic,
    currentNode.activeCharacterIds
  );

  // 3. Determinar intents (primeiro turno vs. continuação)
  const isFirstTurn = history.length === 0 && state.utterances.length === 0;
  const characterIntents = determineIntents(selectedCharacters, isFirstTurn);

  // 4. Criar nó atualizado
  const updatedNode = createUpdatedNode(
    currentNode,
    detectedTopic,
    selectedCharacters,
    userMessage
  );

  // 5. Gerar caminhos possíveis
  const pathOptions = generatePathOptions(updatedNode, selectedCharacters);

  // 6. Decidir se deve chamar o professor
  const shouldInvokeTeacher =
    userMessage.toLowerCase().includes("não entend") ||
    userMessage.toLowerCase().includes("explica") ||
    userMessage.toLowerCase().includes("o que é") ||
    userMessage.toLowerCase().includes("significa");

  const teacherHint = shouldInvokeTeacher
    ? "Usuário demonstrou dúvida, considerar explicação simplificada"
    : undefined;

  return {
    updatedNode,
    characterIntents,
    pathOptions,
    shouldInvokeTeacher,
    teacherHint,
  };
}

// -----------------------------------------------------------------------------
// Função para aplicar escolha de caminho
// -----------------------------------------------------------------------------

export function applyPathChoice(
  state: ConversationState,
  pathId: string
): ConversationState {
  const chosenPath = state.pathOptions.find((p) => p.id === pathId);
  if (!chosenPath) return state;

  const newNode: DebateNode = {
    ...state.currentNode,
    id: chosenPath.targetNodeHint,
    focus: chosenPath.description,
    sceneMode:
      chosenPath.type === "explicacao"
        ? "explicacao"
        : chosenPath.type === "simular_impacto"
          ? "exemplos_praticos"
          : "confronto",
  };

  // Se for chamar novo personagem, adicionar ao nó
  if (chosenPath.type === "mudar_perspectiva") {
    const spectrumMatch = chosenPath.targetNodeHint.match(
      /-(liberal|socialdemocrata|conservador|libertario|progressista|centrista)$/
    );
    if (spectrumMatch) {
      const newChar = allCharacters.find(
        (c) => c.spectrum === spectrumMatch[1]
      );
      if (newChar && !newNode.activeCharacterIds.includes(newChar.id)) {
        newNode.activeCharacterIds = [
          ...newNode.activeCharacterIds,
          newChar.id,
        ];
      }
    }
  }

  return {
    ...state,
    currentNode: newNode,
    history: [...state.history, state.currentNode],
    pathOptions: [],
  };
}
