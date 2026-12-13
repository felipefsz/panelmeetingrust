# Etapa 8 — Prévia estrutural do programa semanal em Rust

## Implementado

- Nova rota `POST /api/meeting/preview`, que recebe `year` e `week` (opcionais; padrão para a semana ISO atual) e usa o perfil de idioma selecionado em `config/source-languages.json`.
- Consulta as rotas semanais WOL configuradas pelo perfil, tentando `wol.jw.org` e `www.jw.org` e as variantes de caminho já usadas pelo backend legado.
- Valida os segmentos de caminho, aceita apenas HTTPS nos domínios oficiais autorizados, limita redirecionamentos, timeout e tamanho de resposta.
- Verifica se a listagem contém o caminho de artigos da biblioteca e, quando a página fornece marcador explícito de semana/ano, confere a identidade solicitada.
- Localiza o artigo marcado como `today` (com fallback para o primeiro artigo da biblioteca), baixa a página e extrai título/data, leitura bíblica, seções e partes numeradas com duração e detalhe inicial.
- A resposta declara `complete: false` e enumera os campos ainda não migrados. A prévia não altera `storage/state.json` nem substitui a reunião ativa.
- Testes unitários adicionados para validação de semana, parsing de seções/partes e rejeição de caminhos inválidos.

## Limites conhecidos

- Esta é uma prévia estrutural, não a substituição do `Get-MeetingData`/`Refresh-Meeting` legado. Ainda faltam mídia, estudo bíblico enriquecido, imagens/vídeos, publicação/capa, músicas, comentários iniciais, cache semanal e fallback de cache local.
- A seleção automática do artigo `today` e a extração por cabeçalhos precisam ser confrontadas com amostras reais de diferentes idiomas e mudanças de HTML. Se o HTML não fornecer marcador de semana, a rota de listagem ainda depende da biblioteca/caminho configurado e da presença de artigos nela.
- O endpoint é separado do fluxo atual `/api/refresh`; a interface existente continua usando o fluxo legado até a equivalência funcional e validação dos contratos.
- Não há gravação de reunião parcial no estado para evitar substituir dados completos por uma prévia sem mídias.

## Verificação

- Testes estáticos de contrato e verificações de JavaScript podem ser executados sem toolchain Rust.
- Os testes unitários e a compilação Rust ainda precisam ser executados em ambiente com Rust: `cargo fmt --check`, `cargo test` e `cargo check`.
