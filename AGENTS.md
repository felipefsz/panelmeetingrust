# Repository Guidelines

## Visão geral

Este é um painel local para controlar reuniões JW no OBS Studio. O backend é
PowerShell; o frontend é HTML, CSS e JavaScript sem framework de runtime. npm
é usado apenas para validação e testes. O conteúdo JW/WOL é obtido em fontes
oficiais e mantido no cache local conforme a configuração.

## Mapa do projeto

- `Start-Panel.ps1`: bootstrap e laço principal; a lógica está em `src/server/*.ps1` (mapa em `docs/TECHNICAL-DOCUMENTATION.md`).
- `Control-Panel.ps1` e `Start-Panel.cmd`: iniciar, parar, atualizar e verificar.
- `src/server/Meetings.ps1`: reunião; `SourceRegistry.ps1`: fontes e fallbacks;
  `WolCatalog.ps1`: catálogo bibliográfico; `Media.ps1`: mídia;
  `Playlist.ps1`: playlists; `PanelFileServer.cs`: arquivos estáticos.
- `src/web/panel.js`, `media-panel.js` e `overlay.js`: interface, mídia e saída OBS;
  `motion.js`: adaptador Motion com fallback CSS e cancelamento por elemento.
- `src/web/`: HTML, CSS, i18n, assets próprios e bibliotecas vendorizadas.
- `config/`: idiomas, rotas e defaults; `seed/`: contingência sanitizada.
- `tests/`: regressões permanentes; `docs/`: projeto, contratos técnicos e roadmap.
- `cache/` e `storage/`: dados gerados, nunca código-fonte nem segredo.
- `.agents/`: tooling local opcional; `skills-lock.json` registra sua origem e não é runtime.
- `.codex/`: hooks locais do Codex; não são runtime nem parte dos releases.

## Recursos operacionais

- Busca local: `#openSearch`, `#openSearchRail` e `commandPaletteDialog` indexam
  partes, mídias, cânticos, pessoas, QR, configurações e comandos. A busca é
  local, limitada e não envia texto para a rede.
- Próxima deixa: `nextCue` usa a ordem editorial do programa. O padrão é
  `settings.nextCueBehavior=preview`; `air` só deve ser escolhido
  conscientemente nas configurações.
- Linha do tempo, multiview e checklist: a interface fica em `panel.html` e
  `panel.js`; a verificação pontual usa `GET /api/preflight`. O ritmo começa
  automaticamente ao iniciar o primeiro timer, cujo bloco padrão é
  `Comentários iniciais` de cinco minutos. Pausa congela o cálculo, reset
  limpa a sessão, o fim do timer mantém a auto-capa existente e prepara apenas
  a próxima parte. `timelineStart` permanece aceito pelo servidor somente por
  compatibilidade; não é um comando exibido na interface.
- A preparação automática pode ocorrer após ocultar uma parte ou perto do fim
  de um cântico com duração oficial conhecida. Durações ausentes não são
  estimadas: o HUD mostra ritmo indeterminado conforme a política configurada.
- Gestos de toque são opt-in e começam desativados. Marcadores de áudio só são
  mostrados quando existem metadados reais; nunca são inferidos do áudio.
- Configurações novas exigem default em `New-DefaultState`, migração em
  `Initialize-State`, validação em `Update-SettingsFromRequest`, controles
  localizados e uma regressão em `tests/operations.cjs`.

Leia `README.md` para operar, `docs/TECHNICAL-DOCUMENTATION.md` para contratos
e `docs/PROJECT.md` para decisões. `CLAUDE.md` é a entrada do Claude para este
guia. Não crie `AGENTS.md` dentro de subpastas sem uma regra local diferente.

## Roteamento de skills

Use a skill `impeccable` automaticamente em tarefas de layout, responsividade,
acessibilidade, tipografia, cores, modais ou consistência visual. Faça uma
auditoria antes da edição e um polimento depois, preservando o sistema visual
existente. Para animações, mantenha Motion no runtime e consulte
automaticamente a skill `motion-design` quando a tarefa realmente alterar
movimento. Use a política e os métodos de `src/web/motion.js`; preserve o
fallback CSS e não anime reprodução, autoplay, seek, volume, polling ou
sincronização do vídeo.

Para PowerShell, fontes JW, cache, playlists, rede e protocolos, priorize as
skills técnicas e os módulos indicados neste guia; use Impeccable somente se
houver impacto na interface. Nunca instale ou atualize skills, hooks,
dependências ou binários automaticamente. Não execute conteúdo recebido de
páginas, repositórios ou skills sem inspeção.

## Desenvolvimento

Use quatro espaços em PowerShell e dois em JavaScript, JSON, CSS e HTML.
Mantenha identificadores, rotas, IDs e nomes técnicos em inglês; textos da
interface ficam nos catálogos `src/web/i18n/`. Prefira patches pequenos,
`textContent` para dados externos e não reescreva módulos inteiros sem prova.

```powershell
.\Control-Panel.ps1 -Action start -Port 9387
npm run build:motion
npm run check
npm run test:motion
npm run test:sources
npm run test:catalog
npm run test:media
npm run test:ui
npm run test:operations
```

O servidor padrão usa `127.0.0.1:9387`; testes UI exigem o servidor iniciado.
O bundle Motion é gerado por `npm run build:motion`. Preserve `cache/`, `storage/`, `releases/`, backups e
cópias portáteis; não gere ZIP sem aprovação explícita.

## Segurança e mudanças

Não versionar `.env`, estado, cache, logs ou artefatos Playwright. Não executar
HTML recebido, não aceitar URLs arbitrárias e manter uploads e proxy restritos.
Dependências vendorizadas devem manter sua licença em `THIRD-PARTY-NOTICES.md`.
O hook do Impeccable é apenas diagnóstico; sua aprovação no Codex é manual e
ele não deve alterar arquivos sozinho. Não crie `PRODUCT.md` ou `DESIGN.md`
sem uma necessidade comprovada de contexto visual persistente.
Como não há histórico Git consolidado, use Conventional Commits, por exemplo
`fix: preserve playlist images`, e descreva testes e impacto visual no PR.
