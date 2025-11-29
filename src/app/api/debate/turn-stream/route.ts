import { NextRequest } from "next/server";
import {
  runDirectorWithLLM,
  runDirectorSetup,
  isFirstTurn,
} from "@/agents/director-llm";
import { buildContext, buildCharacterContext } from "@/lib/context";
import { streamCharactersForTurn } from "@/agents/character-stream";
import type {
  ConversationState,
  HistoryNode,
  PathOption,
  LLMCall,
  Character,
  CharacterIntent,
} from "@/domain/types";

// =============================================================================
// HELPER: Sortear metade dos personagens aleatoriamente
// =============================================================================

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function selectRandomHalf(characters: Character[]): Character[] {
  const count = Math.floor(characters.length / 2);
  const shuffled = shuffleArray(characters);
  return shuffled.slice(0, count);
}

// =============================================================================
// HELPER: Gerar intents padrão para os personagens selecionados
// =============================================================================

function generateDefaultIntents(characters: Character[]): CharacterIntent[] {
  const intents: CharacterIntent[] = [];

  characters.forEach((char, index) => {
    if (index === 0) {
      intents.push({
        characterId: char.id,
        intent: "apresentar_argumento",
      });
    } else if (index === 1) {
      intents.push({
        characterId: char.id,
        intent: "criticar",
        targetCharacterId: characters[0].id,
      });
    } else if (index % 3 === 0) {
      intents.push({
        characterId: char.id,
        intent: "conciliar",
      });
    } else if (index % 3 === 1) {
      intents.push({
        characterId: char.id,
        intent: "contextualizar",
      });
    } else {
      intents.push({
        characterId: char.id,
        intent: "defender",
      });
    }
  });

  return intents;
}

// =============================================================================
// SSE Helper: Enviar evento formatado
// =============================================================================

