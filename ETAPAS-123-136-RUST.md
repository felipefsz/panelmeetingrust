# MeetingPanel — Etapas 123–136

## Objetivo

Ampliar o histórico e a confiabilidade da leitura de programas semanais sem fabricar conteúdo. O corpus é uma base de evidências, não uma cópia integral de todos os programas. A ativação automática continua bloqueada.

## 123–125 — Histórico 2022–2026

- Incluídas duas semanas oficiais de meio de semana de 2022: 3–9 de janeiro (Juízes 15–16) e 28 de março–3 de abril (1 Samuel 18–19).
- Mantidas seis referências de 2023, uma de 2024, quatro de 2025 e oito de 2026. Total atual: 21 referências de meio de semana.
- Registradas 12 edições bimestrais da apostila para 2022 e 2023 (seis por ano), com referências oficiais verificadas.
- O relatório de mídia percorre as 261 semanas ISO de 2022–2026 e distingue semana sem referência local de semana com referência mas sem HTML capturado.
- Limite: isso ainda não é cobertura semanal completa de 2022–2026. As semanas sem referência permanecem explicitamente desconhecidas.

## 126–127 — Programas completos de fim de semana

- Definido contrato de programa completo com dois blocos obrigatórios: discurso público e estudo de A Sentinela.
- Os quatro registros atuais documentam apenas estudos da Sentinela. Não há dados confirmados de discurso público/orador para eles.
- `scripts/weekend-program-audit.cjs` marca 0/4 como programa completo. Não inventa título, orador ou duração.
- A ingestão de novos programas exige campos e fonte oficial para cada bloco.

## 128–129 — Idiomas

- Criado `config/publications/wol-locale-registry.json` com perfis separados para pt-BR (`/pt`, `r5`, `lp-t`), pt-PT (`/pt-PT`, `r296`, `lp-tpo`) e inglês (`/en`, `r1`, `lp-e`).
- O resolver gera rotas diárias localizadas e retorna URLs de edições apenas quando há referência pt-BR cadastrada.
- Não traduz slugs nem reutiliza conteúdo de pt-BR como pt-PT. Há duas comparações pt-BR/inglês; pt-PT ainda não tem capturas comparáveis.
- Limite: paridade multilíngue completa não foi atingida.

## 130–131 — Captura HTML e drift

- `scripts/capture-weekly-html.cjs` captura HTML apenas de `wol.jw.org` ou `jw.org`, salva metadados, URL final, status HTTP, hash SHA-256 e idioma.
- `scripts/diagnose-weekly-html.cjs` v2 detecta partes, imagens, vídeos, fontes, posters, miniaturas, lazy-load, URLs duplicadas, elementos sem associação e ordem de partes.
- A captura real ainda não foi executada nesta entrega; o teste usa fixture explicitamente sintética.

## 132–133 — Mídia e associação editorial

- O diagnóstico associa mídia à parte numerada mais próxima e destaca mídias sem parte, URLs repetidas e vídeos sem poster.
- O relatório `reports/weekly-media-audit.json` lista cada semana ISO de 2022 a 2026.
- Resultado atual: 0/261 capturas HTML reais. Portanto, não se conclui que as semanas não tenham mídia; elas estão não verificadas.
- A associação heurística precisa ser validada com HTML real antes de ser usada como prova de vínculo editorial.

## 134 — PowerShell × Rust

- Mantido o comparador de capturas existente.
- `scripts/weekly-real-parity-readiness.cjs` separa fixtures sintéticas de capturas reais.
- Resultado atual: zero capturas reais pareadas; nenhuma afirmação de paridade foi feita.

## 135 — Calendário, disponibilidade e eventos especiais

- Registradas datas oficiais da Celebração da morte de Jesus de 2022 a 2029: 15/04/2022, 04/04/2023, 24/03/2024, 12/04/2025, 02/04/2026, 22/03/2027, 09/04/2028 e 29/03/2029.
- Regra baseada nas instruções oficiais: quando cai em dia útil, não há Reunião Vida e Ministério; quando cai em sábado/domingo, não há discurso público nem estudo de A Sentinela.
- A regra é uma anotação de calendário e não substitui a leitura do programa específico. Datas não catalogadas não são calculadas por aproximação.
- A página S-38 consultada é a versão S-38-T 8/26. Sua estrutura atual é versionada; não deve ser aplicada automaticamente a programas históricos de 2016–2025.
- Cache Rust continua dependente de execução de Cargo para validação real.

