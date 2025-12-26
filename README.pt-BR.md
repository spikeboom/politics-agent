# Politics Agent

Um jogo interativo de simulação de debates políticos com IA, onde os usuários interagem com personagens gerados dinamicamente representando diversas ideologias políticas.

## Visão Geral

O Politics Agent cria experiências imersivas de debate usando personagens controlados por IA. Cada personagem possui uma perspectiva política distinta, personalidade e estilo de argumentação próprios. Os usuários navegam por árvores de debate ramificadas, explorando diferentes argumentos e perspectivas políticas em uma experiência educacional no estilo roguelike.

## Funcionalidades

- **Personagens Dinâmicos com IA**: Personagens com espectros políticos, tons e estilos de debate únicos, gerados via GPT-4o-mini
- **Debates Ramificados**: Navegue por diferentes caminhos de argumentação, criando uma árvore de histórico de debate
- **Múltiplas Perspectivas**: Posições políticas clássicas (liberal, conservador, social-democrata, etc.) além de ideologias criativas/inusitadas
- **Ferramentas Educacionais**: Painéis de debug para visualizar decisões da IA, estatísticas de personagens e funcionalidade de exportação
- **Respostas em Streaming**: Geração de falas dos personagens em tempo real com SSE streaming
- **Persistência de Sessão**: Histórico do debate salvo no localStorage para continuidade da sessão

## Stack Tecnológica

- **Framework**: Next.js 16 com App Router
- **Linguagem**: TypeScript 5 (modo strict)
- **UI**: React 19 + Tailwind CSS 4
- **IA**: OpenAI SDK (GPT-4o-mini)
- **Validação**: Zod para validação de schemas
- **Testes**: Vitest

## Começando

### Pré-requisitos

- Node.js 18+
- Chave de API da OpenAI

### Instalação

```bash
# Clone o repositório
git clone https://github.com/your-username/politics-agent.git
cd politics-agent

# Instale as dependências
npm install

# Crie o arquivo de ambiente
cp .env.example .env.local
```

### Configuração

Crie um arquivo `.env.local` com sua chave de API da OpenAI:

```env
OPENAI_API_KEY=sua_chave_api_openai_aqui
```

### Executando a Aplicação

```bash
# Servidor de desenvolvimento
npm run dev

# Build de produção
npm run build
npm start
```

Abra [http://localhost:3000](http://localhost:3000) no seu navegador.

## Estrutura do Projeto

```
src/
├── agents/              # Lógica dos agentes de IA
│   ├── director-llm.ts  # Orquestra os turnos do debate
│   ├── character-llm.ts # Gera as falas dos personagens
│   └── schemas/         # Schemas Zod para outputs da LLM
├── app/
│   ├── api/             # Rotas de API do backend
│   ├── components/      # Componentes React de UI
│   └── page.tsx         # Página principal da aplicação
├── domain/              # Tipos de domínio e fixtures
├── hooks/               # Hooks React customizados
└── lib/                 # Utilitários (cliente OpenAI, contexto, storage)
```

## Endpoints da API

| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/debate/turn` | POST | Processa um turno do debate |
| `/api/debate/turn-stream` | POST | Turno do debate com streaming |
| `/api/personalities/generate` | POST | Gera pool de personalidades |

## Como Funciona

1. **Agente Diretor**: Orquestra cada turno, gerenciando o foco do tópico, intenções dos personagens e caminhos de navegação
2. **Agente de Personagem**: Gera falas contextuais baseadas nos perfis dos personagens e contexto do debate
3. **Gerador de Personalidades**: Cria personas políticas únicas combinando elementos ideológicos inesperados

### Tipos de Intenção dos Personagens

- `apresentar_argumento` - Apresentar um novo argumento
- `criticar` - Desafiar outra posição
- `conciliar` - Encontrar pontos em comum
- `contextualizar` - Adicionar contexto histórico/social
- `perguntar` - Fazer perguntas a outros personagens
- `defender` - Defender uma posição sob ataque

### Variações de Tom

- `moderado` - Respostas equilibradas e ponderadas
- `inflamado` - Retórica apaixonada e intensa
- `técnico` - Análise acadêmica e detalhada
- `popular` - Linguagem acessível e cotidiana

## Scripts

```bash
npm run dev          # Inicia servidor de desenvolvimento
npm run build        # Build para produção
npm run start        # Inicia servidor de produção
npm run lint         # Executa ESLint
npm run test         # Executa testes
npm run test:watch   # Executa testes em modo watch
npm run validate     # Valida tipos do domínio
```

## Licença

MIT
