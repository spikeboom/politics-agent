---
criado: 2025-11-27T20:00:00-03:00
bloco: 7
status: concluido
---

# Plano: Visualizacao de Fluxo + Camada Pedagogica (Bloco 7)

## Objetivo
1. Mostrar o caminho percorrido pelo usuario no debate (historico visual)
2. Adicionar elementos pedagogicos (objetivos, conceitos, progresso)

## Arquivos a Criar/Modificar

| Arquivo | Funcao |
|---------|--------|
| `src/app/components/FlowHistory.tsx` | Timeline visual do debate |
| `src/app/components/LearningPanel.tsx` | Painel com objetivos pedagogicos |
| `src/app/components/ConceptCard.tsx` | Card para explicar conceitos |
| `src/app/page.tsx` | Integrar novos componentes |
| `src/domain/types.ts` | Adicionar tipos pedagogicos |

## Funcionalidades

### 1. Visualizacao de Fluxo
- Timeline vertical mostrando turnos anteriores
- Cada no mostra: tema, foco, personagens ativos
- Indicador visual do caminho escolhido
- Possibilidade de ver resumo de turnos passados

### 2. Camada Pedagogica
- Exibir objetivo pedagogico atual
- Mostrar conceitos-chave do debate
- Indicador de "nivel" de profundidade
- Glossario de termos quando necessario

## Implementacao

1. Adicionar historico de turnos no estado
2. Criar componente FlowHistory com timeline
3. Criar LearningPanel com objetivo + conceitos
4. Integrar na pagina principal (sidebar ou modal)
