const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const main = fs.readFileSync(path.join(root, 'rust-server/src/main.rs'), 'utf8');
const state = fs.readFileSync(path.join(root, 'rust-server/src/state.rs'), 'utf8');
const playlist = fs.readFileSync(path.join(root, 'rust-server/src/playlist.rs'), 'utf8');
const languageConfig = JSON.parse(fs.readFileSync(path.join(root, 'config/source-languages.json'), 'utf8'));
const cargo = fs.readFileSync(path.join(root, 'rust-server/Cargo.toml'), 'utf8');
const panel = fs.readFileSync(path.join(root, 'src/web/panel.js'), 'utf8');
const requiredRoutes = ['/api/health', '/api/state', '/api/timer', '/api/speaker', '/api/action', '/api/program', '/api/settings', '/api/notification', '/api/preflight', '/api/languages', '/api/sources/status', '/api/catalog/status', '/api/catalog/refresh', '/api/songs/catalog', '/api/media/download', '/api/media/library', '/api/meeting/preview', '/api/ws'];
for (const route of requiredRoutes) {
  if (!main.includes(`"${route}"`)) throw new Error(`Rota Rust ausente: ${route}`);
}
for (const test of [
  'timer_tick_updates_runtime_without_writing_every_second',
  'timer_finishing_is_persisted_as_waiting',
  'speaker_selection_is_bounded_and_persisted',
  'qr_presentation_rejects_non_http_links',
  'program_add_update_delete_are_validated_and_persisted',
  'rebuilding_official_library_preserves_local_cache_metadata',
  'media_cache_result_updates_current_library_atomically',
  'next_cue_and_timeline_controls_work'
]) {
  if (!state.includes(test)) throw new Error(`Teste Rust esperado ausente: ${test}`);
}
for (const dependency of ['axum', 'tokio', 'serde_json', 'chrono', 'tempfile', 'reqwest', 'regex', 'sha2', 'sha1', 'futures-util', 'html-escape', 'zip', 'image', 'rusqlite']) {
  if (!cargo.includes(dependency)) throw new Error(`Dependência Rust ausente: ${dependency}`);
}
if (!main.includes('get_languages') || !main.includes('config/source-languages.json')) {
  throw new Error('Endpoint de idiomas não está ligado à configuração central.');
}
if (!languageConfig.defaultLanguage || !languageConfig.profiles || !languageConfig.profiles.pt) {
  throw new Error('Configuração central de idiomas inválida.');
}
if (!main.includes('get_sources_status') || !main.includes('get_catalog_status') || !main.includes('shared/wol-catalog')) {
  throw new Error('Endpoints de diagnóstico de fontes/catálogo não refletem o cache oficial.');
}
if (!main.includes('refreshSupported\": true') || !main.includes('JW Library ainda não foi portada')) {
  throw new Error('Limitações da migração de fontes não estão explícitas na API.');
}
if (!panel.includes('/api/catalog/refresh') || !panel.includes('240000')) {
  throw new Error('A interface não está preparada para a atualização remota do catálogo WOL.');
}
if (!main.includes('catalog_document_identity_valid') || !main.includes('Policy::custom') || !main.includes('parse_catalog_html')) {
  throw new Error('O resolvedor remoto não valida identidade, redirecionamentos e conteúdo do catálogo.');
}
if (!main.includes('resolve_weekly_meeting_preview') || !main.includes('weekly_listing_valid') || !main.includes('parse_weekly_meeting_preview') || !main.includes('complete\":false')) {
  throw new Error('A prévia semanal Rust não valida a fonte ou não declara explicitamente seu estado parcial.');
}
if (!main.includes('parse_song_catalog') || !main.includes('refresh_song_catalog') || !main.includes('song_catalog_path') || !main.includes('mediaLanguageAliases')) {
  throw new Error('Resolvedor Rust do catálogo de cânticos não está completo.');
}
if (!main.includes('download_official_media') || !main.includes('legacy_media_file_name') || !main.includes('valid_video_signature') || !main.includes('shared/media') || !main.includes('media_download_lock') || !main.includes('MAX_BYTES')) {
  throw new Error('Resolvedor/download de mídia oficial não valida cache, assinatura e domínio.');
}
if (!main.includes('get_media_download_status') || !main.includes('try_lock_owned') || !main.includes('tokio::spawn') || !state.includes('set_media_download') || !main.includes('mediaDownloadRunning')) {
  throw new Error('Fila de download em segundo plano ou publicação do progresso não está implementada.');
}
if (!main.includes('songPatterns') || !main.includes('openingCommentsPatterns') || !main.includes('openingCommentsSeconds') || !main.includes('mediaResolved":false')) {
  throw new Error('A prévia semanal Rust não extrai cânticos/comentários iniciais ou não declara mídias pendentes.');
}
if (!main.includes('build_official_media_library') || !main.includes('post_media_library_rebuild') || !state.includes('set_official_media_library') || !main.includes('study-image') || !main.includes('watchtower-cover')) {
  throw new Error('A biblioteca oficial de mídia não preserva o contrato de associação editorial.');
}
if (!main.includes('media_library_merges_part_images_and_video_fields_even_when_media_array_is_partial') || !main.includes('pending_video_poster') || !main.includes('videoPoster')) {
  throw new Error('A biblioteca não cobre os campos alternativos de mídia/poster das partes de meio de semana.');
}
if (!main.includes('auto_download_enabled') || !state.includes('playbackUrl') || !state.includes('localPath') || !state.includes('localUrl') || !main.includes('downloadQueue')) {
  throw new Error('A integração automática da biblioteca com cache local e fallback remoto está incompleta.');
}
if (!main.includes('post_media_library_rebuild(State(ctx)).await') || !main.includes('mediaDownloadEnabled') || !main.includes('previous_enabled')) {
  throw new Error('A fila automática não está conectada à atualização do programa ou à configuração do usuário.');
}
if (!state.includes('durable_change') || !state.includes('self.persist(&snapshot).await')) {
  throw new Error('Persistência otimizada do temporizador não encontrada.');
}

