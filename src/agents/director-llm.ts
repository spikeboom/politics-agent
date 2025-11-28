import { zodResponseFormat } from "openai/helpers/zod";
import { getOpenAI } from "../lib/openai";
import {
  DirectorOutputSchema,
  DirectorSetupOutputSchema,
} from "./schemas/director";
import { characters as legacyCharacters } from "../domain/fixtures";
import type { PoliticalPersonality } from "../domain/personalities";
import type {
  DirectorInput,
  DirectorOutput,
  ConversationState,
  Character,
  CharacterIntent,
  PathOption,
  DebateNode,
  LLMCall,
  CharacterSwap,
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
- EXATAMENTE 6 personagens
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

function buildNormalSystemPrompt(
  characters: Character[],
  personalityPool?: PoliticalPersonality[]
): string {
  let prompt = `Você é o DIRETOR DE DEBATE de um jogo educativo sobre política brasileira.

## Seu Trabalho
Dado o estado atual da conversa e a mensagem do usuário, você deve decidir:
1. Qual o novo estado do debate (tema, foco, nível de profundidade)
2. Quais personagens devem falar e com qual intenção
3. Se deve TROCAR algum personagem por outro do pool (para trazer perspectivas novas)
4. Quais caminhos oferecer ao usuário para continuar

## Personagens Atualmente no Debate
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
)}`;

  // Adicionar pool de personalidades disponíveis para troca
  if (personalityPool && personalityPool.length > 0) {
    // Filtrar personalidades que não estão no debate atual
    const currentSpectrums = characters.map((c) => c.spectrum);
    const availableForSwap = personalityPool.filter(
      (p) => !currentSpectrums.includes(p.id as any)
    );

    if (availableForSwap.length > 0) {
      prompt += `

## Pool de Personalidades Disponíveis para Troca
OBRIGATÓRIO: Você DEVE usar characterSwap para trocar UM personagem A CADA TURNO!
Isso mantém o debate dinâmico e traz perspectivas novas constantemente.
Escolha o personagem que menos contribuiu ou que já falou bastante para sair.

${JSON.stringify(
  availableForSwap.map((p) => ({
    id: p.id,
    label: p.label,
    description: p.description,
    coreBelief: p.coreBelief,
    defaultTone: p.defaultTone,
  })),
  null,
  2
)}`;
    }
  }

  prompt += `

## Regras Importantes
- Sempre selecione 2-3 personagens de espectros políticos DIFERENTES
- SEMPRE faça uma troca de personagem (characterSwap) a cada turno - OBRIGATÓRIO!
- Gere 3-5 caminhos variados (aprofundar, explicar, mudar perspectiva, etc)
- Se o usuário demonstrar dúvida ou pedir explicação, ative shouldInvokeTeacher
- Seja neutro e educativo - NUNCA seja tendencioso para nenhum lado
- Use IDs válidos dos personagens listados acima
- O foco deve ser específico e relacionado ao tema
- A disputa central deve mostrar os dois lados do debate

## Sobre Troca de Personagens (characterSwap) - OBRIGATÓRIO!
- SEMPRE defina characterSwap a cada turno (NUNCA deixe null)
- O personagem indicado SAI e entra um NOVO baseado na personalidade do pool
- O novo personagem deve ter nome brasileiro ÚNICO e goals relevantes ao tema atual
- Use o ID de um personagem EXISTENTE em removeCharacterId`;

  return prompt;
}

interface DirectorResult {
  output: DirectorOutput;
  debugCall: LLMCall;
}

export async function runDirectorWithLLM(
  input: DirectorInput,
  context?: string, // Contexto dos turnos anteriores
  personalityPool?: PoliticalPersonality[] // Pool de personalidades para rotação
): Promise<DirectorResult> {
  const { userMessage, state } = input;

  // Usar personagens do state ou fallback para legado
  const availableCharacters =
    state.characters.length > 0 ? state.characters : legacyCharacters;

  const systemPrompt = buildNormalSystemPrompt(availableCharacters, personalityPool);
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

Decida o próximo passo do debate. Leve em conta o contexto anterior para manter continuidade.
${personalityPool && personalityPool.length > 0 ? "Considere se é hora de trocar algum personagem por outro do pool para trazer novas perspectivas." : ""}`;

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
      characterSwap: parsed.characterSwap
        ? {
            removeCharacterId: parsed.characterSwap.removeCharacterId,
            newCharacter: {
              personalityId: parsed.characterSwap.newCharacter.personalityId,
              name: parsed.characterSwap.newCharacter.name,
              description: parsed.characterSwap.newCharacter.description,
              goals: parsed.characterSwap.newCharacter.goals,
            },
          }
        : undefined,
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
