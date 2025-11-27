---
criado: 2025-11-27
---

# Roguelike de Política - Conceito

Dá pra fazer isso ficar MUITO legal, tipo um "roguelike de política" guiado por agentes de IA. Vou dividir em partes pra ficar concreto:

---

## 1. A ideia central (modelo mental)

Pensa assim:

* O usuário fala algo ou escolhe um tema ("impostos", "liberdade de expressão", "saúde pública").
* Existe um **"Diretor de Debate" (agente principal)** que:

  * Lê o que o usuário disse.
  * Decide **quais personagens políticos** entram em cena.
  * Define **o que cada um quer** (intenção): convencer, criticar, conciliar, contextualizar historicamente, etc.
  * Gera **mini-discursos** e **perguntas de retorno** para o usuário.
* Paralelamente, existe um **"Fluxo de Cena"**, tipo o flow de Claude Code:

  * Cada nó = um "estado político" da conversa: ex.: "Foco em economia liberal", "Foco em justiça social", "Meta-debate sobre propaganda".
  * As arestas (setas) = **caminhos sugeridos**: "ouvir mais o personagem X", "chamar um crítico dele", "ver impacto histórico", "simular consequência prática".

A interface vai mostrando isso como se fosse um **fluxograma vivo**: você vê os caminhos possíveis, escolhe um, e a história política segue.

---

## 2. Componentes principais (mentalidade de sistema / arquitetura)

### a) Agentes

1. **Agente Diretor de Debate**

   * Recebe: estado atual (tema, personagens em cena, o que o usuário respondeu, histórico).
   * Decide:

     * Quem entra, quem sai.
     * Qual "modo" da cena: confronto, síntese, explicação, exemplos de políticas públicas.
     * Quais caminhos sugerir pro usuário no próximo passo.
   * Saída:

     * Prompt para cada personagem.
     * Lista de opções de caminho para o usuário.

2. **Agentes-Personagem Político**

   * Cada um com:

     * Ideologia-base (parametrizada, não um político real específico – pra evitar vieses muito específicos).
     * Tom de voz: moderado / inflamado / técnico / popular.
     * Objetivo de turno: "apresentar argumento principal", "apontar contradição", "trazer dado histórico", "perguntar algo ao usuário".
   * A IA gera mini-discursos de cada personagem, sempre com:

     * Resumo em 2–3 frases.
     * Palavras-chave.
     * Pergunta final (pra chamar o usuário pra reflexão).

3. **Agente Pedagógico (Professor oculto)**

   * Não aparece sempre com "cara de professor".
   * Funções:

     * Medir se o usuário está entendendo (pelo que responde).
     * Simplificar ou aprofundar a próxima rodada.
     * Sugerir "modo explicação" ("Quer que eu saia do debate e explique tecnicamente esse ponto?").

---

### b) Representação do fluxo (tipo Claude Code)

Você pode modelar o fluxo como:

* **Grafo de estados**:

  * Nó = contexto da conversa (tema + foco + nível de profundidade + humor da cena).
  * Cada nó guarda:

    * Quais personagens estão ativos.
    * Qual foi a última disputa central (ex.: "Estado mínimo vs. Estado social").
    * Qual "objetivo pedagógico" está em jogo (definir conceito, comparar visões, analisar consequências).
* **Transições de nó**:

  * São as **opções que aparecem na interface**:

    * "Ver como esse mesmo tema seria tratado por outro espectro político."
    * "Trazer alguém que critique os dois lados."
    * "Pedir um resumo neutro."
    * "Simular impacto em pessoas diferentes (pobre, classe média, empresário, servidor público…)."

O **Diretor de Debate** é quem decide dinamicamente:

* Que novos nós podem nascer.
* Quais caminhos fazem sentido agora (não mostrar 30 opções sempre, só 3–5 boas).

---

## 3. Interface do usuário (UX na prática)

Imagina a tela dividida em 3 blocos:

1. **Painel de Debate (centro)**

   * Bolhas com os personagens falando.
   * Cada fala é um mini-discurso de 3 a 7 linhas.
   * Destaques:

     * Em cima: "Personagem A (linha X) – Intenção: criticar o argumento B"
     * Embaixo: pergunta ao usuário:
       *"Você acha que o argumento dele é convincente? Por quê?"*

2. **Trilha / Fluxo (lado esquerdo ou direito)**

   * Um mini-flow tipo diagrama:

     * Nós já visitados (em destaque).
     * Próximos caminhos sugeridos.
   * Cada caminho com texto curto:

     * "Ver a crítica progressista a isso"
     * "Explorar consequências econômicas"
     * "Pausar e pedir explicação técnica neutra"

