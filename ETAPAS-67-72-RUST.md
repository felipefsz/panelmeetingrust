# Etapas 67–72 — Diagnóstico e preparação segura de playlists JW Library

## Evidência dos arquivos de teste

Foram inspecionados dois pacotes `.jwlplaylist` fornecidos na conversa. Ambos são ZIPs com `manifest.json`, `userData.db` SQLite e arquivos de mídia.

| Arquivo | Schema | Itens | Mídias locais mapeadas | Referências oficiais |
|---|---:|---:|---:|---:|
| `discurso_teste.jwlplaylist` | 16 | 4 | 3 | 1 |
| `363.jwlplaylist` | 16 | 1 | 1 | 0 |

No primeiro arquivo, os quatro rótulos de itens são: “1. As qualidades de Jeová”, “Apostila Vida e Ministério, julho-agosto de 2026”, “João 9:1-7” (o banco armazena HTML em negrito) e “Captura de tela 2024-10-28 203610.png”. Há três mídias locais vinculadas a três itens e uma referência oficial ligada ao primeiro item (`KeySymbol=sjjm`, `Track=1`, idioma MEPS 5). A tag é `discurso teste`.

No segundo arquivo, há um item (“anotação ctm.jpg”), uma mídia local e a tag `363`; não há referência oficial.

## Etapas

### 67 — Formato real e schema
Confirmado que `.jwlplaylist` é um contêiner ZIP e que os dois exemplos usam schema SQLite 16. O manifesto declara `userData.db`, `schemaVersion` e hash de backup.

### 68 — Modelo relacional
Mapeadas as tabelas relevantes: `PlaylistItem`, `IndependentMedia`, `PlaylistItemIndependentMediaMap`, `Location`, `PlaylistItemLocationMap`, `Tag` e `TagMap`. As relações explicam a diferença entre anexos locais e referências a publicações/faixas oficiais.

### 69 — Ferramenta de inspeção
Adicionado `scripts/inspect-jwlplaylist.py`, que valida limites de tamanho, contagem de entradas, caminhos ZIP, manifesto, banco SQLite e presença/hash dos anexos. Não extrai arquivos para o disco e não altera a playlist.

### 70 — Relatório de pré-visualização
O inspetor gera JSON com os itens em ordem, rótulos, mídias locais, metadados, duração em ticks, referências oficiais e tags. Mantém os rótulos originais do banco; HTML não é executado.

### 71 — Contratos de integração
Documentada a separação entre mídia local e referência oficial. Uma referência `Location` não deve ser tratada como arquivo local. Para se tornar selecionável, a mídia precisa ser resolvida, copiada para staging isolado e validada; URLs oficiais exigem o resolver WOL já usado pelo legado.

### 72 — Limites de aceitação
A importação/commit Rust continua bloqueada. A ferramenta é de diagnóstico somente leitura; não substitui as rotas do painel, não cria entradas na biblioteca e não altera estado. Isso evita apresentar uma prévia incompleta como importação concluída.

## Validações
- Os dois arquivos de teste foram lidos com sucesso.
- A validação verifica hash SHA-256 dos anexos que constam no ZIP.
- Não foi feita extração de mídia nem alteração dos arquivos originais.
- `cargo check/test` e execução integrada com o painel/OBS continuam pendentes neste ambiente.
