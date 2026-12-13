# Etapa 6 — Diagnóstico de fontes e catálogo WOL no Rust

Esta etapa porta a camada de consulta/diagnóstico dos serviços de fontes, sem simular operações remotas que ainda dependem dos resolvedores PowerShell.

## Implementado

- `GET /api/sources/status`: informa o idioma/perfil selecionado, versão do resolvedor, diagnósticos recentes persistidos no estado, situação do catálogo WOL e o estado explícito da integração JW Library.
- `GET /api/catalog/status`: lê o cache compartilhado `cache/shared/wol-catalog/{idioma}.json`, valida idioma e schema, calcula disponibilidade/validade e resume quantidade de publicações, índices e diagnósticos.
- Leitura centralizada e validada de `config/source-languages.json`, compartilhada pelos endpoints de idiomas e diagnóstico.
- A API declara que atualização remota do catálogo e integração JW Library ainda não foram portadas. Não há falsa indicação de atualização em andamento nem chamada de rede simulada.

## Compatibilidade e limites

- Mantém o layout de cache criado pelo backend legado: `cache/shared/wol-catalog/{idioma}.json`.
- A validade usa `lastSuccess` e `wolCatalogRefreshDays`, limitado a 1–30 dias, como no backend PowerShell.
- Os endpoints são somente leitura. `POST /api/catalog/refresh` permanece indisponível até portar o resolvedor HTTP, parser, fallback por documento/idioma e worker de atualização.
- A leitura do banco local JW Library é específica da integração Windows e não foi reproduzida no servidor Rust multiplataforma.
- O PowerShell legado permanece intacto e continua sendo a implementação completa dessas operações.

## Validação

Executar `node tests/rust-contract.cjs` e a bateria Node do projeto. A compilação/testes Rust (`cargo check`/`cargo test`) ainda precisam ser executados em ambiente com toolchain Rust disponível.
