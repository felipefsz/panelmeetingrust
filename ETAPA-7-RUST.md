# Etapa 7 — Resolvedor remoto do catálogo WOL em Rust

## Implementado

- Endpoint `POST /api/catalog/refresh` para atualizar o catálogo do idioma atualmente selecionado.
- Construção de candidatos a partir de `config/source-languages.json`: rotas WOL oficiais e fallback pelo Finder do JW.org.
- Ordem de tentativa alinhada ao registro legado: WOL e, em seguida, JW.org; documentos alternativos históricos são considerados quando configurados.
- Requisições HTTPS com User-Agent, timeout, limite de redirecionamentos e allowlist estrita de `wol.jw.org` e `www.jw.org`.
- Validação de identidade do documento e idioma quando a página fornece esses metadados.
- Extração de abreviaturas de tabelas e fallback de parágrafos históricos, com deduplicação e checksum SHA-256.
- Cache gravado a partir de arquivo temporário em `cache/shared/wol-catalog/{idioma}.json`, com substituição compatível com Windows e restauração do backup em caso de falha; mantém entradas antigas do escopo que falhar em uma atualização parcial.
- Exclusão mútua de atualizações simultâneas do catálogo para evitar colisões no arquivo temporário.
- Diagnósticos de falha por escopo, preservação do contrato do catálogo `schemaVersion: 1` e atualização da interface para aguardar a operação remota.
- Testes Rust adicionados para allowlist/validação de IDs, parser/deduplicação e identidade de documento/idioma.

## Limites conhecidos

- Esta etapa migra a atualização do catálogo bibliográfico WOL; não migra o resolvedor semanal de reuniões, download de mídia ou integração local com JW Library.
- A extração Rust cobre tabelas e o fallback histórico de parágrafos `sh`; equivalência integral com todas as variações de HTML ainda depende de testes com amostras reais.
- Os links dos documentos de guia são calculados e armazenados, mas os próprios documentos de guia não são baixados nem analisados nesta etapa.
- Os testes Rust foram escritos, mas precisam ser executados em ambiente com toolchain Rust e dependências disponíveis (`cargo test`).

## Verificação

- Passaram: sintaxe de todos os arquivos JavaScript/CJS, contrato estático Rust, checks de motion, codificação, i18n, layout e sincronização de versão.
- Não executados: testes que exigem servidor HTTP em execução, Playwright, PowerShell e testes Rust reais.

Executar em ambiente Rust:

```sh
cd rust-server
cargo fmt --check
cargo test
cargo check
```

No ambiente de construção desta etapa, `cargo`, `rustc` e `rustfmt` não estão instalados e não foi possível obter a toolchain pela rede. Portanto, as verificações realizadas aqui são estáticas e de JavaScript; não equivalem à compilação nem à execução do servidor Rust.
