import { NextRequest, NextResponse } from "next/server";
import {
  runDirectorWithLLM,
  runDirectorSetup,
  isFirstTurn,
} from "@/agents/director-llm";
import { runCharactersForTurn } from "@/agents/character-llm";
import type { ConversationState, Character } from "@/domain/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userMessage, state } = body as {
      userMessage: string;
      state: ConversationState;
    };

    if (!userMessage || !state) {
      return NextResponse.json(
        { error: "userMessage e state são obrigatórios" },
        { status: 400 }
      );
    }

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
    const directorOutput = await runDirectorWithLLM({
      userMessage,
      state,
    });

    const updatedState: ConversationState = {
      ...state,
      currentNode: directorOutput.updatedNode,
    };

    const utterances = await runCharactersForTurn(
      updatedState,
      directorOutput.characterIntents,
      state.characters // usar personagens do estado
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
