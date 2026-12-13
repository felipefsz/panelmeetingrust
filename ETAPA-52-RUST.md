# Etapa 52 — auditoria de cobertura da migração

Foi criado `scripts/audit-rust-migration.cjs`, que extrai rotas HTTP explícitas do roteador legado (`src/server/Routes.ps1`) e do roteador Axum (`rust-server/src/main.rs`), compara método + caminho e gera relatórios JSON/Markdown em `reports/`.

A auditoria desta revisão encontrou 34 combinações de rota/método no legado, 15 correspondências exatas no roteador Rust e 19 sem correspondência exata. Isso é um inventário estático, não uma medida de paridade: uma rota encontrada pode ter payload, efeitos colaterais ou semântica diferentes; rotas dinâmicas, arquivos estáticos e operações internas precisam de revisão separada.

Comando: `npm run audit:rust-migration`.
