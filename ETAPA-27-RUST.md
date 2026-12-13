# Etapa 27 — Extração da capa oficial JWPUB

A prévia semanal Rust agora consulta `GETPUBMEDIALINKS` para a edição `mwb` identificada na Etapa 25, solicita o pacote `JWPUB` no idioma escrito do perfil e aceita somente URLs HTTPS em domínios `jw-cdn.org`/subdomínios. O redirecionamento HTTP permanece restrito pelo cliente oficial já usado na resolução semanal.

O pacote é limitado a 512 MiB e recebido em fluxo com limite cumulativo. O resolvedor abre o ZIP externo, lê a entrada `contents` (também limitada a 512 MiB), abre o ZIP interno e procura primeiro a capa com sufixo `_<idioma>_cvr.(jpg|jpeg|png)`, usando nomes `cover`/`cvr` como fallback. Nenhum caminho do ZIP é extraído para o sistema de arquivos; somente os bytes da imagem selecionada são lidos.

A capa é validada por assinatura binária JPEG/PNG, tamanho mínimo de 1 KiB e máximo de 128 MiB, e gravada atomicamente em `cache/shared/covers/cover-<idioma>-<edição>-jwpub.<ext>`. O objeto `publication` recebe `coverPath`, `coverResolved`, tamanho, MIME e origem. Cache existente é revalidado antes do uso.

**Limites:** a capa depende de a API oficial disponibilizar o pacote JWPUB para a edição/idioma. Se não houver pacote, entrada `contents` ou imagem reconhecível, `coverResolved` permanece `false`; não é inventada uma capa alternativa.
