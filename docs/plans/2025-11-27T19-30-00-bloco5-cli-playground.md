---
criado: 2025-11-27T19:30:00-03:00
bloco: 5
status: concluido
---

# Plano: CLI Playground (Bloco 5)

## Objetivo
Loop interativo no terminal para conversar com os personagens em múltiplos turnos.

## Arquivo a Criar

| Arquivo | Função |
|---------|--------|
| `scripts/playground.ts` | CLI interativo com readline |

## Funcionalidades

1. **Loop de conversa** - usuário digita, sistema responde
2. **Estado persistente** - ConversationState atualizado a cada turno
3. **Comandos especiais**:
   - `/sair` - encerra
   - `/status` - mostra estado atual
   - `/reset` - reinicia conversa
4. **Display formatado** - falas dos personagens em "balões"

## Fluxo

```
[Usuário digita mensagem]
       ↓
[Diretor processa]
       ↓
[Personagens geram falas em paralelo]
       ↓
[Exibe debate + opções de caminho]
       ↓
[Loop continua]
```

## Implementação

1. readline para input do usuário
2. Manter ConversationState entre turnos
3. Atualizar node conforme Director retorna
4. Exibir falas formatadas + caminhos disponíveis
