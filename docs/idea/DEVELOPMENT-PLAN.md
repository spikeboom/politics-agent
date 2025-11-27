---
criado: 2025-11-27
---

# Plano de Desenvolvimento - Roguelike de Política

Plano *passo-a-passo* de dev com Claude Code (Opus 4.5) no loop **desenvolver → testar → desenvolver**.

Cada bloco você consegue tocar em 1–2 sessões de trabalho.

---

## BLOCO 1 – Modelo mental e tipos (só texto + código puro)

**Objetivo:** tirar a ideia da cabeça e virar estruturas claras (sem UI ainda).

1. **Desenhar o domínio em texto (com Claude)**
   Peça pro Claude algo tipo:

   > "Me ajude a definir o modelo de dados para um sistema de debates políticos guiado por agentes. Preciso de: ConversationState, Node, Edge, Character, Intent, PathOption. Em TypeScript."

2. **Gerar interfaces / types**
   Algo assim (Claude pode gerar e refinar):

   ```ts
   type PoliticalSpectrum = "liberal" | "socialdemocrata" | "conservador" | "libertario" | "progressista";

   interface Character {
     id: string;
     name: string;
     spectrum: PoliticalSpectrum;
     tone: "moderado" | "inflamado" | "tecnico" | "popular";
     goals: string[];
   }

   interface DebateNode {
     id: string;
     topic: string;
     focus: string;
     depthLevel: "basico" | "intermediario" | "avancado";
     activeCharacters: string[];
   }

   interface PathOption {
     id: string;
     label: string;
     description: string;
     targetNodeHint: string;
   }

   interface ConversationState {
     currentNode: DebateNode;
     history: DebateNode[];
     pathOptions: PathOption[];
   }
   ```

3. **Testar rapidamente (sem LLM ainda)**

   * Criar 1–2 nós "fake".
   * Ver se o modelo atende à ideia.
   * Ajustar com ajuda do Claude: "Esse modelo cobre bem X e Y? O que está faltando?".

✅ **Entrega do bloco:**

* Arquivo `domain.ts` bem definido.
* Você e o Claude entendendo o mesmo modelo mental.

---

## BLOCO 2 – Agente Diretor de Debate (sem interface, só função)

**Objetivo:** ter uma função "cérebro" que recebe o estado e decide próximos passos.

1. **Definir assinatura da função:**

   ```ts
   interface DirectorInput {
     userMessage: string;
     state: ConversationState;
   }

   interface DirectorOutput {
     updatedState: ConversationState;
     characterPrompts: string[]; // o que cada personagem deve falar
   }
   ```

2. **Com Claude Code, gerar o *esqueleto* da função**

   > "Cria uma função `runDirector` em TypeScript que, dado `DirectorInput`, produza `DirectorOutput`. Por enquanto, sem chamar LLM, só usando regras if/else simples pra gerar 2–3 `PathOption`s."

3. **Testar sem IA**

   * Montar um teste simples (pode ser direto no Node ou com Vitest/Jest).
   * Ex.: enviar userMessage "Quero entender privatizações" e ver quais `pathOptions` aparecem.

4. **Refinar com Claude**

   * Pedir: "Analisa essa função e sugere melhorias de clareza, nomes, e divisão de responsabilidades."

✅ **Entrega do bloco:**

* Função `runDirector` funcionando com lógica fake.
* Primeiros tests unitários rodando.

---

## BLOCO 3 – Conectar o Opus 4.5 como "cérebro" (prompt + JSON)

**Objetivo:** transformar o Diretor de regras fixas em Diretor orientado por LLM.

1. **Desenhar o prompt do Diretor com Claude**
   No Claude Code, você cria um `system prompt` algo tipo:

   > "Você é o DIRETOR DE DEBATE. Seu trabalho: dado o estado atual e a mensagem do usuário, decidir:
   >
   > 1. Quais personagens devem falar;
   > 2. Quais intenções cada um terá;
   > 3. Quais próximos caminhos (pathOptions) oferecer.
   >    Responda SEMPRE em JSON com esse formato: { characters: [...], pathOptions: [...], nodeUpdate: {...} }."

2. **Adaptar `runDirector` pra chamar o modelo**

   * `runDirector` passa `DirectorInput` para o prompt.
   * Recebe JSON, valida, atualiza o `ConversationState`.

3. **Testar em modo CLI / script**

   * Um script `node scripts/director-demo.ts`:

     * Pergunta no terminal um tema.
     * Chama `runDirector`.
     * Loga o JSON bonitinho.
   * Você vai vendo se:

     * Os `pathOptions` fazem sentido.
     * Os personagens estão coerentes.

4. **Loop com Claude**

   * Pedir para o Claude melhorar o prompt quando algo vier confuso:

     > "Quando o modelo inventa coisa demais, como posso deixar o prompt mais restritivo?"

✅ **Entrega do bloco:**

* `runDirector` realmente rodando com Claude Opus 4.5.
* Uma demo de linha de comando que mostra caminhos e personagens.

---

## BLOCO 4 – Agentes-Personagem (fala dos políticos)

**Objetivo:** cada personagem falar com estilo próprio, mas sob controle.

