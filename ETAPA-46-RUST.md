# Etapa 46 — Capturas comparáveis

- Criado `scripts/capture-rust-meeting.cjs` para solicitar uma prévia ao endpoint Rust e salvar envelope `meetingpanel-parity-capture-v1`.
- A captura força atualização (`force:true`), registra a identidade retornada pelo servidor e não altera nem ativa a reunião atual.
- `scripts/Save-MeetingParityCapture.ps1` continua sendo o adaptador para salvar JSON exportado pelo fluxo PowerShell.
- `scripts/Validate-MeetingParityCapture.ps1` valida schema, origem, identidade e correspondência de ano/semana/tipo.
- Não foram geradas capturas de reuniões reais nesta etapa; dependem de servidor Rust funcional, PowerShell em execução e mesma semana/idioma/tipo.

Uso Rust:

```bash
node scripts/capture-rust-meeting.cjs --year 2026 --week 12 --type weekend --out captures/2026-W12-weekend-rust.json
```
