# Etapas 111–122 — recuperação do escopo histórico, regressão e prontidão

## Por que esta sequência foi necessária

A sequência 99–110 anterior concentrou-se na descoberta de mídia das partes e não entregou integralmente o escopo histórico que havia sido proposto para as mesmas etapas. Esta sequência recupera esse trabalho em vez de substituí-lo: preserva a correção de mídia e acrescenta corpus histórico, os dois tipos de reunião, idioma, eventos especiais, diagnóstico de HTML, disponibilidade conservadora e relatório geral.

## Implementações

- **111 — Histórico 2023:** acrescentadas seis semanas de meio de semana com referências oficiais e leituras bíblicas: Ester 3–5, Ester 6–8, Jó 8–10, Jó 13–14, Jó 22–24 e Jó 25–27.
- **112 — Dois tipos de reunião:** acrescentadas quatro referências de estudos de A Sentinela para as semanas 11–17/9, 18–24/9, 25/9–1/10 e 2–8/10 de 2023. Elas comprovam a associação do estudo à semana, mas não representam o programa completo do fim de semana nem o discurso público.
- **113 — Datas e leituras:** o teste calcula semana ISO, segunda-feira e domingo e compara as referências semanais armazenadas. As semanas futuras de 2026 continuam cruzadas com a programação anual e com páginas semanais oficiais já publicadas.
- **114 — Eventos especiais:** Memorial de 4/4/2023 e campanha de convites de 11/3 a 4/4 são anotados como eventos. O sistema não infere cancelamento nem substituição da reunião.
- **115 — Idiomas:** adicionadas duas comparações pt-BR/en para a semana 37 de 2023: leitura bíblica e título/identificador do estudo 29. Isso é uma amostra, não cobertura integral bilíngue.
- **116 — Mudança de HTML:** criado `scripts/diagnose-weekly-html.cjs` para inspecionar HTML salvo e identificar marcadores ausentes, imagens, vídeos, fontes, posters, partes duplicadas e ordem numérica incorreta. A fixture é sintética e identificada como tal.
- **117 — Diagnóstico editorial:** o relatório do HTML mostra sequência de partes, duplicações e ordem fora de sequência; não corrige automaticamente conteúdo ambíguo.
- **118 — Paridade:** `weekly-history-regression.cjs` pode enviar prévias dos dois tipos ao servidor real via `MEETINGPANEL_TEST_BASE_URL`, exige identidade/tipo e garante que a reunião ativa não mudou. Comparações de conteúdo exigem capturas pareadas reais no comparador existente.
- **119 — Cache histórico:** mantido o escopo de cache por ano/semana/idioma/tipo e a validade de seis horas; identidade divergente é rejeitada e cache anterior só é usado como fallback quando a fonte falha, sempre marcado como stale.
- **120 — Disponibilidade:** `weekly-data-readiness.cjs` diferencia referência oficial local, cobertura parcial de idioma, plano anual sem programa completo e ausência de referência. Campos desconhecidos ficam explícitos.
- **121 — Regressão:** testes para 19 semanas de meio de semana, 4 referências de estudo de fim de semana, 3 semanas futuras, idioma e Memorial.
- **122 — Prontidão:** `migration-readiness.cjs` gera `reports/migration-readiness.md` e `.json`, incluindo bloqueios reais para Cargo, PowerShell, servidor e OBS.

## Comandos

```bash
npm run test:weekly-history
npm run test:weekly-program-corpus
npm run test:weekly-html-diagnostic
npm run test:weekly-readiness
npm run weekly:readiness -- --year 2026 --week 53 --type midweek
npm run diagnose:weekly-html -- caminho/para/arquivo.html
npm run report:migration-readiness
```

Para testar prévias reais sem ativar a reunião:

```powershell
$env:MEETINGPANEL_TEST_BASE_URL = 'http://127.0.0.1:PORTA'
npm run test:weekly-history
```

O teste live consulta as semanas históricas de meio de semana e as quatro referências de fim de semana. Ele valida identidade, tipo e não ativação; para o fim de semana exige o bloco `watchtower`. Não declara equivalência do programa inteiro.

## Resultado de referência offline

- 19 referências de meio de semana, incluindo seis de 2023.
- 4 referências de estudos da Sentinela para fim de semana em 2023.
- 2 comparações pt-BR/en.
- 1 evento especial (Memorial 2023) com campanha associada.
- 3 semanas futuras de 2026 cruzadas com o programa anual e páginas semanais publicadas.

## Limitações e integridade das evidências

- O corpus offline valida dados armazenados e calendário; não executa scraping em lote.
- As referências de fim de semana são do estudo da Sentinela, não do programa completo com discurso público.
- A comparação de idioma é pequena e não autoriza extrapolar para todos os campos.
- O diagnóstico de HTML usa HTML salvo; sua fixture de teste é sintética.
- O comparador PowerShell × Rust só pode afirmar paridade quando existem capturas reais da mesma semana, idioma e tipo. As fixtures sintéticas não são evidência de paridade.
- A execução de `cargo check`, `cargo test`, `cargo fmt`, testes PowerShell, testes ao vivo do servidor e OBS continua obrigatória antes da substituição do legado.
- `activationAllowed` permanece `false`.
