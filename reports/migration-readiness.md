# MeetingPanel — prontidão geral da migração Rust

Gerado em: 2026-12-13T00:34:53.748Z

## Cobertura estática

- Rotas/métodos legados: 34
- Correspondências exatas no roteador Rust: 25 (não prova paridade funcional)
- Endpoints da interface com rota Rust correspondente: 23 de 24
- Referências semanais no corpus: 21
- Anos no corpus: 2022, 2023, 2024, 2025, 2026
- Comparações pt-BR/en: 2 (pt-PT ainda sem captura)
- Eventos anuais da Celebração: 8
- Capturas HTML reais por semana: 0 de 261
- Programas completos de fim de semana: 0 de 4
- Capturas reais PowerShell × Rust: 0
- Arquivos JSON de fixtures de paridade: 2

## Situação de validação

- Estrutura da reunião do meio de semana: cadastrada a partir das instruções oficiais S-38-T 8/26; regras versionadas para não impor estrutura atual a anos antigos.
- Celebração: datas oficiais 2022–2029 cadastradas quando há fonte; dia útil remove a reunião do meio de semana; sábado/domingo remove discurso público e estudo de A Sentinela.
- Apostila Vida e Ministério: códigos mwbYY e perfis pt-BR/pt-PT/en registrados; slugs e IDs não são traduzidos por suposição.
- Examine as Escrituras Diariamente: rota diária por locale registrada; edição/ID anual precisa ser confirmada no catálogo oficial.
- Fim de semana: os registros existentes são apenas estudos da Sentinela; não são programas completos, pois falta discurso público com fonte.
- Mídia: relatório por semana disponível; sem HTML oficial capturado, ausência de mídia permanece “não verificada”.
- HTML: captura oficial via URL e diagnóstico de estrutura, poster, mídia, duplicatas e associação editorial disponíveis; captura real ainda não realizada.
- PowerShell × Rust: comparador pronto, mas não há capturas reais pareadas.
- Cargo/OBS/PowerShell: validação de runtime ainda pendente neste ambiente.

## Bloqueios para substituir PowerShell

- `cargo check`, `cargo test` e `cargo fmt` ainda precisam ser executados.
- Testes PowerShell precisam ser executados em Windows com PowerShell compatível.
- Testes reais de semanas e programas de fim de semana precisam rodar contra o servidor Rust.
- Capturar HTML oficial das semanas e confirmar imagens, vídeos, posters e associação de mídia.
- Completar discurso público e estudo da Sentinela com referências oficiais para cada semana coberta.
- Obter comparação pt-BR, pt-PT e inglês com conteúdo real, sem copiar traduções entre idiomas.
- Verificação visual do seletor de mídias e reprodução no OBS Browser Source permanece pendente.
- Precisamos de capturas reais pareadas e sem divergências críticas.
- Importação JW Library precisa de testes reais com playlist contendo vídeo offline, poster e referência oficial online.

## Regra de ativação

**`activationAllowed: false`**. Não remover o PowerShell, não declarar paridade total e não ativar automaticamente com base apenas em fixtures.
