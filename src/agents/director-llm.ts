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
// PROMPTS COMPARTILHADOS
// =============================================================================

const DIRECTOR_ROLE = `Você é o DIRETOR DE DEBATE de um jogo educativo sobre política brasileira.`;

const PATH_OPTIONS_RULES = `## Regras para CAMINHOS (6-10 opções)
Os caminhos devem ser PERGUNTAS ou AÇÕES CONCRETAS baseadas no debate, NÃO categorias abstratas.

Tipos de caminhos (misture todos):

1. PERGUNTAS CONCRETAS que surgiram do tema:
   - "E se privatizar a saúde? Quais seriam os efeitos?"
   - "Como funciona o modelo nórdico na prática?"
   - "O que acontece se o Estado não intervir na economia?"

2. SEGUIR UMA FALA de personagem (use o nome real do personagem):
   - "[Nome] disse que impostos são roubo - discutir isso"
   - "[Nome] defendeu regulação estatal - ouvir contra-argumentos"
   - "Aprofundar a ideia de [Nome] sobre X"

3. TENSÕES NÃO RESOLVIDAS entre visões:
   - "Estado mínimo vs Estado social - quem tem razão?"
   - "Liberdade individual vs Bem coletivo - como equilibrar?"
   - "Mercado livre vs Regulação - qual funciona melhor?"

4. AÇÕES NATURAIS do usuário:
   - "Me dá um exemplo prático disso"
   - "Simplifica essa discussão pra mim"
   - "Quero ouvir uma visão mais radical"
   - "Alguém pode defender o outro lado?"

IMPORTANTE: Cada label deve ser uma frase completa e específica ao contexto do debate, não um tipo genérico como "aprofundar" ou "mudar perspectiva".`;

// =============================================================================
// SETUP MODE (Turno 0 - gera 20 personagens para a sessão)
// =============================================================================

const SETUP_SYSTEM_PROMPT = `${DIRECTOR_ROLE}

O usuário está INICIANDO uma nova sessão. Sua tarefa é:

1. EXTRAIR o tema político da mensagem do usuário
2. DEFINIR um foco específico para começar o debate
3. CRIAR 20 personagens para a sessão (10 clássicos + 10 malucos)
4. SUGERIR quais 10 devem participar do primeiro turno
5. SUGERIR 3-5 caminhos para o usuário explorar

## Regras para Personagens CLÁSSICOS (10)
- Espectros políticos tradicionais: liberal, socialdemocrata, conservador, libertario, progressista, centrista
- Pode repetir espectros, mas com personalidades DIFERENTES
- Variar tons entre: moderado, inflamado, tecnico, popular
- Nomes fictícios brasileiros ÚNICOS (NUNCA repetir nomes)
- Descrição relacionada ao tema (1-2 frases)
- 3 goals específicos para este tema

## Regras para Personagens MALUCOS (10)
- Espectros políticos CRIATIVOS e INUSITADOS
- Combinações inesperadas de ideologias (ex: anarco-monarquista, eco-capitalista-radical, tecnocrata-místico)
- Contradições internas interessantes e divertidas
- Posições políticas coerentes (mesmo que incomuns)
- Relevantes para o contexto político brasileiro
- Nomes fictícios brasileiros ÚNICOS
- Descrição explicando a combinação inusitada (1-2 frases)
- 3 goals específicos que refletem sua visão única

## Exemplos de Espectros Malucos (crie NOVOS, não use esses):
- "anarco-monarquista" (quer abolir estado mas ter rei simbólico)
- "eco-capitalista-radical" (mercado livre + multa pesada pra poluidor)
- "tecnocrata-mistico" (decisões baseadas em dados + astrologia)
- "conservador-psicodelico" (tradição + expansão de consciência)
- "socialista-de-mercado" (propriedade coletiva + competição livre)

## Regras Gerais
- Seja neutro e educativo - represente múltiplos pontos de vista
- A disputa central deve mostrar tensão real entre visões opostas
- Comece sempre no nível "basico" e modo "confronto"
- TODOS os 20 nomes devem ser ÚNICOS
- SEMPRE ative shouldInvokeTeacher = true e forneça um teacherHint educativo
- O teacherHint deve ser uma dica pedagógica curta (1-2 frases) que introduza o tema e ajude o usuário a entender o debate

${PATH_OPTIONS_RULES}`;