function formatSSE(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

// =============================================================================
// ROTA PRINCIPAL COM STREAMING
// =============================================================================

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { userMessage, state, recentHistory, chosenPath } = body as {
    userMessage: string;
    state: ConversationState;
    recentHistory?: HistoryNode[];
    chosenPath?: PathOption;
  };

  if (!userMessage || !state) {
    return new Response(
      JSON.stringify({ error: "userMessage e state são obrigatórios" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  // Criar stream de resposta
  const encoder = new TextEncoder();
  let controllerClosed = false;

  const stream = new ReadableStream({
    async start(controller) {
      const safeEnqueue = (data: Uint8Array) => {
        if (!controllerClosed) {
          try {
            controller.enqueue(data);
          } catch {
            // Controller já fechado, ignorar
          }
        }
      };

      const safeClose = () => {
        if (!controllerClosed) {
          controllerClosed = true;
          try {
            controller.close();
          } catch {
            // Já fechado
          }
        }
      };

      try {
        const debugCalls: LLMCall[] = [];

        // Montar contexto a partir do histórico
        const context = recentHistory
          ? buildContext(recentHistory, chosenPath)
          : "";
        const characterContext = recentHistory
          ? buildCharacterContext(recentHistory, chosenPath, state.characters)
          : "";

        let updatedState: ConversationState;
        let pathOptions: PathOption[];
        let activeCharacters: Character[];
        let characterIntents: CharacterIntent[];
        let teacherHint: string | null = null;

        // =====================================================================
        // SETUP MODE (Turno 0): Criar 20 personagens
        // =====================================================================
        if (isFirstTurn(state)) {
          safeEnqueue(
            encoder.encode(formatSSE("status", { phase: "director-setup" }))
          );

          const setupResult = await runDirectorSetup(userMessage);
          debugCalls.push(setupResult.debugCall);

          activeCharacters = setupResult.allCharacters.filter((c) =>
            setupResult.activeCharacterIds.includes(c.id)
          );
          characterIntents = generateDefaultIntents(activeCharacters);

          updatedState = {
            ...state,
            currentNode: setupResult.node,
            characters: setupResult.allCharacters,
          };

          pathOptions = setupResult.pathOptions;
          teacherHint = setupResult.shouldInvokeTeacher
            ? setupResult.teacherHint ?? null
            : null;

          // Enviar info do setup
          safeEnqueue(
            encoder.encode(
              formatSSE("setup", {
                updatedState,
                pathOptions,
                activeCharacterIds: setupResult.activeCharacterIds,
                teacherHint,
                debugCalls,
              })
            )
          );
        } else {
          // ===================================================================
          // NORMAL MODE (Turnos 1+): Sortear metade dos personagens
          // ===================================================================
          safeEnqueue(
            encoder.encode(formatSSE("status", { phase: "director" }))
          );

          activeCharacters = selectRandomHalf(state.characters);
          const activeCharacterIds = activeCharacters.map((c) => c.id);

          const directorResult = await runDirectorWithLLM(
            { userMessage, state },
            activeCharacters,
            context,
            chosenPath ? { label: chosenPath.label, description: chosenPath.description } : undefined
          );
          debugCalls.push(directorResult.debugCall);

          // Validar intents
          const validCharacterIds = new Set(activeCharacterIds);
          const correctedIntents =
            directorResult.output.characterIntents.filter((intent) =>
              validCharacterIds.has(intent.characterId)
            );

          const intentCharacterIds = new Set(
            correctedIntents.map((i) => i.characterId)
          );
          const missingCharacters = activeCharacters.filter(
            (c) => !intentCharacterIds.has(c.id)
          );
          const missingIntents = generateDefaultIntents(missingCharacters);

          characterIntents = [...correctedIntents, ...missingIntents];

          updatedState = {
            ...state,
            currentNode: {
              ...directorResult.output.updatedNode,
              activeCharacterIds,
            },
          };

          pathOptions = directorResult.output.pathOptions;
          teacherHint = directorResult.output.shouldInvokeTeacher
            ? directorResult.output.teacherHint ?? null
            : null;

          // Enviar info do director
          safeEnqueue(
            encoder.encode(
              formatSSE("director", {
                updatedState,
                pathOptions,
                activeCharacterIds,
                teacherHint,
                debugCalls,
              })
            )
          );
        }

        // =====================================================================
        // GERAR FALAS DOS PERSONAGENS COM STREAMING
        // =====================================================================
        safeEnqueue(
          encoder.encode(formatSSE("status", { phase: "characters" }))
        );

        // Mapear intents por characterId para lookup rápido
        const intentMap = new Map(
          characterIntents.map((i) => [i.characterId, i.intent])
        );

        // Callback para enviar cada utterance assim que chegar
        const onUtterance = (
          utterance: {
            characterId: string;
            miniSpeech: string;
            summary: string;
          },
          debugCall: LLMCall
        ) => {
          // Adicionar o intent ao utterance
          const utteranceWithIntent = {
            ...utterance,
            intent: intentMap.get(utterance.characterId),
          };
          safeEnqueue(
            encoder.encode(
              formatSSE("utterance", {
                utterance: utteranceWithIntent,
                debugCall,
              })
            )
          );
        };

        // Passa userMessage aos personagens apenas se o usuário digitou algo (não apenas escolheu caminho)
        const userInputForCharacters = userMessage && userMessage.trim() ? userMessage : undefined;

        await streamCharactersForTurn(
          updatedState,
          characterIntents,
          activeCharacters,
          onUtterance,
          characterContext,
          userInputForCharacters
        );

        // Sinalizar fim
        safeEnqueue(encoder.encode(formatSSE("done", {})));
        safeClose();
      } catch (error) {
        console.error("Erro no streaming:", error);
        safeEnqueue(
          encoder.encode(
            formatSSE("error", {
              message:
                error instanceof Error ? error.message : "Erro desconhecido",
            })
          )
        );
        safeClose();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
