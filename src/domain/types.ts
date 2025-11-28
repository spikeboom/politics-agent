// =============================================================================
// DOMAIN TYPES - Roguelike de Política
// =============================================================================

// -----------------------------------------------------------------------------
// Enums e Union Types
// -----------------------------------------------------------------------------

export type PoliticalSpectrum =
  | "liberal"
  | "socialdemocrata"
  | "conservador"
  | "libertario"
  | "progressista"
  | "centrista";

export type Tone = "moderado" | "inflamado" | "tecnico" | "popular";

export type DepthLevel = "basico" | "intermediario" | "avancado";

export type IntentType =
  | "apresentar_argumento"
  | "criticar"
  | "conciliar"
  | "contextualizar"
  | "perguntar"
  | "defender";

export type SceneMode =
  | "confronto"
  | "sintese"
  | "explicacao"
  | "exemplos_praticos";

// -----------------------------------------------------------------------------
// Character (Personagem Político)
// -----------------------------------------------------------------------------

export interface Character {
  id: string;
  name: string;
  spectrum: PoliticalSpectrum;
  tone: Tone;
  description: string;
  goals: string[];
}

export interface CharacterIntent {
  characterId: string;
  intent: IntentType;
  targetCharacterId?: string; // para críticas direcionadas
}

// -----------------------------------------------------------------------------
// Utterance (Fala do Personagem)
// -----------------------------------------------------------------------------

export interface Utterance {
  characterId: string;
  miniSpeech: string;
  summary: string;
  keywords: string[];
  questionToUser: string;
}

// -----------------------------------------------------------------------------
// Path Options (Caminhos de Navegação)
// -----------------------------------------------------------------------------

export interface PathOption {
  id: string;
  label: string;
  description: string;
  targetNodeHint: string;
  type:
    | "aprofundar"
    | "mudar_perspectiva"
    | "chamar_personagem"
    | "explicacao"
    | "resumo"
    | "simular_impacto";
}

// -----------------------------------------------------------------------------
// Debate Node (Nó do Grafo de Debate)
// -----------------------------------------------------------------------------

export interface DebateNode {
  id: string;
  topic: string;
  focus: string;
  depthLevel: DepthLevel;
  sceneMode: SceneMode;
  activeCharacterIds: string[];
  pedagogicObjective: string;
  centralDispute?: string; // ex: "Estado mínimo vs. Estado social"
}

// -----------------------------------------------------------------------------
// Conversation State (Estado da Conversa)
// -----------------------------------------------------------------------------

export interface ConversationState {
  currentNode: DebateNode;
  history: DebateNode[];
  characters: Character[];
  utterances: Utterance[];
  pathOptions: PathOption[];
  userResponses: UserResponse[];
}

export interface UserResponse {
  nodeId: string;
  message: string;
  chosenPathId?: string;
  timestamp: Date;
}

// -----------------------------------------------------------------------------
// Director I/O (Entrada/Saída do Agente Diretor)
// -----------------------------------------------------------------------------

export interface DirectorInput {
  userMessage: string;
  state: ConversationState;
}

export interface CharacterSwap {
  removeCharacterId: string;
  newCharacter: {
    personalityId: string;
    name: string;
    description: string;
    goals: string[];
  };
}

export interface DirectorOutput {
  updatedNode: DebateNode;
  characterIntents: CharacterIntent[];
  characterSwap?: CharacterSwap;
  pathOptions: PathOption[];
  shouldInvokeTeacher: boolean;
  teacherHint?: string;
}

// Setup Output (turno 0 - gera tudo do zero)
export interface DirectorSetupOutput {
  generatedNode: Omit<DebateNode, "id" | "activeCharacterIds">;
  generatedCharacters: Omit<Character, "id">[];
  characterIntents: Omit<CharacterIntent, "characterId" | "targetCharacterId">[];
  pathOptions: Omit<PathOption, "id" | "targetNodeHint">[];
  shouldInvokeTeacher: boolean;
  teacherHint?: string;
}

// -----------------------------------------------------------------------------
// Character Turn I/O (Entrada/Saída do Turno do Personagem)
// -----------------------------------------------------------------------------

export interface CharacterTurnInput {
  character: Character;
  intent: CharacterIntent;
  state: ConversationState;
  userMessage: string;
}

export interface CharacterTurnOutput {
  utterance: Utterance;
}

// -----------------------------------------------------------------------------
// Teacher I/O (Entrada/Saída do Agente Pedagógico)
// -----------------------------------------------------------------------------

export interface TeacherInput {
  state: ConversationState;
  lastUserMessage: string;
  hint?: string;
}

export interface TeacherOutput {
  shouldIntervene: boolean;
  intervention?: {
    type: "explicacao" | "meta_pergunta" | "sugestao" | "resumo";
    content: string;
  };
}

// -----------------------------------------------------------------------------
// Turn History (Historico de Turnos para Visualizacao) - LEGADO
// -----------------------------------------------------------------------------

export interface TurnHistoryItem {
  turnNumber: number;
  node: DebateNode;
  utterances: Utterance[];
  userMessage: string;
  chosenPath?: string;
  timestamp: Date;
}

// -----------------------------------------------------------------------------
// History Tree (Árvore de Histórico com Branches)
// -----------------------------------------------------------------------------

export interface HistoryNode {
  id: string;
  parentId: string | null;
  children: string[]; // IDs dos filhos
  turnNumber: number;
  branchLabel?: string; // "principal", "alternativo 1", etc.

  // Dados do turno
  debateNode: DebateNode;
  utterances: Utterance[];
  userMessage: string;
  chosenPath?: string;
  timestamp: Date;

  // Estado completo para restaurar
  characters: Character[];
  pathOptions: PathOption[];
}

export interface HistoryTree {
  nodes: Record<string, HistoryNode>;
  currentNodeId: string | null;
  rootId: string | null;
}

// -----------------------------------------------------------------------------
// Debug Info (para visualizar prompts e respostas)
// -----------------------------------------------------------------------------

export interface LLMCall {
  id: string;
  agent: "director" | "director-setup" | "character" | "personality-generator";
  characterName?: string; // Para calls de personagem
  timestamp: Date;
  prompt: {
    system: string;
    user: string;
  };
  response: string; // JSON stringified da resposta
  durationMs?: number;
}

export interface TurnDebugInfo {
  turnNumber: number;
  timestamp: Date;
  calls: LLMCall[];
}