## 136 — Prontidão geral

- Atualizados os relatórios de histórico, mídia, fim de semana, paridade e prontidão da migração.
- `activationAllowed` permanece `false`.
- PowerShell permanece no projeto até testes reais e paridade comprovada.

## Publicações e estrutura da reunião

- A apostila aparece em edições bimestrais e usa códigos como `mwb22`, `mwb23`, `mwb24`, `mwb25` e `mwb26`; títulos e URLs variam ao longo dos anos e idiomas.
- O livreto *Examine as Escrituras Diariamente* tem rotas diárias localizadas. O resolver mantém os IDs de edição separados por idioma e não presume que o ID anual seja estável. `scripts/inspect-daily-text-edition.cjs` extrai, de HTML salvo, título/ano, texto do ano e datas da Celebração sem calcular ou inventar dados.
- A página S-38 consultada descreve a reunião atual em seções: comentários iniciais; Tesouros da Palavra de Deus; Faça Seu Melhor no Ministério; Nossa Vida Cristã; comentários finais. Inclui regras de tempo, semana de assembleia/congresso e semana da Celebração.

## Comandos

```bash
node scripts/weekly-history-regression.cjs
node tests/weekly-program-corpus.cjs
node scripts/meeting-calendar-events.cjs
node scripts/wol-publication-resolver.cjs midweekWorkbook pt-BR 2022
node scripts/wol-publication-resolver.cjs dailyText pt-PT 2026 4 2
node scripts/capture-weekly-html.cjs https://wol.jw.org/pt/wol/d/r5/lp-t/202022001 2022 1 pt-BR
node scripts/diagnose-weekly-html.cjs tests/fixtures/wol-html-drift/captures/2022/2022-W01-pt-BR.html
node scripts/weekly-media-audit.cjs
node scripts/capture-wol-publication.cjs <url-oficial> pt-BR 2026 daily-text
node scripts/inspect-daily-text-edition.cjs <arquivo-da-edicao.html> pt-BR 2026
node scripts/weekend-program-audit.cjs
node scripts/weekly-real-parity-readiness.cjs
node scripts/etapas-123-136-audit.cjs
node scripts/migration-readiness.cjs
```

## Critérios que ainda impedem a migração

1. Executar `cargo check`, `cargo test` e `cargo fmt`.
2. Executar testes PowerShell em Windows.
3. Capturar HTML real de semanas de diferentes anos e idiomas.
4. Confirmar mídia e posters no seletor e no OBS Browser Source real.
5. Completar programas de fim de semana com discurso público e estudo da Sentinela, ambos com fontes.
6. Capturar conteúdo pt-BR, pt-PT e inglês para comparações reais.
7. Obter pares reais PowerShell/Rust para a mesma semana, idioma e tipo.
8. Testar importação JW Library com vídeo local, poster e referência oficial.

**Conclusão:** as etapas implementam ferramentas de captura, auditoria, calendário e critérios de evidência. Não declaram cobertura histórica completa, programas completos de fim de semana nem paridade de runtime.


## Complemento operacional — captura em lote

- `scripts/capture-weekly-range.cjs` seleciona somente referências já presentes no corpus e com URL oficial de página de programa.
- Rotas `/wol/dt/` são excluídas porque representam texto diário, não a página do programa da reunião.
- `--dry-run` permite revisar URLs, idioma e semana antes de acessar a rede; `--year` e `--language` limitam o lote.
- A execução real chama o capturador existente em sequência e grava `reports/weekly-capture-batch.json` com sucessos e falhas por semana.
- Exemplo: `node scripts/capture-weekly-range.cjs --year 2026 --dry-run`; depois de revisar o resultado, remova `--dry-run` para capturar.
- A ferramenta não fabrica links para semanas ausentes e não confunde páginas de texto diário com programas semanais.