if (!main.includes('post_playlist_upload') || !main.includes('post_playlist_commit') || !playlist.includes('ThumbnailFilePath') || !playlist.includes('inspect_and_stage') || !playlist.includes('valid_media_signature') || !playlist.includes('ThumbnailFilePath')) {
  throw new Error('Importação JW Library e extração de poster não estão conectadas ao servidor Rust.');
}
if (!main.includes('apply_weekend_opening_song') || !main.includes('weekend_opening_song_cache_matches') || !main.includes('meeting_parity_audit') || !main.includes('activationAllowed')) {
  throw new Error('Seleção do cântico de abertura ou auditoria estrutural de paridade ausente.');
}

if (!main.includes('resolve_weekly_publication') || !main.includes('publication_metadata_uses_listing_month_and_configured_bimonthly_period') || !main.includes('publicationResolved')) {
  throw new Error('Resolvedor de metadados da publicação semanal ausente/incompleto.');
}
if (!main.includes('enrich_weekly_with_wol_catalog') || !main.includes('wol_catalog_enrichment_matches_study_book_without_overwriting_study_data') || !main.includes('wolCatalog')) {
  throw new Error('Enriquecimento de estudos pelo catálogo WOL ausente/incompleto.');
}

for (const required of ['meeting_parity_audit', 'activationAllowed', 'parityReady']) {
  if (!main.includes(required)) throw new Error(`Gate de paridade Rust ausente: ${required}`);
}
const parityScript = fs.readFileSync(path.join(root, 'scripts/meeting-parity.cjs'), 'utf8');
for (const required of ['meetingpanel-parity-report-v1', 'compareValues', 'identityMismatches', 'activationAllowed: false']) {
  if (!parityScript.includes(required)) throw new Error(`Comparador de paridade ausente: ${required}`);
}
if (!fs.existsSync(path.join(root, 'scripts/Save-MeetingParityCapture.ps1')) || !fs.existsSync(path.join(root, 'tests/fixtures/meeting-parity/README.md'))) {
  throw new Error('Ferramentas de captura de referência PowerShell/Rust ausentes.');
}

console.log('Rust contract static checks passed. (Não substitui cargo check/test.)');

if (!state.includes('apply_media_cache_result') || !state.includes('cacheStatus') || !state.includes('playbackUrl')) {
  throw new Error('Resultado de download não é aplicado atomicamente à biblioteca atual.');
}
if (!state.includes('previous_items') || !state.includes('cachedBytes')) {
  throw new Error('Reconstrução da biblioteca não preserva metadados de cache já resolvidos.');
}
if (!main.includes('seen_urls') || !main.includes('.take(100)')) {
  throw new Error('Reconciliação automática não deduplica URLs nem respeita o limite da fila.');
}

if (!main.includes('Biblioteca de mídia reconciliada na inicialização') || !main.includes('post_media_library_rebuild(State(context.clone())).await')) {
  throw new Error('A reunião persistida não é reconciliada automaticamente na inicialização do servidor Rust.');
}

