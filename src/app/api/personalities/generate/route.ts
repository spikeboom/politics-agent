import { NextResponse } from "next/server";
import { generateCrazyPersonalities } from "@/agents/personality-generator";
import { CLASSIC_PERSONALITIES } from "@/domain/personalities";

export async function POST() {
  try {
    // Gerar personalidades malucas via LLM
    const crazyPersonalities = await generateCrazyPersonalities();

    // Combinar com clássicas para formar pool completo
    const pool = [...CLASSIC_PERSONALITIES, ...crazyPersonalities];

    return NextResponse.json({
      success: true,
      pool,
      stats: {
        classic: CLASSIC_PERSONALITIES.length,
        crazy: crazyPersonalities.length,
        total: pool.length,
      },
    });
  } catch (error) {
    console.error("Erro ao gerar personalidades:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 }
    );
  }
}
