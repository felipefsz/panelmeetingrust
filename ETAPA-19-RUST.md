# Etapa 19 — Cache semanal seguro e fallback da prévia Rust

## Objetivo

Avançar a migração do ciclo semanal sem promover a prévia estrutural existente a reunião ativa. A auditoria do legado confirma que o fluxo oficial `POST /api/refresh` prepara um resultado completo em worker separado, valida ano/semana/tipo/idioma, grava o cache semanal e só então ativa a reunião. A prévia Rust ainda não tem publicação, capa, estudo bíblico enriquecido, mídias ou parser de fim de semana; portanto, conectá-la diretamente ao estado ativo seria uma regressão.

## Implementação desta etapa

- `POST /api/meeting/preview` valida ano e semana ISO real, não apenas o intervalo numérico 1–53.
- A prévia fica restrita explicitamente a `midweek`. Solicitações `weekend` retornam HTTP 501 com `meetingTypeNotMigrated`; o parser não tenta tratar o estudo de A Sentinela como programa de meio de semana.
- Cache separado e versionável por semana, idioma e tipo: `cache/weeks/week-YYYY-WW/<idioma>/midweek/preview.json`.
- O envelope do cache contém `schemaVersion`, ano, semana, idioma, tipo, `savedAt` e a resposta.
- Cache só é aceito quando todos os campos de identidade coincidem e a resposta declara `complete:false` e `canActivate:false`.
- Sem `force:true`, a rota responde diretamente do cache quando ele tem menos de seis horas; cache vencido provoca nova consulta. Com `force:true`, tenta a fonte oficial mesmo com cache recente.
- Se a atualização remota falhar, uma prévia anterior é devolvida como stale, identificada em `cache.stale` e acompanhada de aviso. Sem cache, retorna erro 502.
- A gravação usa arquivo temporário e o helper de substituição já utilizado pelos catálogos, preservando o cache anterior em falhas de publicação.
- Nenhum caminho desta etapa altera `state.meeting`, o cache oficial `midweek.json`/`weekend.json`, nem o overlay.

## O que não foi migrado

- `POST /api/refresh` e o ciclo de worker/estado de preparação ainda são PowerShell legado.
- Parser completo de `MeetingData.ps1`, `Get-WeekendMeeting` e enriquecimento `Complete-MeetingWithWolCatalog` ainda não foram portados.
- Cache de prévia não é cache de reunião oficial e não pode ser usado para ativar uma reunião.
- Fila de downloads não é iniciada pela prévia, pois ela não contém mídia resolvida.

## Testes adicionados

- Semana ISO inexistente (por exemplo, semana 53 em ano sem semana 53) é rejeitada.
- Caminho do cache separa ano/semana, idioma e tipo.
- Identidade do cache rejeita semana, idioma ou tipo divergentes.

## Validação

Os testes estáticos Node e contratos são executáveis neste ambiente. `cargo check`/`cargo test` só podem ser considerados aprovados após execução em ambiente com toolchain Rust; esta etapa não declara compilação Rust aprovada.