if (!main.includes('valid_iso_week') || !main.includes('meeting_preview_cache_path') || !main.includes('preview_cache_identity_valid') || !main.includes('meeting_preview_cache_is_fresh') || !main.includes('write_meeting_preview_cache')) {
  throw new Error('Cache semanal da prévia não valida identidade nem gravação atômica.');
}
if (!main.includes('invalidMeetingType') || !main.includes('canActivate\":false') || !main.includes('cacheAvailable') || !main.includes('resolve_weekend_meeting_preview')) {
  throw new Error('A prévia semanal não valida tipos, mantém a proteção de ativação ou integra o parser de fim de semana.');
}
if (!main.includes('iso_week_validation_accepts_real_week_53_and_rejects_nonexistent_week_53') || !main.includes('preview_cache_rejects_wrong_week_language_or_meeting_type') || !main.includes('date_range_matches_iso_week') || !main.includes('historical_iso_week_boundaries_match_known_publication_dates')) {
  throw new Error('Testes unitários de identidade, intervalo e calendário histórico semanal ausentes.');
}
if (!main.includes('extract_weekly_part_media') || !main.includes('official_absolute_url') || !main.includes('studyReference') || !main.includes('weekly_parser_extracts_official_part_media_and_study_reference')) {
  throw new Error('Parser semanal Rust não extrai mídias oficiais e referências de estudo com validação de domínio.');
}
if (!main.includes('parse_weekly_study_details') || !main.includes('weekly_study_details_extracts_book_document_chapter_subject_and_chapter_image') || !main.includes('studyPagesResolved') || !main.includes('rust-preview-v9')) {
  throw new Error('Resolução Rust dos detalhes de estudo não está integrada à prévia semanal.');
}

if (!main.includes('download_study_image') || !main.includes('studyImagesDownloaded') || !main.includes('image_format') || !main.includes('imageValidated') || !main.includes('MAX_IMAGE_BYTES')) {
  throw new Error('Download, validação binária e cache local das imagens de estudo não estão integrados.');
}
if (!main.includes('study_image_signature_accepts_raster_formats_and_rejects_html_svg')) {
  throw new Error('Teste de assinatura dos formatos de imagem de estudo ausente.');
}

if (!main.includes('extract_jwpub_cover') || !main.includes('resolve_publication_cover') || !main.includes('publicationCoverDownloaded') || !main.includes('jwpub_cover_extraction_reads_nested_contents')) {
  throw new Error('Extração segura da capa JWPUB não está integrada ou não possui testes de contrato.');
}
if (!main.includes('publication_theme') || !main.includes('publicationThemeResolved') || !main.includes('publication_theme_contains_legacy_color_contract')) {
  throw new Error('Paleta editorial da capa não foi migrada para o contrato Rust.');
}

if (!main.includes('find_weekend_article') || !main.includes('parse_weekend_article_preview') || !main.includes('weekend_parser_extracts_title_objective_scripture_and_media_without_activation') || !main.includes('document-id-exact') || !main.includes('title-exact')) {
  throw new Error('Parser de fim de semana ou correspondência documental reforçada do catálogo WOL ausente.');
}

if (!main.includes('enrich_weekend_songs') || !main.includes('songsMatched') || !main.includes('songCatalogAvailable')) {
  throw new Error('Resolução dos cânticos do fim de semana pelo catálogo oficial ausente.');
}
if (!main.includes('extract_watchtower_issue_reference') || !main.includes('watchtowerIssueCandidateFound')) {
  throw new Error('Identificação candidata da edição de A Sentinela ausente.');
}
if (!main.includes('extract_public_talk_candidate') || !main.includes('publicTalkContextFound')) {
  throw new Error('Extração contextual do discurso público ausente.');
}
if (!main.includes('song_catalog_parser_keeps_only_official_video_urls_and_duration') || !main.includes('weekend_song_enrichment_uses_only_official_video_urls_and_keeps_occurrences')) {
  throw new Error('Testes de resolução de cânticos do fim de semana ausentes.');
}

if (!main.includes('watchtower_issue_identity') || !main.includes('watchtowerIssueIdentityResolved') || !main.includes('official-library-url-year-month') || !main.includes('rust-weekend-preview-v5')) {
  throw new Error('Identidade ano/mês da edição de A Sentinela não está validada separadamente da capa.');
}
if (!main.includes('resolve_publication_cover(&client, cache_root, &publication, profile, "w")') || !main.includes('cover-{language}-{pub_code}-{issue}-jwpub') || !main.includes('watchtowerCoverAvailable')) {
  throw new Error('Capa JWPUB de A Sentinela não usa código/cache independente ou não expõe diagnóstico.');
}
if (!main.includes('extract_public_talk_details') || !main.includes('official-article-heading') || !main.includes('public_talk_details_uses_article_heading_and_only_explicit_author_metadata')) {
  throw new Error('Detalhes do discurso público não são extraídos com evidência estruturada e autoria explícita.');
}
