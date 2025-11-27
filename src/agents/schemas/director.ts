import { z } from "zod/v3";

export const DirectorOutputSchema = z.object({
  updatedNode: z.object({
    topic: z.string().describe("Tema principal do debate"),
    focus: z.string().describe("Foco específico da discussão atual"),
    depthLevel: z
      .enum(["basico", "intermediario", "avancado"])
      .describe("Nível de profundidade da discussão"),
    sceneMode: z
      .enum(["confronto", "sintese", "explicacao", "exemplos_praticos"])
      .describe("Modo da cena atual"),
    activeCharacterIds: z
      .array(z.string())
      .describe("IDs dos personagens que devem participar"),
    pedagogicObjective: z
      .string()
      .describe("Objetivo pedagógico desta etapa"),
    centralDispute: z
      .string()
      .nullable()
      .describe("Disputa central entre visões opostas"),
  }),
  characterIntents: z
    .array(
      z.object({
        characterId: z.string().describe("ID do personagem"),
        intent: z
          .enum([
            "apresentar_argumento",
            "criticar",
            "conciliar",
            "contextualizar",
            "perguntar",
            "defender",
          ])
          .describe("Intenção do personagem neste turno"),
        targetCharacterId: z
          .string()
          .nullable()
          .describe("ID do personagem alvo (para críticas direcionadas)"),
      })
    )
    .describe("Lista de personagens e suas intenções"),
  pathOptions: z
    .array(
      z.object({
        id: z.string().describe("ID único do caminho"),
        label: z.string().describe("Texto curto do botão/opção"),
        description: z.string().describe("Descrição do que acontece ao escolher"),
        type: z
          .enum([
            "aprofundar",
            "mudar_perspectiva",
            "chamar_personagem",
            "explicacao",
            "resumo",
            "simular_impacto",
          ])
          .describe("Tipo do caminho"),
      })
    )
    .describe("Caminhos disponíveis para o usuário"),
  shouldInvokeTeacher: z
    .boolean()
    .describe("Se deve ativar o agente pedagógico"),
  teacherHint: z
    .string()
    .nullable()
    .describe("Dica para o agente pedagógico"),
});

export type DirectorOutputFromSchema = z.infer<typeof DirectorOutputSchema>;
