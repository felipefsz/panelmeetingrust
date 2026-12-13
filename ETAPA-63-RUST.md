# Etapa 63 — Upload de mídia

Adicionados `POST /api/media/upload` e `/api/video/upload`, recebendo bytes binários e `X-Filename`. O fluxo grava em arquivo temporário, limita o tamanho a 2 GB, permite extensões conhecidas, valida assinatura real de MP4/WebM e formatos de imagem JPEG/PNG/WebP/GIF, e só publica o arquivo após validação. Não confia no MIME enviado pelo cliente.
