import { NextRequest, NextResponse } from "next/server";
import { runDirectorWithLLM } from "@/agents/director-llm";
import { runCharactersForTurn } from "@/agents/character-llm";
import type { ConversationState } from "@/domain/types";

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

    // Fase 1: Diretor decide personagens e intents
    const directorOutput = await runDirectorWithLLM({
      userMessage,
      state,
    });

    // Fase 2: Personagens geram falas em paralelo
    const updatedState: ConversationState = {
      ...state,
      currentNode: directorOutput.updatedNode,
    };

    const utterances = await runCharactersForTurn(
      updatedState,
      directorOutput.characterIntents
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
