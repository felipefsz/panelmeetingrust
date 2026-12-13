# Etapa 35 — posters oficiais dos cânticos

- O parser do catálogo `GETPUBMEDIALINKS` agora extrai `trackImage.url` da variante selecionada.
- URLs de posters são canonicalizadas e aceitas somente em HTTPS no domínio `jw-cdn.org` ou subdomínios.
- O enriquecimento dos cânticos preserva o poster oficial sem inventar uma URL quando o campo não existe.
- Posters são baixados para `cache/shared/song-posters/`, com limite de 12 MiB, validação de assinatura binária (JPEG/PNG/GIF/WebP), gravação temporária e publicação atômica.
- As ocorrências duplicadas compartilham o mesmo arquivo local e mantêm sua ordem e associação.
- Diagnóstico `songPostersDownloaded` informa quantos posters distintos foram armazenados.
- Não baixa os arquivos MP4; a reprodução continua usando URL oficial.
