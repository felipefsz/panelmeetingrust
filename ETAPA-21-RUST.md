# Etapa 21 — Resolução inicial dos detalhes de estudo

## Implementado

- A prévia de meio de semana visita os links `/wol/pc/` identificados em cada parte, usando o mesmo cliente HTTP com HTTPS, limite de tamanho e validação de host oficial já aplicado ao artigo semanal.
- O parser lê `documentDescription` (com fallback para `cardLine2` e metadados de descrição), `docId`/ID em links e classes legadas, `chapNo`, `contextTtl` e `h1`.
- Reproduz as normalizações de capítulo/assunto do legado para evitar duplicar o número do capítulo no assunto.
- Procura a ilustração do capítulo em figuras que não sejam flipbook/galeria e aceita somente caminhos `/wol/mp/` resolvidos para hosts oficiais.
- Os dados são anexados em `program[].study`; `studyReference` passa a indicar que a página foi consultada e expõe o `documentId` quando encontrado.
- A resposta informa `studyPagesResolved` e identifica o parser como `rust-preview-v4`.

## Limites deliberados

- `studyDetailsResolved` permanece `false`: esta etapa resolve metadados e encontra uma URL candidata de ilustração, mas não baixa nem valida o binário, não cria `imagePath` local e não replica `Save-OrderedMeetingMedia`/materiais secundários.
- Não foram portados os fallbacks de capa CDN/JWPUB/logo, nem a extração completa de mídia secundária e materiais adicionais.
- Publicação, enriquecimento WOL, `Add-LegacyMeetingParts`, ativação segura e reunião de fim de semana continuam pendentes. A prévia continua `complete:false` e `canActivate:false`.

## Validação

Foram adicionados testes unitários Rust para metadados, normalização e rejeição de imagens fora dos domínios/caminhos esperados. A execução de `cargo fmt`, `cargo check` e `cargo test` depende do toolchain Rust, que não está disponível neste ambiente; portanto, os testes Rust foram adicionados, mas não executados aqui.


> Atualização posterior: a Etapa 22 acrescenta o download e a validação binária da imagem candidata. Consulte `ETAPA-22-RUST.md`; a etapa 21, isoladamente, descreve o estado anterior.
