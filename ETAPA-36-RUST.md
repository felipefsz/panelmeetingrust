# Etapa 36 — referência estruturada do discurso público

- A extração do contexto do discurso público agora também examina o bloco HTML associado ao cabeçalho localizado.
- Quando existe um link WOL oficial nesse bloco, registra `publicTalk.sourceUrl` e `linkedTitleCandidate`.
- A URL precisa ser HTTPS e apontar para `/wol/d/` em domínio oficial.
- O título e o orador continuam sem confirmação: `resolved:false`, `title` e `speaker` permanecem vazios até existir uma fonte estruturada inequívoca.
- A informação é anexada à primeira parte como candidata, sem alterar duração, ordem ou ativar a reunião.
