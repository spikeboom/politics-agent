import { zodResponseFormat } from "openai/helpers/zod";
import { getOpenAI } from "../lib/openai";
import { CharacterTurnOutputSchema } from "./schemas/character";
import type {
  Character,
  CharacterIntent,
  ConversationState,
  Utterance,
  LLMCall,
} from "../domain/types";

interface CharacterResult {
  utterance: Utterance;
  debugCall: LLMCall;
}

function buildCharacterSystemPrompt(character: Character): string {
  return `Você é ${character.name}, um personagem em um debate político educativo.

## Sua Identidade
- Espectro político: ${character.spectrum}
- Tom de fala: ${character.tone}
- Descrição: ${character.description}

## Seus Objetivos
${character.goals.map((g) => `- ${g}`).join("\n")}

## Regras de Comportamento
- Fale SEMPRE em primeira pessoa
- Use o tom "${character.tone}": ${getToneGuidelines(character.tone)}
- Seja didático mas não professoral
- NUNCA cite partidos ou políticos reais contemporâneos
- Fundamente seus argumentos (dados, lógica, exemplos históricos)
- Termine com uma pergunta que provoque reflexão

## Formato do Mini-Discurso
- 3 a 7 linhas
- Linguagem acessível
- Um argumento central claro`;
}

function getToneGuidelines(tone: string): string {
  const guidelines: Record<string, string> = {
    moderado: "equilibrado, ponderado, reconhece pontos do outro lado",
    inflamado: "apaixonado, enfático, usa recursos retóricos fortes",
    tecnico: "preciso, usa dados e termos técnicos, analítico",
    popular: "linguagem simples, exemplos do cotidiano, direto ao ponto",
  };
  return guidelines[tone] || "equilibrado e claro";
}

function buildUserPrompt(
  character: Character,
  intent: CharacterIntent,
  state: ConversationState,
  targetCharacter?: Character,
  context?: string // Contexto do que foi dito antes
): string {
  const intentDescriptions: Record<string, string> = {
    apresentar_argumento: "Apresente seu argumento principal sobre o tema",
    criticar: targetCharacter
      ? `Critique o argumento de ${targetCharacter.name} (${targetCharacter.spectrum})`
      : "Critique o argumento oposto ao seu",
    conciliar: "Tente encontrar pontos em comum entre as visões",
    contextualizar: "Traga contexto histórico ou dados relevantes",
    perguntar: "Faça uma pergunta provocativa sobre o tema",
    defender: "Defenda sua posição contra críticas",
  };

  let prompt = "";

  // Adicionar contexto do que foi dito antes
  if (context) {
    prompt += `## O que foi dito antes\n${context}\n\n`;
  }

  prompt += `## Contexto do Debate
Tema: ${state.currentNode.topic}
Foco atual: ${state.currentNode.focus}
Nível: ${state.currentNode.depthLevel}
${state.currentNode.centralDispute ? `Disputa central: ${state.currentNode.centralDispute}` : ""}

## Sua Tarefa
${intentDescriptions[intent.intent]}

${context ? "Leve em conta o que foi dito antes para manter continuidade e não repetir argumentos." : ""}

Gere seu mini-discurso agora.`;

  return prompt;
}

export async function runCharacterWithLLM(
  character: Character,
  intent: CharacterIntent,
  state: ConversationState,
  allCharacters: Character[],
  context?: string // Contexto do que foi dito antes
): Promise<CharacterResult> {
  const targetCharacter = intent.targetCharacterId
    ? allCharacters.find((c) => c.id === intent.targetCharacterId)
    : undefined;

  const systemPrompt = buildCharacterSystemPrompt(character);
  const userPrompt = buildUserPrompt(character, intent, state, targetCharacter, context);

  const startTime = Date.now();

  const completion = await getOpenAI().chat.completions.parse({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    response_format: zodResponseFormat(
      CharacterTurnOutputSchema,
      "character_turn"
    ),
    temperature: 0.8, // Mais criatividade para falas
  });

  const durationMs = Date.now() - startTime;
  const parsed = completion.choices[0]?.message?.parsed;

  if (!parsed) {
    throw new Error(`Falha ao gerar fala para ${character.name}`);
  }

  const timestamp = Date.now();

  const debugCall: LLMCall = {
    id: `llm-char-${character.id}-${timestamp}`,
    agent: "character",
    characterName: character.name,
    timestamp: new Date(),
    prompt: {
      system: systemPrompt,
      user: userPrompt,
    },
    response: JSON.stringify(parsed, null, 2),
    durationMs,
  };

  return {
    utterance: {
      characterId: character.id,
      miniSpeech: parsed.miniSpeech,
      summary: parsed.summary,
      keywords: parsed.keywords,
      questionToUser: parsed.questionToUser,
    },
    debugCall,
  };
}

interface CharactersResult {
  utterances: Utterance[];
  debugCalls: LLMCall[];
}

export async function runCharactersForTurn(
  state: ConversationState,
  intents: CharacterIntent[],
  characters: Character[],
  context?: string // Contexto do que foi dito antes
): Promise<CharactersResult> {
  const promises = intents.map((intent) => {
    const character = characters.find((c) => c.id === intent.characterId);
    if (!character) {
      throw new Error(`Personagem não encontrado: ${intent.characterId}`);
    }
    return runCharacterWithLLM(character, intent, state, characters, context);
  });

  const results = await Promise.all(promises);

  return {
    utterances: results.map((r) => r.utterance),
    debugCalls: results.map((r) => r.debugCall),
  };
}
