# Etapa 54 — bateria de aceitação multiplataforma

Foi criado `scripts/platform-acceptance.cjs --platform=all`, que gera uma lista de verificações para Windows, Linux e macOS, registra pré-requisitos observáveis no ambiente atual e mantém como manuais os testes que exigem inicialização real, navegador, OBS, mídia, upload/download, persistência e firewall.

O relatório em `reports/platform-acceptance.json` e `.md` distingue `pass`, `fail`, `not-run` e `manual`. Plataformas não presentes no ambiente não são simuladas nem aprovadas. Nesta execução o host é Linux; Windows e macOS permanecem não executados.

Políticas preservadas: PowerShell não pode ser removido e exposição LAN não pode ser habilitada com base nesta bateria estática.

Comando: `npm run acceptance:platforms`.
