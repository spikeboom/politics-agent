// =============================================================================
// Demo dos Agentes-Personagem com LLM (GPT-4o-mini)
// Executa: npx tsx scripts/character-llm-demo.ts
// =============================================================================

import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

import { runDirectorWithLLM } from "../src/agents/director-llm";
import { runCharactersForTurn } from "../src/agents/character-llm";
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
  white: "\x1b[37m",
};

function header(title: string) {
  console.log(
    `\n${COLORS.bright}${COLORS.cyan}${"═".repeat(70)}${COLORS.reset}`
  );
  console.log(`${COLORS.bright}${COLORS.cyan}  ${title}${COLORS.reset}`);
  console.log(
    `${COLORS.bright}${COLORS.cyan}${"═".repeat(70)}${COLORS.reset}\n`
  );
}

function speechBubble(name: string, spectrum: string, speech: string, question: string) {
  console.log(`${COLORS.green}┌${"─".repeat(68)}┐${COLORS.reset}`);
  console.log(`${COLORS.green}│${COLORS.reset} ${COLORS.bright}👤 ${name}${COLORS.reset} ${COLORS.dim}(${spectrum})${COLORS.reset}`);
  console.log(`${COLORS.green}├${"─".repeat(68)}┤${COLORS.reset}`);

  // Quebrar speech em linhas
  const lines = speech.split("\n");
  lines.forEach((line) => {
    const wrapped = wrapText(line, 66);
    wrapped.forEach((w) => {
      console.log(`${COLORS.green}│${COLORS.reset} ${w.padEnd(67)}${COLORS.green}│${COLORS.reset}`);
    });
  });

  console.log(`${COLORS.green}├${"─".repeat(68)}┤${COLORS.reset}`);
  console.log(`${COLORS.green}│${COLORS.reset} ${COLORS.yellow}❓ ${question.substring(0, 64)}${COLORS.reset}`);
  console.log(`${COLORS.green}└${"─".repeat(68)}┘${COLORS.reset}\n`);
}

function wrapText(text: string, maxLen: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if ((current + " " + word).trim().length <= maxLen) {
      current = (current + " " + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

async function main() {
  console.clear();
  console.log(`
${COLORS.bright}${COLORS.cyan}
╔═══════════════════════════════════════════════════════════════════════╗
║                                                                       ║
║   🎭  ROGUELIKE DE POLÍTICA - Demo dos Personagens                   ║
║                                                                       ║
╚═══════════════════════════════════════════════════════════════════════╝
${COLORS.reset}
  `);

  const userMessage = "Quero entender por que há tanta discussão sobre privatizar estatais no Brasil";

  header("FASE 1: Diretor decide personagens e intents");
  console.log(`${COLORS.blue}💬 Usuário:${COLORS.reset} "${userMessage}"\n`);
  console.log(`${COLORS.dim}Aguardando Diretor...${COLORS.reset}\n`);

  try {
    const startDirector = Date.now();
    const directorOutput = await runDirectorWithLLM({
      userMessage,
      state: initialConversationState,
    });
    console.log(`${COLORS.green}✓ Diretor respondeu em ${Date.now() - startDirector}ms${COLORS.reset}\n`);

    const dirOutput = directorOutput.output;

    console.log(`${COLORS.yellow}Personagens convocados:${COLORS.reset}`);
    dirOutput.characterIntents.forEach((intent) => {
      const char = characters.find((c) => c.id === intent.characterId);
      console.log(`  • ${char?.name} (${char?.spectrum}) → ${intent.intent}`);
    });

    header("FASE 2: Personagens geram suas falas (em paralelo)");
    console.log(`${COLORS.dim}Aguardando ${dirOutput.characterIntents.length} personagens...${COLORS.reset}\n`);

    const startChars = Date.now();
    const charactersResult = await runCharactersForTurn(
      { ...initialConversationState, currentNode: dirOutput.updatedNode },
      dirOutput.characterIntents,
      characters
    );
    console.log(`${COLORS.green}✓ Todos responderam em ${Date.now() - startChars}ms${COLORS.reset}\n`);

    header("DEBATE");

    for (const utterance of charactersResult.utterances) {
      const char = characters.find((c) => c.id === utterance.characterId);
      if (char) {
        speechBubble(
          char.name,
          char.spectrum,
          utterance.miniSpeech,
          utterance.questionToUser
        );
        console.log(`${COLORS.dim}  Resumo: ${utterance.summary}${COLORS.reset}`);
        console.log(`${COLORS.dim}  Tags: ${utterance.keywords.join(", ")}${COLORS.reset}\n`);
      }
    }

    header("CAMINHOS DISPONÍVEIS");
    dirOutput.pathOptions.forEach((path, idx) => {
      console.log(`  ${COLORS.magenta}[${idx + 1}]${COLORS.reset} ${path.label}`);
      console.log(`      ${COLORS.dim}${path.description}${COLORS.reset}\n`);
    });

    console.log(`\n${COLORS.green}✅ Bloco 4 funcionando!${COLORS.reset}\n`);
  } catch (error) {
    console.log(`${COLORS.red}❌ Erro: ${error}${COLORS.reset}`);
  }
}

main().catch(console.error);
