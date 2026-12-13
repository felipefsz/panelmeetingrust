# Migração Rust — Etapa 4: eficiência e validação

## Melhorias

- O temporizador continua sendo calculado a partir de `startedAt`, evitando depender de contagens acumuladas suscetíveis a drift.
- Atualizações visuais por segundo permanecem em memória e são transmitidas pelo WebSocket.
- O estado é gravado em disco nas transições duráveis (fim do timer/retorno automático), em vez de regravar `storage/state.json` a cada segundo. Isso reduz escrita contínua no SSD sem perder a referência temporal necessária para recuperar a contagem após reinicialização.
- Foram adicionados testes Rust para confirmar que o tick normal não grava em disco, que o fim do timer é persistido, que os slots de lower third são limitados e que URLs perigosas não são aceitas para QR.

## Validação do ambiente

- `node --check` nos scripts JavaScript do painel/overlay.
- Testes Node sem dependências externas executados diretamente.
- Testes que dependem de Playwright, servidor HTTP legado ou PowerShell não puderam ser executados neste container.
- `cargo check` e `cargo test` continuam pendentes: o container não possui `cargo`/`rustc`, e a rede está sem resolução DNS para baixar a toolchain. Não declarar compilação Rust aprovada até executar esses comandos em ambiente com Rust instalado.

## Próximo passo

A próxima etapa deve migrar a leitura/preparação de reuniões e as fontes oficiais, antes de substituir o servidor PowerShell. O executável desktop sem terminal deve ser feito quando os contratos do servidor estiverem estáveis, para que a janela desktop gerencie o ciclo de vida do mesmo servidor local Rust.
