import { NextRequest, NextResponse } from "next/server";
import {
  runDirectorWithLLM,
  runDirectorSetup,
  isFirstTurn,
} from "@/agents/director-llm";
import { runCharactersForTurn } from "@/agents/character-llm";
import { buildContext, buildCharacterContext } from "@/lib/context";
import type { ConversationState, HistoryNode, PathOption, LLMCall, Character, CharacterIntent } from "@/domain/types";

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
  // Sortear metade dos personagens (10 de 20)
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
      // Primeiro personagem apresenta argumento
      intents.push({
        characterId: char.id,
        intent: "apresentar_argumento",
      });
    } else if (index === 1) {
      // Segundo personagem critica o primeiro
      intents.push({
        characterId: char.id,
        intent: "criticar",
        targetCharacterId: characters[0].id,
      });
    } else if (index % 3 === 0) {
      // A cada 3, alguém tenta conciliar
      intents.push({
        characterId: char.id,
        intent: "conciliar",
      });
    } else if (index % 3 === 1) {
      // Contextualiza
      intents.push({
        characterId: char.id,
        intent: "contextualizar",
      });
    } else {
      // Defende sua posição
      intents.push({
        characterId: char.id,
        intent: "defender",
      });
    }
  });

  return intents;
}

// =============================================================================
// ROTA PRINCIPAL
// =============================================================================

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userMessage, state, recentHistory, chosenPath } = body as {
      userMessage: string;
      state: ConversationState;
      recentHistory?: HistoryNode[];
      chosenPath?: PathOption;
    };

    if (!userMessage || !state) {
      return NextResponse.json(
        { error: "userMessage e state são obrigatórios" },
        { status: 400 }
      );
    }

    // Montar contexto a partir do histórico
    const context = recentHistory
      ? buildContext(recentHistory, chosenPath)
      : "";
    const characterContext = recentHistory
      ? buildCharacterContext(recentHistory, chosenPath, state.characters)
      : "";

    // Coletar debug calls
    const debugCalls: LLMCall[] = [];

    // =========================================================================
    // SETUP MODE (Turno 0): Criar 20 personagens
    // =========================================================================
    if (isFirstTurn(state)) {
      const setupResult = await runDirectorSetup(userMessage);
      debugCalls.push(setupResult.debugCall);

      // Pegar os personagens ativos do primeiro turno (sugeridos pelo LLM)
      const activeCharacters = setupResult.allCharacters.filter(
        (c) => setupResult.activeCharacterIds.includes(c.id)
      );

      // Gerar intents padrão para os personagens ativos
      const characterIntents = generateDefaultIntents(activeCharacters);

      // Criar estado com TODOS os 20 personagens
      const updatedState: ConversationState = {
        ...state,
        currentNode: setupResult.node,
        characters: setupResult.allCharacters, // Todos os 20!
      };

      // Gerar falas apenas dos personagens ativos
      const charactersResult = await runCharactersForTurn(
        updatedState,
        characterIntents,
        activeCharacters
      );
      debugCalls.push(...charactersResult.debugCalls);

      return NextResponse.json({
        utterances: charactersResult.utterances,
        pathOptions: setupResult.pathOptions,
        updatedState,
        generatedCharacters: setupResult.allCharacters,
        activeCharacterIds: setupResult.activeCharacterIds,
        teacherHint: setupResult.shouldInvokeTeacher
          ? setupResult.teacherHint
          : null,
        debugCalls,
      });
    }

    // =========================================================================
    // NORMAL MODE (Turnos 1+): Sortear metade dos personagens
    // =========================================================================

    // 1. Sortear 10 personagens aleatoriamente entre os 20
    const activeCharacters = selectRandomHalf(state.characters);
    const activeCharacterIds = activeCharacters.map((c) => c.id);

    // 2. Chamar o Director com os personagens sorteados
    const directorResult = await runDirectorWithLLM(
      { userMessage, state },
      activeCharacters,
      context
    );
    debugCalls.push(directorResult.debugCall);

    // 3. Validar que os intents usam apenas personagens ativos
    const validCharacterIds = new Set(activeCharacterIds);
    const correctedIntents = directorResult.output.characterIntents
      .filter((intent) => validCharacterIds.has(intent.characterId));

    // Se faltou algum personagem nos intents, gerar intent padrão para ele
    const intentCharacterIds = new Set(correctedIntents.map((i) => i.characterId));
    const missingCharacters = activeCharacters.filter(
      (c) => !intentCharacterIds.has(c.id)
    );
    const missingIntents = generateDefaultIntents(missingCharacters);

    const finalIntents = [...correctedIntents, ...missingIntents];

    // 4. Atualizar estado (personagens continuam os mesmos 20)
    const updatedState: ConversationState = {
      ...state,
      currentNode: {
        ...directorResult.output.updatedNode,
        activeCharacterIds, // Atualizar quem está ativo
      },
    };

    // 5. Gerar falas dos personagens ativos
    const charactersResult = await runCharactersForTurn(
      updatedState,
      finalIntents,
      activeCharacters,
      characterContext
    );
    debugCalls.push(...charactersResult.debugCalls);

    return NextResponse.json({
      utterances: charactersResult.utterances,
      pathOptions: directorResult.output.pathOptions,
      updatedState,
      activeCharacterIds, // Informar frontend quais estão ativos
      teacherHint: directorResult.output.shouldInvokeTeacher
        ? directorResult.output.teacherHint
        : null,
      debugCalls,
    });
  } catch (error) {
    console.error("Erro no turno:", error);
    return NextResponse.json(
      { error: "Erro ao processar turno" },
      { status: 500 }
    );
  }
}
