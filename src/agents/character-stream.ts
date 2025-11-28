import { getOpenAI } from "../lib/openai";
import type {
  Character,
  CharacterIntent,
  ConversationState,
  Utterance,
  LLMCall,
} from "../domain/types";

// =============================================================================
// Tipos para o streaming
// =============================================================================

interface CharacterSpeech {
  characterId: string;
  miniSpeech: string;
  summary: string;
  keywords: string[];
  questionToUser: string;
}

type OnUtteranceCallback = (utterance: Utterance, debugCall: LLMCall) => void;

// =============================================================================
// Helpers
// =============================================================================

function getToneGuidelines(tone: string): string {
  const guidelines: Record<string, string> = {
    moderado: "equilibrado, ponderado, reconhece pontos do outro lado",
    inflamado: "apaixonado, enfático, usa recursos retóricos fortes",
    tecnico: "preciso, usa dados e termos técnicos, analítico",
    popular: "linguagem simples, exemplos do cotidiano, direto ao ponto",
  };
  return guidelines[tone] || "equilibrado e claro";
}

function getIntentDescription(
  intent: CharacterIntent,
  targetCharacter?: Character
): string {
  const descriptions: Record<string, string> = {
    apresentar_argumento: "Apresente seu argumento principal sobre o tema",
    criticar: targetCharacter
      ? `Critique o argumento de ${targetCharacter.name} (${targetCharacter.spectrum})`
      : "Critique o argumento oposto ao seu",
    conciliar: "Tente encontrar pontos em comum entre as visões",
    contextualizar: "Traga contexto histórico ou dados relevantes",
    perguntar: "Faça uma pergunta provocativa sobre o tema",
    defender: "Defenda sua posição contra críticas",
  };
  return descriptions[intent.intent] || "Apresente sua posição";
}

// =============================================================================
// Build unified prompt for all characters
// =============================================================================

function buildUnifiedPrompt(
  characters: Character[],
  intents: CharacterIntent[],
  state: ConversationState,
  context?: string
): { system: string; user: string } {
  // Mapear intents por characterId
  const intentMap = new Map(intents.map((i) => [i.characterId, i]));

  // Construir descrição de cada personagem
  const charactersDescription = characters
    .map((char) => {
      const intent = intentMap.get(char.id);
      const targetChar = intent?.targetCharacterId
        ? characters.find((c) => c.id === intent.targetCharacterId)
        : undefined;
      const intentDesc = intent
        ? getIntentDescription(intent, targetChar)
        : "Apresente sua posição";

      return `
### ${char.name} (ID: ${char.id})
- Espectro: ${char.spectrum}
- Tom: ${char.tone} (${getToneGuidelines(char.tone)})
- Descrição: ${char.description}
- Objetivos: ${char.goals.join("; ")}
- Tarefa: ${intentDesc}`;
    })
    .join("\n");

  const system = `Você é um gerador de falas para um debate político educativo.
Você deve gerar as falas de TODOS os personagens listados abaixo.

## Regras Gerais
- Cada personagem fala em PRIMEIRA PESSOA
- Use o tom específico de cada personagem
- Seja didático mas não professoral
- NUNCA cite partidos ou políticos reais contemporâneos
- Fundamente argumentos com dados, lógica ou exemplos históricos
- Cada fala deve ter 3-7 linhas

## Formato de Saída OBRIGATÓRIO
Você DEVE retornar EXATAMENTE uma fala por linha, no formato JSON Lines.
Cada linha é um JSON completo e independente.
NÃO adicione vírgulas entre as linhas.
NÃO envolva em array ou objeto.

Exemplo de formato correto:
{"characterId": "id1", "miniSpeech": "Fala do personagem 1...", "summary": "Resumo", "keywords": ["palavra1", "palavra2"], "questionToUser": "Pergunta?"}
{"characterId": "id2", "miniSpeech": "Fala do personagem 2...", "summary": "Resumo", "keywords": ["palavra1", "palavra2"], "questionToUser": "Pergunta?"}

## Personagens para Gerar
${charactersDescription}`;

  let user = "";

  if (context) {
    user += `## O que foi dito antes no debate\n${context}\n\n`;
  }

  user += `## Contexto do Debate
Tema: ${state.currentNode.topic}
Foco atual: ${state.currentNode.focus}
Nível: ${state.currentNode.depthLevel}
${state.currentNode.centralDispute ? `Disputa central: ${state.currentNode.centralDispute}` : ""}

## Instruções
Gere as falas de TODOS os ${characters.length} personagens listados acima.
${context ? "Leve em conta o histórico para manter continuidade e não repetir argumentos." : ""}

Lembre-se: Uma linha JSON por personagem, sem vírgulas entre linhas.
Comece agora:`;

  return { system, user };
}

