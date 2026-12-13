# Etapa 32 — resolução de cânticos do fim de semana

- O parser do catálogo de cânticos preserva duração, número da faixa e URL de vídeo apenas quando o endereço passa pela validação HTTPS/domínio oficial JW CDN.
- O resolvedor de fim de semana lê o catálogo compartilhado; quando o cache não contém URLs de mídia, tenta atualizá-lo pela API oficial e publica o resultado atomicamente.
- Cada ocorrência de cântico no artigo mantém sua posição/ocorrência, recebe metadados do catálogo e só é marcada como resolvida quando há URL oficial válida.
- Posters não são considerados resolvidos nesta etapa. A prévia permanece não ativável.
