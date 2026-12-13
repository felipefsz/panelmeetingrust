# Etapa 64 — Gerenciamento de mídia manual

Adicionado `POST /api/media` para `save`, `delete` e `deleteMany`. IDs e URLs são validados; URLs permitidas são HTTPS ou caminhos `/cache/` sem traversal. A remoção retira registros da biblioteca, mas não apaga arquivos físicos, evitando exclusão acidental de arquivos compartilhados.