// =============================================================================
// Parse JSON Lines incrementalmente
// =============================================================================

function tryParseJsonLine(line: string): CharacterSpeech | null {
  const trimmed = line.trim();
  if (!trimmed || !trimmed.startsWith("{")) return null;

  try {
    const parsed = JSON.parse(trimmed);
    if (
      parsed.characterId &&
      parsed.miniSpeech &&
      parsed.summary &&
      parsed.keywords &&
      parsed.questionToUser
    ) {
      return parsed as CharacterSpeech;
    }
  } catch {
    // Linha incompleta, ignorar
  }
  return null;
}

// =============================================================================
// Stream characters - uma única requisição, emite conforme recebe
// =============================================================================

export async function streamCharactersForTurn(
  state: ConversationState,
  intents: CharacterIntent[],
  characters: Character[],
  onUtterance: OnUtteranceCallback,
  context?: string
): Promise<void> {
  const { system: systemPrompt, user: userPrompt } = buildUnifiedPrompt(
    characters,
    intents,
    state,
    context
  );

  const startTime = Date.now();

  const stream = await getOpenAI().chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.8,
    stream: true,
  });

  let buffer = "";
  const emittedCharacterIds = new Set<string>();

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content || "";
    buffer += content;

    // Tentar extrair linhas completas do buffer
    const lines = buffer.split("\n");

    // Manter a última linha (pode estar incompleta)
    buffer = lines.pop() || "";

    for (const line of lines) {
      const speech = tryParseJsonLine(line);
      if (speech && !emittedCharacterIds.has(speech.characterId)) {
        emittedCharacterIds.add(speech.characterId);

        const character = characters.find((c) => c.id === speech.characterId);
        const durationMs = Date.now() - startTime;

        const debugCall: LLMCall = {
          id: `llm-char-stream-${speech.characterId}-${Date.now()}`,
          agent: "character",
          characterName: character?.name || speech.characterId,
          timestamp: new Date(),
          prompt: {
            system: "(streaming - prompt unificado)",
            user: `Personagem: ${character?.name || speech.characterId}`,
          },
          response: JSON.stringify(speech, null, 2),
          durationMs,
        };

        onUtterance(
          {
            characterId: speech.characterId,
            miniSpeech: speech.miniSpeech,
            summary: speech.summary,
            keywords: speech.keywords,
            questionToUser: speech.questionToUser,
          },
          debugCall
        );
      }
    }
  }

  // Processar qualquer conteúdo restante no buffer
  if (buffer.trim()) {
    const speech = tryParseJsonLine(buffer);
    if (speech && !emittedCharacterIds.has(speech.characterId)) {
      const character = characters.find((c) => c.id === speech.characterId);
      const durationMs = Date.now() - startTime;

      const debugCall: LLMCall = {
        id: `llm-char-stream-${speech.characterId}-${Date.now()}`,
        agent: "character",
        characterName: character?.name || speech.characterId,
        timestamp: new Date(),
        prompt: {
          system: "(streaming - prompt unificado)",
          user: `Personagem: ${character?.name || speech.characterId}`,
        },
        response: JSON.stringify(speech, null, 2),
        durationMs,
      };

      onUtterance(
        {
          characterId: speech.characterId,
          miniSpeech: speech.miniSpeech,
          summary: speech.summary,
          keywords: speech.keywords,
          questionToUser: speech.questionToUser,
        },
        debugCall
      );
    }
  }
}
