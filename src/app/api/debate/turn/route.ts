import { NextRequest, NextResponse } from "next/server";
import {
  runDirectorWithLLM,
  runDirectorSetup,
  isFirstTurn,
} from "@/agents/director-llm";
import { runCharactersForTurn } from "@/agents/character-llm";
import { buildContext, buildCharacterContext } from "@/lib/context";
import type { ConversationState, HistoryNode, PathOption, LLMCall, Character, CharacterSwap } from "@/domain/types";
import type { PoliticalPersonality } from "@/domain/personalities";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userMessage, state, recentHistory, chosenPath, personalityPool } = body as {
      userMessage: string;
      state: ConversationState;
      recentHistory?: HistoryNode[]; // Últimos 3 turnos para contexto
      chosenPath?: PathOption; // Caminho escolhido pelo usuário
      personalityPool?: PoliticalPersonality[]; // Pool para rotação de personagens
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

    // Detectar primeiro turno (setup mode)
    if (isFirstTurn(state)) {
      // SETUP MODE: gerar tema, personagens, tudo do zero
      const setupResult = await runDirectorSetup(userMessage);
      debugCalls.push(setupResult.debugCall);

      // Criar estado atualizado com personagens gerados
      const updatedState: ConversationState = {
        ...state,
        currentNode: setupResult.node,
        characters: setupResult.characters,
      };

      // Gerar falas dos personagens
      const charactersResult = await runCharactersForTurn(
        updatedState,
        setupResult.characterIntents,
        setupResult.characters // passar personagens gerados
      );
      debugCalls.push(...charactersResult.debugCalls);

      return NextResponse.json({
        utterances: charactersResult.utterances,
        pathOptions: setupResult.pathOptions,
        updatedState,
        generatedCharacters: setupResult.characters,
        teacherHint: setupResult.shouldInvokeTeacher
          ? setupResult.teacherHint
          : null,
        debugCalls,
      });
    }

    // NORMAL MODE: usar personagens existentes
    const directorResult = await runDirectorWithLLM(
      { userMessage, state },
      context, // Passar contexto para o Director
      personalityPool // Passar pool para rotação
    );
    debugCalls.push(directorResult.debugCall);

    // Processar troca de personagem se houver
    let updatedCharacters = [...state.characters];
    let swappedCharacter: Character | undefined;
    let removedCharacterId: string | undefined;

    if (directorResult.output.characterSwap) {
      const swap = directorResult.output.characterSwap;
      const personality = personalityPool?.find(
        (p) => p.id === swap.newCharacter.personalityId
      );

      if (personality) {
        // Criar novo personagem baseado na personalidade
        const newChar: Character = {
          id: `char-swap-${Date.now()}`,
          name: swap.newCharacter.name,
          spectrum: personality.id as Character["spectrum"],
          tone: personality.defaultTone,
          description: swap.newCharacter.description,
          goals: swap.newCharacter.goals,
        };

        // Guardar ID removido para atualizar intents
        removedCharacterId = swap.removeCharacterId;

        // Remover personagem antigo e adicionar novo
        updatedCharacters = updatedCharacters.filter(
          (c) => c.id !== swap.removeCharacterId
        );
        updatedCharacters.push(newChar);
        swappedCharacter = newChar;
      }
    }

    // Corrigir characterIntents: substituir IDs inválidos
    const validCharacterIds = new Set(updatedCharacters.map((c) => c.id));
    let correctedIntents = directorResult.output.characterIntents.map((intent) => {
      let characterId = intent.characterId;

      // Se o ID não existe nos personagens atuais
      if (!validCharacterIds.has(characterId)) {
        // Se era o personagem removido, usar o novo
        if (removedCharacterId && swappedCharacter) {
          characterId = swappedCharacter.id;
        } else {
          // Tentar encontrar por nome parcial ou usar primeiro disponível
          const match = updatedCharacters.find(
            (c) => intent.characterId.includes(c.spectrum) || c.id.includes(intent.characterId.split("-").pop() || "")
          );
          characterId = match?.id || updatedCharacters[0]?.id || characterId;
        }
      }

      return { ...intent, characterId };
    });

    // Remover intents duplicados e com IDs ainda inválidos
    const seenIds = new Set<string>();
    correctedIntents = correctedIntents.filter((intent) => {
      // Filtrar IDs que ainda não existem
      if (!validCharacterIds.has(intent.characterId)) return false;
      // Filtrar duplicados
      if (seenIds.has(intent.characterId)) return false;
      seenIds.add(intent.characterId);
      return true;
    });

    const updatedState: ConversationState = {
      ...state,
      currentNode: directorResult.output.updatedNode,
      characters: updatedCharacters,
    };

    const charactersResult = await runCharactersForTurn(
      updatedState,
      correctedIntents, // Usar intents corrigidos
      updatedCharacters, // Usar personagens atualizados
      characterContext // Passar contexto para os personagens
    );
    debugCalls.push(...charactersResult.debugCalls);

    return NextResponse.json({
      utterances: charactersResult.utterances,
      pathOptions: directorResult.output.pathOptions,
      updatedState,
      swappedCharacter, // Informar frontend sobre troca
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
