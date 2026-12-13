# Etapa 38 — capa JWPUB e tema editorial de A Sentinela

- O resolvedor JWPUB foi generalizado para receber o código da publicação. A apostila continua usando `mwb`; A Sentinela usa `w`.
- Para uma edição identificada, consulta `GETPUBMEDIALINKS` com o código `w`, idioma escrito e aliases configurados.
- Reutiliza a extração segura do ZIP externo e do `contents` interno, priorizando a capa do idioma escrito, validando JPEG/PNG e publicando atomicamente no cache compartilhado.
- O cache é separado por idioma, código de publicação e edição (`cover-<idioma>-w-<YYYYMM>-jwpub`).
- A paleta é calculada pela mesma função usada na apostila e associada a `watchtower.editorialTheme`, `watchtower.editorialColor` e `publication.theme`.
- Diagnósticos distintos indicam identidade da edição, capa disponível, download novo e tema calculado. A capa não é marcada como disponível apenas por existir uma URL candidata.
- A consulta real ao endpoint JWPUB e a extração de uma edição corrente precisam ser confirmadas em ambiente com rede e toolchain Rust.
