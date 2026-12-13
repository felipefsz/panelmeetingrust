# Etapa 49 — Pareamento controlado de capturas

- Adicionado `scripts/prepare-meeting-parity-pair.cjs` para transformar um JSON exportado do fluxo PowerShell em envelope padronizado `meetingpanel-parity-capture-v1`.
- O adaptador exige ano, semana, tipo e idioma; valida ano/semana/tipo contra a reunião exportada antes de salvar.
- O envelope registra `mode: offline-export` e `activeMeetingChanged: false`.
- O adaptador não inicia o PowerShell nem lê diretamente o estado em memória do painel. A captura depende de exportação explícita do dado legado.
- A captura Rust continua sendo feita separadamente por `capture-rust-meeting.cjs`; o comparador valida que ambas as origens e identidades correspondem.

Exemplo:

```bash
node scripts/prepare-meeting-parity-pair.cjs --legacy-input captures/legacy-export.json --legacy-out captures/2026-W12-weekend-powershell.json --year 2026 --week 12 --type weekend --language pt
node scripts/capture-rust-meeting.cjs --year 2026 --week 12 --type weekend --out captures/2026-W12-weekend-rust.json
node scripts/meeting-parity.cjs --legacy captures/2026-W12-weekend-powershell.json --rust captures/2026-W12-weekend-rust.json --out reports/2026-W12-weekend.json
```
