import { zodResponseFormat } from "openai/helpers/zod";
import { getOpenAI } from "../lib/openai";
import {
  DirectorOutputSchema,
  DirectorSetupOutputSchema,
} from "./schemas/director";
import { characters as legacyCharacters } from "../domain/fixtures";
import type {
  DirectorInput,
  DirectorOutput,
  ConversationState,
  Character,
  CharacterIntent,
  PathOption,
  DebateNode,
  LLMCall,
} from "../domain/types";

// =============================================================================
// SETUP MODE (Turno 0 - gera tudo do zero)
// =============================================================================

const SETUP_SYSTEM_PROMPT = `Você é o DIRETOR DE DEBATE de um jogo educativo sobre política brasileira.

O usuário está INICIANDO uma nova sessão. Sua tarefa é:

1. EXTRAIR o tema político da mensagem do usuário
2. DEFINIR um foco específico para começar o debate
3. CRIAR 2-4 personagens relevantes para este tema
4. DEFINIR as intenções iniciais de cada personagem
5. SUGERIR 3-5 caminhos para o usuário explorar

## Regras para Personagens
- Mínimo 2, máximo 4 personagens
- Espectros políticos DIVERSOS (não repetir o mesmo)
- Pelo menos 1 com tom "tecnico" e 1 com tom "popular"
- Nomes fictícios brasileiros ÚNICOS (cada personagem DEVE ter um nome diferente)
- Descrição relacionada ao tema (1-2 frases)
- 3 goals específicos para este tema (não genéricos)

## Regras Gerais
- Seja neutro e educativo - represente múltiplos pontos de vista
- A disputa central deve mostrar tensão real entre visões opostas
- Caminhos devem ser variados (aprofundar, explicar, mudar perspectiva)
- Comece sempre no nível "basico" e modo "confronto"`;

interface SetupResult {
  node: DebateNode;
  characters: Character[];
  characterIntents: CharacterIntent[];
  pathOptions: PathOption[];
  shouldInvokeTeacher: boolean;
  teacherHint?: string;
  debugCall: LLMCall;
}

export async function runDirectorSetup(
  userMessage: string
): Promise<SetupResult> {
  const userPrompt = `O usuário iniciou com a seguinte mensagem:

"${userMessage}"

Crie o debate inicial.`;

  const startTime = Date.now();

  const completion = await getOpenAI().chat.completions.parse({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: SETUP_SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
    response_format: zodResponseFormat(
      DirectorSetupOutputSchema,
      "director_setup"
    ),
    temperature: 0.7,
  });

  const durationMs = Date.now() - startTime;
  const parsed = completion.choices[0]?.message?.parsed;

  if (!parsed) {
    throw new Error("Falha ao parsear resposta do setup");
  }

  const timestamp = Date.now();

  // Criar debug call
  const debugCall: LLMCall = {
    id: `llm-setup-${timestamp}`,
    agent: "director-setup",
    timestamp: new Date(),
    prompt: {
      system: SETUP_SYSTEM_PROMPT,
      user: userPrompt,
    },
    response: JSON.stringify(parsed, null, 2),
    durationMs,
  };

  // Gerar IDs para personagens
  const characters: Character[] = parsed.generatedCharacters.map((c, i) => ({
    id: `char-${timestamp}-${i}`,
    name: c.name,
    spectrum: c.spectrum,
    tone: c.tone,
    description: c.description,
    goals: c.goals,
  }));

  // Mapear intents para IDs reais
  const characterIntents: CharacterIntent[] = parsed.characterIntents.map(
    (ci) => ({
      characterId: characters[ci.characterIndex]?.id || characters[0].id,
      intent: ci.intent,
      targetCharacterId:
        ci.targetCharacterIndex !== null
          ? characters[ci.targetCharacterIndex]?.id
          : undefined,
    })
  );

  // Gerar node com IDs
  const node: DebateNode = {
    id: `node-${timestamp}`,
    topic: parsed.generatedNode.topic,
    focus: parsed.generatedNode.focus,
    depthLevel: parsed.generatedNode.depthLevel,
    sceneMode: parsed.generatedNode.sceneMode,
    activeCharacterIds: characters.map((c) => c.id),
    pedagogicObjective: parsed.generatedNode.pedagogicObjective,
    centralDispute: parsed.generatedNode.centralDispute ?? undefined,
  };

  // Gerar pathOptions com IDs
  const pathOptions: PathOption[] = parsed.pathOptions.map((p, i) => ({
    id: `path-${timestamp}-${i}`,
    label: p.label,
    description: p.description,
    type: p.type,
    targetNodeHint: `node-${p.type}-${timestamp}`,
  }));

  return {
    node,
    characters,
    characterIntents,
    pathOptions,
    shouldInvokeTeacher: parsed.shouldInvokeTeacher,
    teacherHint: parsed.teacherHint ?? undefined,
    debugCall,
  };
}