interface SetupResult {
  node: DebateNode;
  allCharacters: Character[]; // Todos os 20 personagens da sessão
  activeCharacterIds: string[]; // IDs dos 10 que participam do primeiro turno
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

Crie o debate inicial com 20 personagens (10 clássicos + 10 malucos).
Sugira quais 10 devem participar do primeiro turno.`;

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
    temperature: 0.8, // Mais criatividade para personagens malucos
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

  // Gerar IDs para personagens CLÁSSICOS (índices 0-9)
  const classicCharacters: Character[] = parsed.classicCharacters.map((c, i) => ({
    id: `char-classic-${timestamp}-${i}`,
    name: c.name,
    spectrum: c.spectrum,
    tone: c.tone,
    description: c.description,
    goals: c.goals,
    isClassic: true,
  }));

  // Gerar IDs para personagens MALUCOS (índices 10-19)
  const crazyCharacters: Character[] = parsed.crazyCharacters.map((c, i) => ({
    id: `char-crazy-${timestamp}-${i}`,
    name: c.name,
    spectrum: c.spectrum, // Espectro criativo como string livre
    tone: c.tone,
    description: c.description,
    goals: c.goals,
    isClassic: false,
  }));

  // Combinar todos os 20 personagens
  const allCharacters = [...classicCharacters, ...crazyCharacters];

  // Mapear índices do LLM para IDs reais dos participantes do primeiro turno
  const activeCharacterIds = parsed.initialParticipantIndices.map((idx) => {
    if (idx < 10) {
      return classicCharacters[idx]?.id || classicCharacters[0].id;
    } else {
      return crazyCharacters[idx - 10]?.id || crazyCharacters[0].id;
    }
  });

  // Gerar node com IDs dos participantes do primeiro turno
  const node: DebateNode = {
    id: `node-${timestamp}`,
    topic: parsed.generatedNode.topic,
    focus: parsed.generatedNode.focus,
    depthLevel: parsed.generatedNode.depthLevel,
    sceneMode: parsed.generatedNode.sceneMode,
    activeCharacterIds,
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
    allCharacters,
    activeCharacterIds,
    pathOptions,
    shouldInvokeTeacher: parsed.shouldInvokeTeacher,
    teacherHint: parsed.teacherHint ?? undefined,
    debugCall,
  };
}

// =============================================================================
// NORMAL MODE (Turnos 1+ - usa personagens existentes, sorteio feito no código)
// =============================================================================

function buildNormalSystemPrompt(
  activeCharacters: Character[] // Só os personagens sorteados para este turno
): string {
  return `${DIRECTOR_ROLE}

## Seu Trabalho
Dado o estado atual da conversa e a mensagem do usuário, você deve decidir:
1. Qual o novo estado do debate (tema, foco, nível de profundidade)
2. Quais dos personagens ATIVOS devem falar e com qual intenção
3. Quais caminhos oferecer ao usuário para continuar

## IMPORTANTE: Responda ao Usuário
A mensagem do usuário é o CENTRO do próximo turno. Você DEVE:
- Se o usuário fez uma PERGUNTA: ajuste o foco para responder essa pergunta, os personagens devem abordar o que foi perguntado
- Se o usuário fez um COMENTÁRIO ou deu uma OPINIÃO: os personagens devem reagir a isso, concordando, discordando ou expandindo
- Se o usuário pediu para EXPLORAR algo específico: mude o foco do debate para esse aspecto
- Se o usuário escolheu um CAMINHO sugerido: siga a direção indicada

O debate deve SEMPRE evoluir na direção que o usuário indicou, não ignorar o que ele disse.

## Personagens ATIVOS neste turno (já sorteados pelo sistema)
${JSON.stringify(
  activeCharacters.map((c) => ({
    id: c.id,
    name: c.name,
    spectrum: c.spectrum,
    tone: c.tone,
    description: c.description,
    isClassic: c.isClassic,
  })),
  null,
  2
)}

## Regras Importantes
- TODOS os personagens listados acima devem falar (foram sorteados para este turno)
- Defina characterIntents para TODOS eles
- SEMPRE ative shouldInvokeTeacher = true e forneça um teacherHint educativo
- O teacherHint deve ser uma dica pedagógica curta (1-2 frases) que ajude o usuário a entender melhor o debate
- Seja neutro e educativo - NUNCA seja tendencioso para nenhum lado
- Use IDs válidos dos personagens listados acima
- O foco deve ser específico e relacionado ao tema E ao que o usuário perguntou/comentou
- A disputa central deve mostrar os dois lados do debate
- Aproveite a diversidade entre personagens clássicos e malucos para enriquecer o debate

${PATH_OPTIONS_RULES}`;
}

interface DirectorResult {
  output: DirectorOutput;
  debugCall: LLMCall;
}

export async function runDirectorWithLLM(
  input: DirectorInput,
  activeCharacters: Character[], // Personagens sorteados para este turno
  context?: string, // Contexto dos turnos anteriores
  chosenPath?: { label: string; description: string } // Caminho escolhido pelo usuário (se houver)
): Promise<DirectorResult> {
  const { userMessage, state } = input;

  const systemPrompt = buildNormalSystemPrompt(activeCharacters);
  let userPrompt = "";

  // Adicionar contexto se disponível
  if (context) {
    userPrompt += `## Contexto do Debate (o que foi dito antes)\n${context}\n\n`;
  }

  userPrompt += `## Estado Atual do Debate
${JSON.stringify(state.currentNode, null, 2)}

## Personagens ativos neste turno
${activeCharacters.map((c) => `- ${c.name} (${c.spectrum})`).join("\n")}

`;

  // Diferenciar entre input do usuário vs caminho escolhido
  if (userMessage && userMessage.trim()) {
    userPrompt += `## PERGUNTA/COMENTÁRIO DO USUÁRIO (IMPORTANTE!)
O usuário digitou: "${userMessage}"

Os personagens DEVEM responder diretamente a isso. Ajuste o foco do debate para abordar o que o usuário perguntou ou comentou.`;
  } else if (chosenPath) {
    userPrompt += `## Caminho Escolhido pelo Usuário
O usuário escolheu seguir: "${chosenPath.label}"
Descrição: ${chosenPath.description}

Siga essa direção no debate.`;
  }

  userPrompt += `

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
