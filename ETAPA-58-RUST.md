# Etapa 58 — Gate explícito para atualização legada

`POST /api/refresh` responde HTTP 501 com código `legacyRefreshNotImplemented`, aponta `/api/meeting/preview` como alternativa segura e declara `activationAllowed: false`. Isso evita fingir que a prévia parcial já substitui a preparação/ativação do PowerShell.
