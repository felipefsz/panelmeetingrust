# Etapa 45 — Relatório de divergências e regressão

- Adicionados testes automatizados do comparador para igualdade com campos voláteis, diferenças de duração, tamanho/ordem de listas e identidade de semana.
- O comparador retorna código diferente de zero quando encontra divergências, permitindo integração em CI.
- Não foram aplicadas correções de conteúdo sem capturas reais: não há base para afirmar quais divergências existem entre os dois parsers.
- Ativação Rust permanece bloqueada até comparação real, revisão manual e testes `cargo`.
