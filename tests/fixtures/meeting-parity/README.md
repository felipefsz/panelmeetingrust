# Capturas de paridade Rust × PowerShell

Estas pastas são destinadas a capturas reais da **mesma reunião, semana e idioma**. Não há capturas reais incluídas nesta versão; portanto, nenhum resultado de equivalência foi presumido.

## Convenção

- `midweek/<ano>-W<semana>-<idioma>-powershell.json`
- `midweek/<ano>-W<semana>-<idioma>-rust.json`
- `weekend/<ano>-W<semana>-<idioma>-powershell.json`
- `weekend/<ano>-W<semana>-<idioma>-rust.json`

O envelope usa `meetingpanel-parity-capture-v1`, com `source`, `capturedAt`, `identity` e `meeting`. O comparador também aceita o objeto de reunião JSON sem envelope.

## Exportar uma captura

Primeiro salve o objeto integral retornado pelo fluxo PowerShell ou pelo endpoint Rust em JSON. Depois use:

```powershell
./scripts/Save-MeetingParityCapture.ps1 `
  -InputJson ./temp/meeting.json `
  -OutputJson ./tests/fixtures/meeting-parity/midweek/2026-W12-pt-powershell.json `
  -Source powershell -MeetingType midweek -Year 2026 -Week 12 -Language pt
```

Repita para Rust, mudando `-Source rust` e o arquivo de saída. Não misture semanas, idiomas ou tipos.

## Comparar

```bash
node scripts/meeting-parity.cjs --legacy <powershell.json> --rust <rust.json> --out <relatorio.json>
```

O comparador preserva a ordem dos arrays (programa, cânticos, imagens e mídias) e ignora apenas campos voláteis explicitamente listados no script. Divergências resultam em código de saída 1. Equivalência JSON não libera a ativação: é necessária revisão semântica e execução dos testes Rust.
