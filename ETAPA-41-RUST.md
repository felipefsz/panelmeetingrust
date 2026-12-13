# Etapa 41 — Contrato estrutural de paridade

- Introduz `meeting_parity_audit` para verificar campos essenciais dos objetos de meio de semana e fim de semana.
- Registra campos ausentes, quantidade presente/esperada e tipo de reunião.
- Expõe `parityReady: false` e `activationAllowed: false` deliberadamente: a auditoria estrutural não prova igualdade semântica com uma saída PowerShell da mesma semana/idioma.
- A auditoria não modifica o programa nem preenche dados ausentes por inferência.

Limitação: ainda não há fixture real capturada do PowerShell para comparação campo a campo. A paridade de conteúdo permanece não demonstrada.
