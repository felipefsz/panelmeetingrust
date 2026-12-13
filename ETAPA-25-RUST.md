# Etapa 25 — Metadados da publicação semanal

A prévia Rust identifica a apostila aplicável usando os caminhos de publicação configurados no perfil de idioma e os links presentes na página de listagem semanal. Quando a listagem não oferece o link esperado, calcula o mês de referência pela quinta-feira da semana ISO solicitada, sem depender da data atual.

A regra de periodicidade bimestral replica o comportamento de `Get-WorkbookIssueMonth`: meses sem entrada própria em `periodPairs` recuam para o mês inicial do período. O objeto `publication` passa a incluir `symbol`, `issue`, `period`, `title`, `sourceUrl`, idioma escrito e indicadores separados para metadados e capa.

**Limite:** esta etapa não baixa o pacote JWPUB nem extrai a capa sem marca. `coverPath` permanece vazio e `coverResolved:false`; não se declara capa pronta apenas por identificar a publicação.
