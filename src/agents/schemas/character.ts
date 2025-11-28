import { z } from "zod/v3";

export const CharacterTurnOutputSchema = z.object({
  miniSpeech: z
    .string()
    .describe("Mini-discurso do personagem (3-7 linhas), em primeira pessoa, com estilo próprio"),
  summary: z
    .string()
    .describe("Resumo do argumento em 1-2 frases curtas"),
});

export type CharacterTurnOutputFromSchema = z.infer<typeof CharacterTurnOutputSchema>;
