# Adoção do Astryx no painel

O [Astryx](https://astryx.atmeta.com/) (Meta, MIT) é uma biblioteca React. O painel é JavaScript puro, então a adoção
copia o **comportamento e os valores** (molas, escalas, raios, teclado, foco), não o código React, e usa sempre a paleta
do projeto. A atribuição de licença está em `THIRD-PARTY-NOTICES.md`.

## O que já existe (etapa 1)

| Peça | Arquivo | Origem no Astryx |
|---|---|---|
| Tokens de espaçamento (escala de 6 px), raios (inner/element/container) e camadas de hover/pressionado | `src/web/ui-kit.css` | tema neutro |
| Molas `menuOpen` (resposta 0,32 s, amortecimento 0,8), `menuClose`, `alert`, `settle`, convertidas em `linear()` | `src/web/ui-kit.js` (`UIKit.spring`) | `motion/uikit/springs` |
| Popover que cresce a partir do gatilho, posicionado com inversão e limite de tela | `UIKit.Popover` | `Popover`, `menu-grow-cases` |
| Menu com setas, Home/End, digitação, Esc, Tab, itens `menuitem`/`menuitemcheckbox` e feedback de pressão | `UIKit.Menu` (`data-ui-menu`) | `DropdownMenu`, `menu-press-cases` |
| Menus do cabeçalho (status da conexão, histórico) migrados de `<details>` | `panel.html` | `Popover` |

Uso: `<div data-ui-menu><button data-ui-trigger>…</button><div data-ui-panel hidden>…itens com role="menuitem"…</div></div>`.
Respeita `data-motion="off"` e a preferência do sistema (somente no painel; o overlay segue o nível escolhido pelo operador).

## Mapa dos demais componentes

| Componente Astryx | Onde cabe no painel | Etapa |
|---|---|---|
| `AlertDialog` (alert-dialog-cases) | confirmações (excluir mídia, reiniciar linha do tempo, restaurar oficial) | 2 |
| `Dialog`, `Drawer`, `BottomSheet` | os 11 `<dialog>` (animação de entrada/saída, foco) | 2 |
| `Toast` | `notify` e o aviso de download de mídias | 2 |
| `Button`, `IconButton`, `ToggleButton`, `ButtonGroup`, `SegmentedControl` | feedback de pressão em todos os botões; seletor Meio/Fim/Auto | 2 |
| `TextInput`, `NumberInput`, `Field`, `FieldStatus`, `InputGroup`, `Switch` | formulários de Configurações; os selects "Ativado/Desativado" viram interruptores | 2 |
| `Tooltip`, `InfoTip`, `Kbd` | dicas dos ícones e atalhos | 2 |
| `DateInput`, `Calendar` | modo "data" do seletor de semana | 3 |
| `Reorderable` (list-reorder-cases) | ordem das partes e das mídias | 3 |
| `Card`, `ClickableCard`, `SelectableCard` (example-cards) | cartões de Apresentação/Programa/Mídia e pré-voo | 3 |
| `Selector`, `Typeahead`, `MultiSelector` | selects nativos | 3 |
| `TabList`, `NavMenu`, `TopNav`, `SideNav` | navegação de Configurações | 3 |
| `CommandPalette`, `PowerSearch` | busca global do painel | 3 |
| `ProgressBar`, `Slider`, `Spinner`, `Skeleton`, `EmptyState`, `Banner`, `Badge`, `StatusDot`, `MetadataList` | progresso, estados vazios, avisos, status da conexão | 3 |
| `OverflowList`, `ScrollableArea` | linha do tempo com blocos cortados | 3 |

O arquivo da biblioteca no Figma da comunidade não é acessível daqui; a referência são o site, o sandbox e o repositório.
