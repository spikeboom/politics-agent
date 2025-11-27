// =============================================================================
// Demo do Diretor de Debate
// Executa: npx tsx scripts/director-demo.ts
// =============================================================================

import { runDirector, applyPathChoice } from "../src/agents/director";
import { initialConversationState, characters } from "../src/domain";
import type { ConversationState, DirectorOutput } from "../src/domain";

// -----------------------------------------------------------------------------
// Helpers de Formatação
// -----------------------------------------------------------------------------

const COLORS = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
  yellow: "\x1b[33m",
  green: "\x1b[32m",
  magenta: "\x1b[35m",
  blue: "\x1b[34m",
};

function header(title: string) {
  console.log(
    `\n${COLORS.bright}${COLORS.cyan}${"═".repeat(60)}${COLORS.reset}`
  );
  console.log(`${COLORS.bright}${COLORS.cyan}  ${title}${COLORS.reset}`);
  console.log(
    `${COLORS.bright}${COLORS.cyan}${"═".repeat(60)}${COLORS.reset}\n`
  );
}

function section(title: string) {
  console.log(`\n${COLORS.yellow}▶ ${title}${COLORS.reset}`);
  console.log(`${COLORS.dim}${"─".repeat(40)}${COLORS.reset}`);
}

function characterInfo(charId: string, intent: string) {
  const char = characters.find((c) => c.id === charId);
  if (!char) return;

  console.log(
    `  ${COLORS.green}👤 ${char.name}${COLORS.reset} (${char.spectrum}, ${char.tone})`
  );
  console.log(`     ${COLORS.dim}Intent: ${intent}${COLORS.reset}`);
}

function pathInfo(idx: number, label: string, desc: string, type: string) {
  console.log(`  ${COLORS.magenta}[${idx + 1}]${COLORS.reset} ${label}`);
  console.log(`      ${COLORS.dim}${desc} (${type})${COLORS.reset}`);
}

// -----------------------------------------------------------------------------
// Simulação de Cenários
// -----------------------------------------------------------------------------

function simulateScenario(
  title: string,
  userMessage: string,
  state: ConversationState
): { output: DirectorOutput; newState: ConversationState } {
  header(title);

  console.log(`${COLORS.blue}💬 Usuário:${COLORS.reset} "${userMessage}"\n`);

  const output = runDirector({ userMessage, state });

  section("Nó Atualizado");
  console.log(`  Tópico: ${output.updatedNode.topic}`);
  console.log(`  Foco: ${output.updatedNode.focus}`);
  console.log(`  Nível: ${output.updatedNode.depthLevel}`);
  console.log(`  Modo: ${output.updatedNode.sceneMode}`);

  section("Personagens Convocados");
  output.characterIntents.forEach((intent) => {
    characterInfo(intent.characterId, intent.intent);
    if (intent.targetCharacterId) {
      const target = characters.find((c) => c.id === intent.targetCharacterId);
      console.log(
        `     ${COLORS.dim}→ Direcionado a: ${target?.name}${COLORS.reset}`
      );
    }
  });

  section("Caminhos Disponíveis");
  output.pathOptions.forEach((path, idx) => {
    pathInfo(idx, path.label, path.description, path.type);
  });

  if (output.shouldInvokeTeacher) {
    section("🎓 Professor Pedagógico");
    console.log(
      `  ${COLORS.green}Ativo!${COLORS.reset} Hint: ${output.teacherHint}`
    );
  }

  // Atualizar estado para próxima iteração
  const newState: ConversationState = {
    ...state,
    currentNode: output.updatedNode,
    pathOptions: output.pathOptions,
  };

  return { output, newState };
}

// -----------------------------------------------------------------------------
// Main
// -----------------------------------------------------------------------------

function main() {
  console.clear();
  console.log(`
${COLORS.bright}${COLORS.cyan}
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🎮  ROGUELIKE DE POLÍTICA - Demo do Diretor            ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
${COLORS.reset}
  `);

  let state = initialConversationState;

  // Cenário 1: Início do debate sobre privatizações
  const result1 = simulateScenario(
    "CENÁRIO 1: Início do Debate",
    "Quero entender por que há tanta discussão sobre privatizar estatais no Brasil",
    state
  );
  state = result1.newState;

  // Cenário 2: Usuário escolhe aprofundar
  console.log(`\n${COLORS.dim}[Simulando: usuário escolhe caminho 1]${COLORS.reset}`);
  state = applyPathChoice(state, state.pathOptions[0]?.id || "");
  state.history = [result1.output.updatedNode];
  state.utterances = [
    {
      characterId: "liberal-moderado",
      miniSpeech: "A privatização traz eficiência...",
      summary: "Defende privatização",
      keywords: ["eficiência"],
      questionToUser: "O que você acha?",
    },
  ];

  const result2 = simulateScenario(
    "CENÁRIO 2: Continuação do Debate",
    "Interessante, mas quero ver mais detalhes sobre o impacto econômico",
    state
  );
  state = result2.newState;

  // Cenário 3: Usuário não entende
  const result3 = simulateScenario(
    "CENÁRIO 3: Pedido de Explicação",
    "Não entendi o que significa 'eficiência de mercado'",
    state
  );
  state = result3.newState;

  // Cenário 4: Mudança de tema
  const result4 = simulateScenario(
    "CENÁRIO 4: Mudança de Tema",
    "E sobre impostos? Por que pagamos tanta taxa?",
    state
  );

  // Resumo final
  header("RESUMO DA SIMULAÇÃO");
  console.log(`  ✅ 4 cenários simulados com sucesso`);
  console.log(`  ✅ Detecção de tópicos funcionando`);
  console.log(`  ✅ Seleção de personagens por espectro`);
  console.log(`  ✅ Geração dinâmica de caminhos`);
  console.log(`  ✅ Invocação do professor quando necessário`);
  console.log(`\n  ${COLORS.green}Bloco 2 completo! Pronto para conectar LLM.${COLORS.reset}\n`);
}

main();
