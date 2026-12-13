# Etapa 10 — catálogo de cânticos em Rust

## Implementado

- `GET /api/songs/catalog`: consulta o cache local do catálogo do idioma selecionado e informa disponibilidade, idade e validade de seis horas.
- `POST /api/songs/catalog`: consulta a API oficial JW CDN (`GETPUBMEDIALINKS`) para a publicação `sjjm`.
- Usa `writtenLanguage` e `mediaLanguageAliases` do perfil em `config/source-languages.json`.
- Seleciona a melhor variante disponível entre 1080p, 720p, 480p, 360p e 240p.
- Mantém o catálogo sem limite fixo artificial de 163 cânticos e filtra faixas alternativas conforme a regra de numeração/contiguidade do legado.
- Grava em `cache/shared/runtime/song-catalog-<idioma>.json` com publicação atômica.
- Em falha de rede, mantém disponível o último cache válido.
- Restringe HTTPS e redirecionamentos a hosts oficiais `jw-cdn.org`.

## Ainda não migrado

- Resolver a URL e o poster de cada cântico individual.
- Download dos arquivos MP4 e validação de conteúdo.
- Integração do catálogo com seleção de cântico de abertura e timeline.
- Atualização automática em worker e estado/progresso do download.

## Validação

Foram adicionados testes unitários Rust para catálogo numerado com 165 faixas e catálogo sem numeração com sequência contígua. A verificação estática de contratos é executada separadamente. `cargo test`/`cargo check` precisam ser executados em ambiente com Rust instalado antes de considerar o backend validado em runtime.
