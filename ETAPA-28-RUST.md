# Etapa 28 — Tema visual derivado da capa

Com a capa validada (ou recuperada do cache), a prévia calcula a paleta editorial usando amostragem das mesmas regiões relativas utilizadas por `Get-PublicationTheme`: cor do título, linha, metadados e acento. A amostragem ignora pixels quase pretos/brancos, agrupa tons em faixas de 8 níveis e aplica seleção escura para a linha.

A estrutura `publication.theme` mantém o contrato legado: `primary`, `title`, `line`, `accent`, `meta`, `soft`, `muted`, `ink`, `lineSoft` e `accentSoft`. Os tons claros são misturados com branco nos mesmos percentuais do PowerShell. O diagnóstico `publicationThemeResolved` informa quando uma capa válida alimentou a paleta.

**Limites:** o processamento depende de JPEG/PNG decodificáveis e recusa imagens acima de 80 milhões de pixels para evitar alocação excessiva. Sem capa decodificável, a publicação mantém `theme:null`; a prévia segue `complete:false` e `canActivate:false`. A extração de capa não torna a reunião completa nem ativa.
