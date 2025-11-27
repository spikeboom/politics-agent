import { NextRequest, NextResponse } from "next/server";
import {
  runDirectorWithLLM,
  runDirectorSetup,
  isFirstTurn,
} from "@/agents/director-llm";
import { runCharactersForTurn } from "@/agents/character-llm";
import { buildContext, buildCharacterContext } from "@/lib/context";
import type { ConversationState, HistoryNode, PathOption } from "@/domain/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userMessage, state, recentHistory, chosenPath } = body as {
      userMessage: string;
      state: ConversationState;
      recentHistory?: HistoryNode[]; // Últimos 3 turnos para contexto
      chosenPath?: PathOption; // Caminho escolhido pelo usuário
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

    // Detectar primeiro turno (setup mode)
    if (isFirstTurn(state)) {
      // SETUP MODE: gerar tema, personagens, tudo do zero
      const setupResult = await runDirectorSetup(userMessage);

      // Criar estado atualizado com personagens gerados
      const updatedState: ConversationState = {
        ...state,
        currentNode: setupResult.node,
        characters: setupResult.characters,
      };

      // Gerar falas dos personagens
      const utterances = await runCharactersForTurn(
        updatedState,
        setupResult.characterIntents,
        setupResult.characters // passar personagens gerados
      );

      return NextResponse.json({
        utterances,
        pathOptions: setupResult.pathOptions,
        updatedState,
        generatedCharacters: setupResult.characters,
        teacherHint: setupResult.shouldInvokeTeacher
          ? setupResult.teacherHint
          : null,
      });
    }

    // NORMAL MODE: usar personagens existentes
    const directorOutput = await runDirectorWithLLM(
      { userMessage, state },
      context // Passar contexto para o Director
    );

    const updatedState: ConversationState = {
      ...state,
      currentNode: directorOutput.updatedNode,
    };

    const utterances = await runCharactersForTurn(
      updatedState,
      directorOutput.characterIntents,
      state.characters,
      characterContext // Passar contexto para os personagens
    );

    return NextResponse.json({
      utterances,
      pathOptions: directorOutput.pathOptions,
      updatedState,
      teacherHint: directorOutput.shouldInvokeTeacher
        ? directorOutput.teacherHint
        : null,
    });
  } catch (error) {
    console.error("Erro no turno:", error);
    return NextResponse.json(
      { error: "Erro ao processar turno" },
      { status: 500 }
    );
  }
}
