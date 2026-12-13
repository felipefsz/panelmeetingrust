# Stream Deck e automacoes locais

Este projeto ainda nao distribui um plugin nativo `.streamDeckPlugin`. O
Stream Deck pode chamar as rotas HTTP locais verificadas, desde que o painel
esteja rodando no mesmo computador.

## Rotas verificadas

Base: `http://127.0.0.1:9387`

- `POST /api/action` com `{ "action": "cover" }`, `{ "action": "part", "partId": "..." }`, `{ "action": "nextCue" }` ou `{ "action": "hide" }`.
- `POST /api/timer` com `{ "action": "start" }`, `{ "action": "pause" }`, `{ "action": "reset" }` ou `{ "action": "adjust", "value": 60 }`.
- `POST /api/speaker` com `{ "action": "toggle", "index": 0 }`.
- `GET /api/state` para leitura do estado atual.
- `GET /api/health` para confirmar que o servidor local esta pronto.

As chamadas devem usar somente `127.0.0.1`, nao devem enviar segredos e devem
tratar respostas de erro antes de atualizar o feedback do botao. O estado do
servidor continua sendo a fonte de verdade; uma automacao nao deve simular
cliques, controlar o `<video>` diretamente ou enviar comandos em loop.

## Futuro

Um plugin nativo, feedback bidirecional e perfis de teclas continuam futuros.
Nao documente rotas SSE, `/api/events` ou endpoints que nao aparecem na tabela
de rotas tecnicas do projeto.
