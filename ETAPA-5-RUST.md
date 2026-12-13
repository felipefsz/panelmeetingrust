# Migração Rust — Etapa 5: descoberta de idiomas

## Implementado
- `GET /api/languages` lê `config/source-languages.json`, sem duplicar a lista de idiomas no código.
- Retorna idioma padrão e selecionado a partir da configuração e do estado persistido.
- Retorna metadados de idioma, locale, idioma escrito, disponibilidade de apostila e padrões de estudo.
- Erros de leitura ou JSON inválido retornam HTTP 500 com código identificável, sem inventar idiomas de fallback.
- Adicionado ao teste estático `tests/rust-contract.cjs` a verificação da rota e do arquivo central.

## Limites
- Este endpoint só expõe os perfis já configurados. Não baixa conteúdo nem prepara reuniões.
- Não foram migrados ainda o resolvedor JW, o catálogo WOL, a preparação semanal, o cronograma e os serviços de mídia.
- A API ainda não substitui o servidor PowerShell.

## Validação
- Testes Node estáticos executados após a alteração.
- `cargo check` e `cargo test` seguem pendentes enquanto a toolchain não puder ser instalada neste ambiente.
