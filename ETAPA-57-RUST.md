# Etapa 57 — Preferência de tipo de reunião

Adicionado `POST /api/meeting-type` com validação de `auto`, `midweek` e `weekend`, persistindo `settings.meetingMode` e publicando estado via WebSocket.

Importante: a rota declara `previewRequired: true` e `activated: false`. Ela não troca a reunião ativa; a preparação completa ainda depende de paridade do ciclo legado.