// =============================================================================
// NORMAL MODE (Turnos 1+ - usa personagens existentes)
// =============================================================================

function buildNormalSystemPrompt(characters: Character[]): string {
  return `Você é o DIRETOR DE DEBATE de um jogo educativo sobre política brasileira.

## Seu Trabalho
Dado o estado atual da conversa e a mensagem do usuário, você deve decidir:
1. Qual o novo estado do debate (tema, foco, nível de profundidade)
2. Quais personagens devem falar e com qual intenção
3. Quais caminhos oferecer ao usuário para continuar

## Personagens Disponíveis
${JSON.stringify(
  characters.map((c) => ({
    id: c.id,
    name: c.name,
    spectrum: c.spectrum,
    tone: c.tone,
    description: c.description,
  })),
  null,
  2
)}

## Regras Importantes
- Sempre selecione 2-3 personagens de espectros políticos DIFERENTES
- Gere 3-5 caminhos variados (aprofundar, explicar, mudar perspectiva, etc)
- Se o usuário demonstrar dúvida ou pedir explicação, ative shouldInvokeTeacher
- Seja neutro e educativo - NUNCA seja tendencioso para nenhum lado
- Use IDs válidos dos personagens listados acima
- O foco deve ser específico e relacionado ao tema
- A disputa central deve mostrar os dois lados do debate`;
}

interface DirectorResult {
  output: DirectorOutput;
  debugCall: LLMCall;
}

export async function runDirectorWithLLM(
  input: DirectorInput,
  context?: string // Contexto dos turnos anteriores
): Promise<DirectorResult> {
  const { userMessage, state } = input;

  // Usar personagens do state ou fallback para legado
  const availableCharacters =
    state.characters.length > 0 ? state.characters : legacyCharacters;

  const systemPrompt = buildNormalSystemPrompt(availableCharacters);
  let userPrompt = "";

  // Adicionar contexto se disponível
  if (context) {
    userPrompt += `## Contexto do Debate (o que foi dito antes)\n${context}\n\n`;
  }

  userPrompt += `## Estado Atual do Debate
${JSON.stringify(state.currentNode, null, 2)}

## Personagens ativos
${availableCharacters.map((c) => c.name).join(", ")}

## Mensagem do Usuário
"${userMessage}"

Decida o próximo passo do debate. Leve em conta o contexto anterior para manter continuidade.`;

  const startTime = Date.now();

  const completion = await getOpenAI().chat.completions.parse({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    response_format: zodResponseFormat(DirectorOutputSchema, "director_output"),
    temperature: 0.7,
  });

  const durationMs = Date.now() - startTime;
  const parsed = completion.choices[0]?.message?.parsed;

  if (!parsed) {
    throw new Error("Falha ao parsear resposta do modelo");
  }

  const timestamp = Date.now();

  // Criar debug call
  const debugCall: LLMCall = {
    id: `llm-director-${timestamp}`,
    agent: "director",
    timestamp: new Date(),
    prompt: {
      system: systemPrompt,
      user: userPrompt,
    },
    response: JSON.stringify(parsed, null, 2),
    durationMs,
  };

  return {
    output: {
      updatedNode: {
        id: `node-${timestamp}`,
        topic: parsed.updatedNode.topic,
        focus: parsed.updatedNode.focus,
        depthLevel: parsed.updatedNode.depthLevel,
        sceneMode: parsed.updatedNode.sceneMode,
        activeCharacterIds: parsed.updatedNode.activeCharacterIds,
        pedagogicObjective: parsed.updatedNode.pedagogicObjective,
        centralDispute: parsed.updatedNode.centralDispute ?? undefined,
      },
      characterIntents: parsed.characterIntents.map((ci) => ({
        characterId: ci.characterId,
        intent: ci.intent,
        targetCharacterId: ci.targetCharacterId ?? undefined,
      })),
      pathOptions: parsed.pathOptions.map((p, i) => ({
        id: `path-${timestamp}-${i}`,
        label: p.label,
        description: p.description,
        type: p.type,
        targetNodeHint: `node-${p.type}-${timestamp}`,
      })),
      shouldInvokeTeacher: parsed.shouldInvokeTeacher,
      teacherHint: parsed.teacherHint ?? undefined,
    },
    debugCall,
  };
}

// =============================================================================
// HELPER: Detectar primeiro turno
// =============================================================================

export function isFirstTurn(state: ConversationState): boolean {
  return state.characters.length === 0;
}
