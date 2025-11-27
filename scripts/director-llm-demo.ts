// =============================================================================
// Demo do Diretor de Debate com LLM (GPT-4o-mini)
// Executa: npx tsx scripts/director-llm-demo.ts
// =============================================================================

import * as dotenv from "dotenv";
import * as path from "path";

// Carregar .env.local
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
import { runDirectorWithLLM } from "../src/agents/director-llm";
import { initialConversationState, characters } from "../src/domain";

const COLORS = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
  yellow: "\x1b[33m",
  green: "\x1b[32m",
  magenta: "\x1b[35m",
  blue: "\x1b[34m",
  red: "\x1b[31m",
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

async function main() {
  console.clear();
  console.log(`
${COLORS.bright}${COLORS.cyan}
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🤖  ROGUELIKE DE POLÍTICA - Demo com GPT-4o-mini       ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
${COLORS.reset}
  `);

  const testMessages = [
    "Quero entender por que há tanta discussão sobre privatizar estatais no Brasil",
    "Não entendi o que significa eficiência de mercado",
    "E sobre impostos? Por que a carga tributária é tão alta?",
  ];

  for (const userMessage of testMessages) {
    header(`TESTE: "${userMessage.substring(0, 50)}..."`);

    console.log(`${COLORS.blue}💬 Usuário:${COLORS.reset} "${userMessage}"\n`);
    console.log(`${COLORS.dim}Aguardando resposta do GPT...${COLORS.reset}\n`);

    try {
      const startTime = Date.now();
      const output = await runDirectorWithLLM({
        userMessage,
        state: initialConversationState,
      });
      const elapsed = Date.now() - startTime;

      const directorOutput = output.output;

      section(`Nó Atualizado (${elapsed}ms)`);
      console.log(`  Tópico: ${directorOutput.updatedNode.topic}`);
      console.log(`  Foco: ${directorOutput.updatedNode.focus}`);
      console.log(`  Nível: ${directorOutput.updatedNode.depthLevel}`);
      console.log(`  Modo: ${directorOutput.updatedNode.sceneMode}`);
      console.log(`  Objetivo: ${directorOutput.updatedNode.pedagogicObjective}`);
      if (directorOutput.updatedNode.centralDispute) {
        console.log(`  Disputa: ${directorOutput.updatedNode.centralDispute}`);
      }

      section("Personagens Convocados");
      directorOutput.characterIntents.forEach((intent) => {
        const char = characters.find((c) => c.id === intent.characterId);
        const targetChar = intent.targetCharacterId
          ? characters.find((c) => c.id === intent.targetCharacterId)
          : null;

        console.log(
          `  ${COLORS.green}👤 ${char?.name || intent.characterId}${COLORS.reset} (${char?.spectrum}, ${char?.tone})`
        );
        console.log(`     ${COLORS.dim}Intent: ${intent.intent}${COLORS.reset}`);
        if (targetChar) {
          console.log(
            `     ${COLORS.dim}→ Direcionado a: ${targetChar.name}${COLORS.reset}`
          );
        }
      });

      section("Caminhos Disponíveis");
      directorOutput.pathOptions.forEach((path, idx) => {
        console.log(`  ${COLORS.magenta}[${idx + 1}]${COLORS.reset} ${path.label}`);
        console.log(`      ${COLORS.dim}${path.description} (${path.type})${COLORS.reset}`);
      });

      if (directorOutput.shouldInvokeTeacher) {
        section("🎓 Professor Pedagógico");
        console.log(`  ${COLORS.green}Ativo!${COLORS.reset}`);
        if (directorOutput.teacherHint) {
          console.log(`  Hint: ${directorOutput.teacherHint}`);
        }
      }
    } catch (error) {
      console.log(`${COLORS.red}❌ Erro: ${error}${COLORS.reset}`);
    }

    console.log("\n");
  }

  header("DEMO CONCLUÍDO");
  console.log(`  ${COLORS.green}✅ Bloco 3 funcionando com GPT-4o-mini!${COLORS.reset}\n`);
}

main().catch(console.error);
