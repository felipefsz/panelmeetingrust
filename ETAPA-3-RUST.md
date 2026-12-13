# Migração Rust — Etapa 3

## Escopo

Esta etapa migra uma parte dos contratos usados diretamente pelo painel para edição do programa, preferências e operação.

### Implementado

- `POST /api/program`: `add`, `update` e `delete`.
- Preservação de metadados desconhecidos das partes existentes.
- Validação de título, campos textuais e links QR (`http://`/`https://`).
- Preferências de exibição da parte: título, duração, detalhe, imagem, QR e estudo.
- Upload local de imagem JPG/PNG/WebP via Data URL, com limite de 8 MB, salvo em `cache/external/manual`.
- `POST /api/settings`: merge das preferências sem substituir o restante do estado.
- `POST /api/action`: `nextCue`, `timelineStart`, `timelineReset`, comandos de temporizador e lower thirds.
- `POST /api/speaker`: alternância e seleção de lower thirds.
- Persistência e publicação WebSocket após cada alteração.
- Operações de edição de programa trabalham em cópia do estado e só publicam a alteração depois da persistência, evitando estado parcialmente alterado quando a validação falha.

### Ainda não migrado

- Download de imagem por URL externa.
- Restauração de padrões (`shortcuts`, `layout`, `all`); o servidor retorna erro explícito sem modificar configurações.
- Geração completa do cronograma da reunião com músicas, durações oficiais e eventos automáticos.
- Preparação e atualização automática da semana a partir das fontes oficiais.
- Importação de playlists, vídeos, mídias e uploads gerais.
- Camada desktop sem terminal (janela, bandeja e ciclo de vida do servidor), planejada para a etapa de empacotamento.

## Validação desta etapa

- `node --check` em todos os arquivos JavaScript de `src/web`.
- Integridade do pacote ZIP.
- Testes unitários Rust adicionados para CRUD de programa, ações de timeline e merge de configurações.
- **Não foi possível executar `cargo check` ou `cargo test` neste ambiente, pois `cargo` e `rustc` não estão instalados.** Não considerar a compilação Rust validada.
