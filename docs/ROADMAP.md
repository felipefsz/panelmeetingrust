# Roadmap - Reuniões e Mídias

## Fase 1: Vídeos + Fim de Semana (implementada - v1.0.0)
- [x] Infraestrutura de vídeo (Get-MediaUrl, /api/video)
- [x] Player overlay (HTML5 video)
- [x] Mini-player no painel (barra inferior + modal tela cheia)
- [x] Scraping da Sentinela (Get-WeekendWatchtower)
- [x] Detecção automática fim de semana (sábado/domingo)
- [x] Entry manual discurso público
- [x] Importação JWLPLAYLIST
- [x] Configuração de qualidade (1080p padrão)

## Fase 2: Mídia Completa (implementada - v1.0.0)
- [x] Resolução de vídeos via GETPUBMEDIALINKS
- [x] Cânticos oficiais disponíveis como mídia da reunião
- [x] Galeria de imagens por parte, estudos e Sentinela
- [x] Ordem editorial, posters e importação revisável de playlists
- [x] Visão geral com anúncio e exclusão segura de mídia externa
- [x] Players nativo/Plyr configuráveis no painel e overlay
- [ ] Sincronização de áudio com marcadores
- [ ] Player de áudio dedicado para arquivos de áudio

## Fase 3: Fontes e biblioteca (próximos incrementos)
- [ ] Interface de seleção de publicações
- [ ] Navegador de Bíblia com referências cruzadas
- [ ] Notas de estudo da Bíblia
- [ ] Suporte a JWPUB completo, somente quando houver fonte e licença adequadas
- [ ] Modo apresentação (slides com texto + mídia)

## Fase 4: Multi-idioma (base implementada)
- [x] Perfis PT e EN e troca sem perder a semana selecionada
- [x] Download de publicações e mídia no idioma escolhido
- [x] Interface base traduzida
- [ ] Perfis adicionais conforme disponibilidade oficial

## Fase 5: Resiliência e governança
- [x] Registro de fontes, fallbacks e validação de identidade
- [x] Catálogo WOL complementar por idioma
- [x] Cache separado por semana, idioma e tipo de reunião
- [x] Documentação, licença e orientações de segurança
- [ ] Busca sob demanda no catálogo de publicações
- [ ] Acesso autenticado opcional na rede local

## Fase 6: Operação assistida (implementada - v1.0.0)
- [x] Busca local de partes, mídias, cânticos, pessoas, QR, configurações e comandos
- [x] Próxima deixa com modos de preparação e apresentação configuráveis
- [x] Linha do tempo automática com âncora editorial, timer inicial e ritmo baseado em durações conhecidas
- [x] Multiview de imagens e metadados para prévia e programa sem duplicar players
- [x] Checklist pontual de reunião, cache, fontes, mídias e oradores
- [x] Gestos de toque opt-in com limiares seguros e fallback de mouse/teclado
- [x] Marcadores de áudio condicionais quando fornecidos por metadados reais
- [x] Atalhos editáveis para as ferramentas de operação

O plugin nativo do Stream Deck, feedback bidirecional e a migração do backend
PowerShell para C# ou Go continuam futuros. A busca do catálogo WOL sob demanda
também continua separada da busca local do painel.

---

## APIs Disponíveis

### GETPUBMEDIALINKS (Confirmado)
```
https://b.jw-cdn.org/apis/pub-media/GETPUBMEDIALINKS
  ?output=json&pub={code}&fileformat=MP4&langwritten={lang}
```

### CDN de Imagens
```
https://cms-imgp.jw-cdn.org/img/p/{pub}/{issue}/{lang}/{locale}/...
https://assetsnffrgf-a.akamaihd.net/img/p/{docid}/univ/art/...
```

### APIs Mortas/Restritas
- `data.jw-api.org` — 404
- `/apis/medialinks/v1/` — 403
- WOL é SPA — scraping via HTML

---

## Códigos de Publicação

| Código | Publicação | Tipo |
|--------|-----------|------|
| `mwb` | Apostila Vida e Ministério | Meio semana |
| `mwbv` | Vídeos da apostila | Meio semana |
| `sjjm` | Cânticos (vídeo) | Músicas |
| `w26` | A Sentinela Estudo 2026 | Fim semana |
| `wt` | A Sentinela | Geral |
| `bhs` | O que a Bíblia Ensina? | Estudo |
| `nwtsty` | NWT Estudo | Bíblia |

---

## Estrutura das Reuniões

### Meio de semana (implementado)
```
Cântico 27 e oração
├── TESOUROS DA PALAVRA DE DEUS
│   ├── Parte 1 (10 min)
│   ├── Parte 2 (10 min)
│   └── Leitura da Bíblia (4 min)
├── FAÇA SEU MELHOR NO MINISTÉRIO
│   ├── Parte 4 (3 min)
│   ├── Parte 5 (4 min)
│   └── Parte 6 (5 min)
└── NOSSA VIDA CRISTÃ
    ├── Cântico 67
    ├── Parte 7 (15 min) [vídeo]
    └── Estudo bíblico (30 min)
Cântico 132 e oração
```

### Fim de semana (implementado)
```
Cântico 89 e oração
├── DISCURSO PÚBLICO (30 min) [entrada manual]
└── ESTUDO DA SENTINELA (60 min)
    ├── Artigo com ~18 parágrafos
    ├── Imagens ilustrativas
    ├── Referências cruzadas
    └── Perguntas de revisão
Cântico 61 e oração
```

---

## JWLPLAYLIST - Formato analisado

### Estrutura do arquivo
- `manifest.json` — metadados
- `userData.db` — SQLite (Location, PlaylistItem, IndependentMedia, etc.)
- UUID-named files — imagens (thumbnails)
- `default_thumbnail.png` — miniatura padrão

### Tabelas Principais
- **Location**: Referências JW (KeySymbol, DocumentId, Track, Type)
- **PlaylistItem**: Itens da playlist (Label, Accuracy, EndAction)
- **PlaylistItemLocationMap**: Mapeia itens a JW content
- **IndependentMedia**: Mídia local (imagens UUID-named)
- **InputField**: Campos customizados (nome do orador)

O importador trata o arquivo como dados: não executa scripts, valida caminhos, limita a descompactação e mantém avisos para referências sem mídia.

---

## Comparativo com Concorrentes

| Projeto | JW-specífico | Overlay | Timer | OBS |
|---------|-------------|---------|-------|-----|
| M3 | ✅ | ❌ | ✅ | Scene switching |
| Bible Song Pro | ❌ | ✅ | ❌ | Browser source |
| FreeShow | ❌ | ✅ | ❌ | NDI+Web |
| **Nosso** | ✅ | ✅ | ✅ | **Browser source** |

---

## Padrão de Cores
- `--month-line: #577375` (teal)
- `--month-primary: #4f2b0f` (marrom)
- `--month-meta: #686868` (cinza)
- `--paper: #ffffff` (fundo)

- [x] Sincronização completa painel/overlay (play/pause, seek, volume, barra de tempo e ícones)
- [x] Modal nativo do painel responsivo e sem áudio local
- [x] Plyr do overlay em tela cheia responsiva e sem controles visíveis
