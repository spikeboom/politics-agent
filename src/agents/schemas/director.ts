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
  characterSwap: z
    .object({
      removeCharacterId: z.string().describe("ID do personagem que sai"),
      newCharacter: z.object({
        personalityId: z.string().describe("ID da personalidade do pool a usar"),
        name: z.string().describe("Nome fictício brasileiro para o novo personagem"),
        description: z.string().describe("Descrição curta do novo personagem (1-2 frases)"),
        goals: z.array(z.string()).describe("3 objetivos específicos para este tema"),
      }),
    })
    .nullable()
    .describe("Troca de personagem: se definido, remove um e adiciona outro do pool. Use para trazer perspectivas novas."),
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

// Schema para modo setup (turno 0 - gera personagens e tema do zero)
export const DirectorSetupOutputSchema = z.object({
  generatedNode: z.object({
    topic: z.string().describe("Tema principal extraído da mensagem do usuário"),
    focus: z.string().describe("Foco específico para iniciar o debate"),
    depthLevel: z
      .enum(["basico", "intermediario", "avancado"])
      .describe("Nível inicial (geralmente 'basico')"),
    sceneMode: z
      .enum(["confronto", "sintese", "explicacao", "exemplos_praticos"])
      .describe("Modo inicial da cena"),
    pedagogicObjective: z
      .string()
      .describe("Objetivo pedagógico inicial"),
    centralDispute: z
      .string()
      .nullable()
      .describe("Disputa central entre visões opostas"),
  }),
  generatedCharacters: z
    .array(
      z.object({
        spectrum: z
          .enum([
            "liberal",
            "socialdemocrata",
            "conservador",
            "libertario",
            "progressista",
            "centrista",
          ])
          .describe("Espectro político do personagem"),
        name: z.string().describe("Nome fictício brasileiro ÚNICO (não repetir nomes entre personagens)"),
        tone: z
          .enum(["moderado", "inflamado", "tecnico", "popular"])
          .describe("Tom de fala"),
        description: z
          .string()
          .describe("Descrição curta do personagem (1-2 frases)"),
        goals: z
          .array(z.string())
          .describe("3 objetivos específicos para este tema"),
      })
    )
    .min(2)
    .max(4)
    .describe("Personagens gerados para o tema (2-4, cada um com nome ÚNICO e espectro diferente)"),
  characterIntents: z
    .array(
      z.object({
        characterIndex: z
          .number()
          .describe("Índice do personagem no array generatedCharacters"),
        intent: z
          .enum([
            "apresentar_argumento",
            "criticar",
            "conciliar",
            "contextualizar",
            "perguntar",
            "defender",
          ])
          .describe("Intenção do personagem"),
        targetCharacterIndex: z
          .number()
          .nullable()
          .describe("Índice do personagem alvo (para críticas)"),
      })
    )
    .describe("Intenções iniciais dos personagens"),
  pathOptions: z
    .array(
      z.object({
        label: z.string().describe("Texto curto do botão"),
        description: z.string().describe("Descrição do caminho"),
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
    .min(3)
    .max(5)
    .describe("Caminhos iniciais (3-5)"),
  shouldInvokeTeacher: z.boolean(),
  teacherHint: z.string().nullable(),
});

export type DirectorSetupOutputFromSchema = z.infer<typeof DirectorSetupOutputSchema>;