3. **Painel de Controles Pedagógicos (em algum canto)**

   * Botões do tipo:

     * "Explicar termos técnicos"
     * "Mostrar prós e contras (formato tabela)"
     * "Resumir até aqui"
     * "Mudar o tom (debate mais calmo / mais acalorado)"

---

## 4. Como funcionaria na prática (um ciclo de uso)

### Passo 1 – O usuário escolhe um tema

> "Quero entender por que há disputa sobre privatizar estatais."

* O sistema cria um nó inicial:
  `Tema: Privatizações | Foco: Prós vs. Contras | Nível: básico`

### Passo 2 – Diretor convoca personagens

* Personagem 1: "Liberal econômico moderado"
* Personagem 2: "Social-democrata preocupado com serviços públicos"

Eles fazem mini-discursos.
No final, aparece:

* Opções de caminho:

  1. "Aprofundar o argumento liberal (dados econômicos)"
  2. "Aprofundar o argumento social (impacto em serviços)"
  3. "Chamar um personagem histórico que viveu uma grande privatização"
  4. "Pedir um resumo neutro até aqui"

### Passo 3 – Caminho escolhido = novo estado no grafo

Suponha que o usuário escolha a opção 3:

* Novo nó:

  * `Cena: Personagem histórico | Objetivo: contextualizar`
* O "Personagem histórico" entra como convidado, faz um minidiscurso:
  "Na década X, aconteceu tal coisa, as promessas eram essas, o resultado foi tal…"

E assim você vai "caminhando" pela política como se estivesse explorando um mapa narrativo.

---

## 5. Como deixar isso didático sem virar propaganda

Aqui é a parte sensível, ainda mais falando de política:

* **Equilíbrio de perspectivas**:

  * Pra cada tema, sempre ter múltiplas linhas de argumento representadas.
  * Não otimizar o sistema pra "convencer" o usuário de uma linha específica.
* **Modo "Meta"**:

  * De tempos em tempos, o Agente Pedagógico pode fazer perguntas:

    * "Você percebeu como este personagem usou um apelo emocional?"
    * "Consegue ver onde faltou dado concreto?"
* **Transparência**:

  * Mostrar etiqueta: "Este personagem representa visão X/Y/Z".
  * Evitar personagens reais contemporâneos (focar em arquétipos ideológicos ou históricos).

---

## 6. Tecnicamente, como você poderia construir

Só em alto nível, pra ligar com o teu olhar de dev:

1. **Backend de Orquestração**

   * Um serviço que mantém:

     * Estado da conversa (grafo, histórico de nós, personagens ativos).
     * Configurações de agentes (personas, intenções possíveis).
   * Ele monta prompts pro modelo de linguagem:

     * Um prompt para o **Diretor de Debate**.
     * Um prompt por **Personagem** que vai falar no turno.

2. **Modelo de LLM**

   * Um ou mais modelos:

     * Um especializado no papel de "planner" (Diretor).
     * Outros gerando fala dos personagens (pode ser o mesmo modelo com system prompts diferentes).
   * Saída estruturada em JSON:

     * `{ "characters": [...], "utterances": [...], "next_paths": [...] }`

3. **Frontend**

   * SPA/Next.js:

     * Componente de **DebateView** (balões de fala).
     * Componente de **FlowMap** (nós e arestas).
     * Componente de **PedagogicPanel** (botões de explicação / resumo).

4. **Camada de Conteúdo / Currículo Político**

   * Definir **módulos de aprendizado**:

     * Conceitos básicos: democracia, Estado, mercado, direitos, etc.
     * Temas: saúde, educação, segurança, tributação…
   * Para cada módulo, você guarda:

     * Personagens sugeridos.
     * Tipos de conflitos comuns: "eficiência vs. equidade", "liberdade vs. segurança".
   * O Diretor usa isso como "catálogo" pra montar cenas.

---

## 7. Transformar o esquema em "caminho"

O que você comentou é muito interessante: **o próprio esquema vira o percurso**.

Isso pode ser feito assim:

* O sistema **mostra o grafo** (simplificado) enquanto a pessoa navega.
* A pessoa começa a entender visualmente:

  * "Ah, política é caminhar entre esses trade-offs, não uma linha reta."
* No final, você pode:

  * Gerar um **mapa-resumo do percurso**:

    * Nós visitados.
    * Argumentos ou conceitos que apareceram.
    * Onde houve mais dúvida (com base nas respostas do usuário).
  * Mostrar isso como:

    * Uma linha do tempo.
    * Um mindmap exportável.
    * Ou até um "relatório de aprendizado".

---

## Próximos passos possíveis

* Desenhar um **esquema de JSON** pro estado da conversa (nó, personagens, caminhos).
* **Rabiscar um pseudo-código** de como o "Diretor de Debate" decidiria o próximo passo.
* Pensar **como manter neutralidade / segurança política** sem matar a graça do jogo.
