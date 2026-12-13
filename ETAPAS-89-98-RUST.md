# Etapas 89–98 — Regressão histórica e validação de semanas futuras

## Objetivo

Ampliar a validação do resolvedor semanal com semanas reais de 2024, 2025 e 2026, corrigir a validação de semanas ISO e preparar um teste opcional contra o servidor Rust em execução. O fluxo continua sendo somente de prévia: não ativa nem substitui a reunião atual.

## Etapa 89 — Corpus histórico oficial

Criado `tests/fixtures/weekly-history/official-weeks-pt.json` com 13 semanas de referência de 2024–2026. Cada registro contém ano/semana ISO, segunda-feira, domingo, intervalo, leitura bíblica e URL oficial de origem. As semanas foram selecionadas para cobrir meses diferentes, mudança de ano e semana ISO 53.

## Etapa 90 — Validação do intervalo retornado

O resolvedor midweek agora compara o intervalo extraído do artigo com a segunda-feira e o domingo da semana ISO solicitada. O resolvedor weekend aplica a mesma validação. Se a página retornada corresponder a outra semana, a prévia é rejeitada para evitar misturar dados.

## Etapa 91 — Correção da semana ISO 53

A suíte anterior tratava 2026-W53 como inexistente. Isso estava incorreto: 2026 tem semana ISO 53, iniciada em 28/12/2026. A validação agora aceita 2026-W53 e rejeita 2025-W53.

## Etapa 92 — Virada de ano

Adicionados casos para 2026-W01, que começa em 29/12/2025, e 2026-W53, que termina em 03/01/2027. A identidade ISO não é confundida com o ano civil da segunda-feira ou do domingo.

## Etapa 93 — Projeção da leitura bíblica

O corpus registra a programação anual de leitura de 2026 e as leituras de 14–20, 21–27 e 28/12–03/01. Essas três leituras foram cruzadas com os programas semanais publicados. A previsão é limitada à leitura bíblica que consta no programa anual; o MeetingPanel não tenta inferir discursos, vídeos, cânticos ou designações futuras.

## Etapa 94 — Teste offline

Criado `scripts/weekly-history-regression.cjs`. O modo offline verifica datas, semanas ISO, limites de domingo, fontes HTTPS oficiais e consistência entre o plano anual e os programas semanais.

## Etapa 95 — Teste contra servidor real

O mesmo script aceita `MEETINGPANEL_TEST_BASE_URL`, chama `/api/meeting/preview` para cada semana com `force:true` e confere identidade, intervalo, leitura bíblica e bloqueio de ativação. Ele captura a reunião ativa antes e depois e falha se ela mudar.

Exemplo PowerShell:

```powershell
$env:MEETINGPANEL_TEST_BASE_URL = 'http://127.0.0.1:3210'
npm run test:weekly-history
```

Esse modo exige o servidor Rust compilado e em execução, acesso à internet e disponibilidade das páginas oficiais.

## Etapa 96 — Relatório por semana

O teste gera `reports/weekly-history-regression.json`, incluindo modo executado, anos cobertos, semanas verificadas e resultados do servidor quando o modo live é usado.

## Etapa 97 — Proteção da reunião ativa

O teste live compara o objeto `meeting` em `/api/state` antes e depois das prévias. Não chama `/api/refresh`, não envia comandos de ativação e não altera a reunião ativa.

## Etapa 98 — Limites e aceite

- A aprovação offline comprova o corpus e a aritmética ISO, não prova que o parser HTML Rust conseguiu buscar e interpretar as páginas.
- A validação real depende de executar o modo live no computador com Rust e rede disponíveis.
- O parser continua não ativável (`complete:false`, `canActivate:false`).
- O programa anual permite antecipar a leitura bíblica publicada, não reconstruir com segurança todo o programa futuro.
