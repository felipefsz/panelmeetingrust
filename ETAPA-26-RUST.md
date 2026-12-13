# Etapa 26 — Enriquecimento pelo catálogo WOL local

A prévia semanal tenta ler o catálogo já armazenado em `cache/shared/wol-catalog/<idioma>.json`. Quando disponível, compara o título do livro/publicação extraído da página de estudo com `shortTitle`, `fullTitle` e `mnemonic` do catálogo, normalizando caracteres alfanuméricos e caixa.

Correspondências são anexadas como `catalogReference` à parte e ao objeto `study`, sem substituir os dados de capítulo, título, imagem ou referência já extraídos. O diagnóstico `wolCatalog` informa disponibilidade, quantidade de partes enriquecidas, checksum e modo `metadata-only`.

**Limites:** não atualiza o catálogo nesta etapa; utiliza apenas o cache existente. Correspondência por título é uma heurística conservadora, não uma identidade documental garantida. Itens sem correspondência permanecem sem `catalogReference`. A capa JWPUB, o enriquecimento de materiais secundários, o parser de fim de semana e a ativação continuam pendentes.
