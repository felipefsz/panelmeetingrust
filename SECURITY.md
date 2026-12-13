# Segurança

## Escopo

O painel foi projetado para uso local e escuta em `127.0.0.1:9387` por padrão.
Ele não oferece autenticação para exposição pública e não deve ser publicado
diretamente na internet. Uma futura função de rede local deverá exigir
autenticação, CORS restrito e endereço escolhido explicitamente.

## Proteções atuais

- Uploads validam extensão, `Content-Type`, assinatura, tamanho e caminhos.
- O importador de playlist trata o arquivo como dados e impede traversal.
- HTML, títulos, URLs, diagnósticos e nomes externos são renderizados como texto.
- O proxy aceita somente hosts oficiais permitidos e não é um proxy arbitrário.
- `.env`, estado, cache e logs ficam fora do controle de versão.
- Conteúdo remoto é validado por idioma, semana, publicação e documento antes
  de substituir estado ou cache.

Não coloque tokens, senhas ou chaves em código, `storage/`, `cache/` ou issues
públicas. Não altere instalações locais do JW Library ou do Watchtower Library.

## Reporte

Para vulnerabilidades, não publique detalhes exploráveis em issue pública.
Informe o problema de forma privada ao mantenedor, incluindo versão, passos
de reprodução, impacto e um exemplo mínimo sem dados pessoais. Não envie
segredos nem arquivos proprietários JW. Em caso de dúvida, remova dados
sensíveis antes do envio.