1. **Definir função `runCharacter`**

   ```ts
   interface CharacterTurnInput {
     character: Character;
     state: ConversationState;
     userMessage: string;
   }

   interface CharacterTurnOutput {
     miniSpeech: string;
     summary: string;
     questionToUser: string;
   }
   ```

2. **Criar prompt genérico de personagem (Claude ajuda)**
   System prompt tipo:

   > "Você é um PERSONAGEM POLÍTICO.
   > Receberá: ideologia, tom, objetivo, tema atual e mensagem do usuário.
   > Produza: mini-discurso (3–7 linhas), um resumo em 2 frases e uma pergunta aberta para o usuário.
   > Seja didático, não agressivo, e não faça propaganda de partidos reais."

3. **Criar função que roda vários personagens em paralelo (ou em loop)**

   * `runCharactersForTurn(state, userMessage): CharacterTurnOutput[]`.

4. **Testar com 2–3 personagens hardcoded**

   * Logar no terminal.
   * Ver se o tom varia mesmo quando mantida a estrutura.

✅ **Entrega do bloco:**

* Módulo `characters.ts` com `runCharacter` + `runCharactersForTurn`.
* Primeiras falas políticas saindo com estilo diferente.

---

## BLOCO 5 – Cli Playground (MVP jogável sem UI web)

**Objetivo:** ter um "joguinho" de terminal pra testar a ideia inteira antes de UI.

1. **Criar loop de conversa no terminal**

   Ex.:

   ```ts
   let state = initialState();

   while (true) {
     const userMessage = await askUser("Você: ");
     const directorOutput = await runDirector({ userMessage, state });
     state = directorOutput.updatedState;

     const characterTurns = await runCharactersForTurn(state, userMessage);

     // printa falas
     characterTurns.forEach(ct => {
       console.log(`\n${ct.miniSpeech}`);
       console.log(`Pergunta: ${ct.questionToUser}`);
     });

     // mostra caminhos
     state.pathOptions.forEach((p, idx) => {
       console.log(`${idx + 1}) ${p.label} – ${p.description}`);
     });

     const choice = await askUser("Escolha um caminho ou aperte Enter pra seguir: ");
     // atualizar state com base na escolha...
   }
   ```

2. **Testar fluxo real**

   * Simular 3–4 interações.
   * Ver se você sente:

     * Debate,
     * Caminhos,
     * Aprendizado.

3. **Ajustar prompts e tipos**

   * Aqui você descobre onde o modelo confunde papel:

     * Pessoa falando demais como "professor".
     * Diretor misturando ideologia.
   * Refinar com Claude: "Baseado neste log, melhora o prompt X."

✅ **Entrega do bloco:**

* MVP completo em CLI.
* Dá pra "jogar" o debate, mesmo sem browser.

---

## BLOCO 6 – UI Web mínima (Next.js)

**Objetivo:** tirar do terminal e virar app.

1. **Criar API route / endpoint**

   * `POST /api/turn` recebe `{ userMessage, state }`.
   * Chama `runDirector` + `runCharactersForTurn`.
   * Retorna `{ state, characterTurns }`.

2. **Página React com layout simples**

   * Painel central com:

     * Fala dos personagens (cards).
     * Campo de input do usuário.
   * Sidebar com:

     * `pathOptions` como botões.

3. **Testar manualmente no browser**

   * Ver UX básica:

     * Escrever,
     * Receber falas,
     * Escolher caminho.

✅ **Entrega do bloco:**

* App web básico funcionando.
* Nada de grafo visual ainda, mas lógica já rodando na nuvem/local.

---

## BLOCO 7 – Visualização do fluxo + camada pedagógica

**Objetivo:** colocar o "flow à la Claude Code" na tela e adicionar o professor oculto.

1. **Visualização do fluxo**

   * Usar uma lib de grafo (tipo React Flow) **ou** algo bem simples com colunas.
   * Cada `DebateNode` vira um "bloco" na trilha.
   * O `currentNode` é destacado.

2. **Agente pedagógico (pode ser o mesmo modelo com outro prompt)**

   * Função `runTeacher(state, lastUserMessage)` que:

     * Opcionalmente devolve:

       * Explicação,
       * Pergunta meta ("percebeu o apelo emocional?"),
       * Sugestão de simplificar ou aprofundar.

3. **Botões de controle pedagógico na UI**

   * "Explicar termos"
   * "Resumo neutro até aqui"
   * "Ver prós e contras em tabela"

4. **Teste com sessões longas**

   * Fazer 2–3 debates do início ao fim.
   * Anotar:

     * Onde fica confuso,
     * Onde é divertido,
     * Onde a IA escorrega pra propaganda – ajustar prompt / regras.

✅ **Entrega do bloco:**

* UI com trilha visual.
* Modo "explicador" funcionando.
* Produto já usável como protótipo educacional.

---

## Próximos passos possíveis

* Montar um **sprint 1 detalhado** (tarefas dos blocos 1–3, com ordem de arquivos).
* Ou ter **exemplo concreto de prompt do Diretor** pronto pra colar no Claude Opus 4.5.
