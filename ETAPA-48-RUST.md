# Etapa 48 — Regressão e fluxo de validação

- Fixtures sintéticas mínimas adicionadas para testar o formato; não representam reuniões reais e não comprovam paridade funcional.
- Testes cobrem envelopes válidos/inválidos, identidade ausente/divergente, diferenças de mídia, ordem e extensão de arrays.
- `npm run test:meeting-parity` executa os testes do comparador.
- `npm run compare:meeting-parity -- --legacy <arquivo> --rust <arquivo> --out <relatorio>` compara duas capturas.
- O fluxo não autoriza ativação; paridade real ainda exige capturas reais da mesma semana, tipo e idioma, revisão semântica e testes Rust.
