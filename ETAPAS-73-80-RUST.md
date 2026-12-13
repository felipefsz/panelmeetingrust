# Etapas 73–80 — Importação offline JW Library e posters

## Escopo implementado

- O Rust agora recebe `.jwlplaylist` pelo endpoint binário `POST /api/import-playlist/upload` (cabeçalho `X-Filename`).
- Valida extensão, limite de 512 MB, ZIP, manifesto, tamanho do SQLite, contagem de entradas, caminhos internos, hash SHA-256 e assinatura binária conforme o MIME type.
- Lê `PlaylistItem`, `IndependentMedia`, `PlaylistItemIndependentMediaMap`, `PlaylistItemLocationMap` e `Location`.
- Preserva ordem, título, IDs de origem, duração em ticks e referências oficiais identificadas.
- Lê `PlaylistItem.ThumbnailFilePath` como referência independente e extrai o poster separadamente da mídia principal.
- Extrai anexos para staging isolado e devolve uma prévia com `available`, `warning`, `poster`, `thumbnailAvailable` e `officialReference`.
- `POST /api/import-playlist/commit` grava somente IDs selecionados e disponíveis em `mediaItems`, move cópias para `cache/external/playlists/<token>` e preserva poster.
- Upload de arquivo pelo endpoint evita aceitar caminhos locais arbitrários enviados pelo navegador.

## Evidência dos dois arquivos anexados

Os dois arquivos continuam sendo schema 16. Os seus itens são majoritariamente imagens/anotações locais; `discurso_teste.jwlplaylist` também contém uma referência oficial (`sjjm`, faixa 1). Não há vídeo local nos exemplos fornecidos, então eles validam anexos de imagem e thumbnail, mas não provam poster de vídeo.

A inspeção confirma que cada `PlaylistItem` possui `ThumbnailFilePath` separado, apontando para um registro `IndependentMedia`. Esse é o detalhe que faltava no diagnóstico anterior e que pode explicar thumbnails/posters ausentes quando o importador considera apenas `PlaylistItemIndependentMediaMap`.

## Correção correspondente no legado PowerShell

O importador PowerShell também foi corrigido: agora consulta `PlaylistItem.ThumbnailFilePath`, localiza o registro em `IndependentMedia`, usa o MIME type para reconhecer thumbnails sem extensão e copia o poster para o destino final no commit. O painel mostra a imagem de poster também para itens de vídeo, em vez de exibir sempre apenas o rótulo “VÍDEO”.

## Limites ainda abertos

- Referências online (`Location`) são reconhecidas e exibidas, mas ainda não são resolvidas para URLs reproduzíveis no Rust. O commit as mantém indisponíveis, sem inventar URLs.
- Os arquivos de exemplo não incluem vídeo local. Para validar poster de vídeo real, é necessário um `.jwlplaylist` com um vídeo offline importado no JW Library.
- Não foi implementada geração de poster por extração de frame de vídeo; o importador utiliza a thumbnail explícita do pacote JW Library. Fallback por ffmpeg poderá ser adicionado após definir distribuição/licenciamento e disponibilidade multiplataforma.
- O caminho legado `POST /api/import-playlist` com `path` local retorna erro orientando usar upload. O painel deve usar `/api/import-playlist/upload` para o servidor não confiar em caminho enviado pelo cliente.
- A revisão temporária fica em memória; reiniciar o servidor invalida tokens pendentes. O diretório de staging precisa de política periódica de limpeza em uma etapa posterior.
- Testes de compilação Rust/Cargo e execução integrada continuam pendentes neste ambiente.

## Etapas

73. Leitor Rust ZIP/SQLite e validação de segurança.
74. Extração de anexos locais com hash e mime type.
75. Staging isolado por token.
76. Mapeamento de referências oficiais, ainda sem resolver online.
77. Extração separada de `ThumbnailFilePath` para posters.
78. Prévia seletiva e contratos de disponibilidade.
79. Commit seletivo na biblioteca Rust com poster preservado.
80. Testes, documentação e relatório de cobertura.
