# Etapa 44 — Comparador Rust × PowerShell

- Adicionado `scripts/meeting-parity.cjs` com comparação recursiva determinística.
- Compara valores, tipos, presença de campos e comprimento/ordem de arrays.
- Ignora somente metadados voláteis explicitamente definidos.
- Gera relatório JSON com identidade, quantidade de divergências e caminhos JSON Pointer.
- Equivalência estrutural não altera `canActivate` e não representa aprovação semântica.
