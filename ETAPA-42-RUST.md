# Etapa 42 — Gate de segurança e diagnóstico de paridade

- A prévia de fim de semana inclui `parityAudit` com o contrato estrutural requerido.
- O cache é reavaliado quando a seleção de cântico de abertura muda, evitando servir uma prévia antiga para a mesma semana/idioma.
- Testes unitários cobrem seleção por semana/idioma, rejeição de URLs não oficiais, invalidação de cache e bloqueio de ativação na auditoria.
- `complete` permanece falso e `canActivate` permanece falso.

Critério para futura ativação: fixtures reais de PowerShell e Rust para as mesmas semanas/idiomas, comparação de campos e mídias, validação de execução Rust e aprovação dos testes de regressão. Esta etapa não autoriza remoção do PowerShell.
