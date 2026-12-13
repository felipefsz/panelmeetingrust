# Etapa 37 — identidade documental da edição de A Sentinela

- A extração da edição deixou de aceitar apenas links de documento WOL genéricos. Ela prioriza URLs oficiais da biblioteca que identificam a edição de A Sentinela.
- O resolvedor valida HTTPS e host JW.org, extrai ano e mês da rota editorial e consulta `monthNames` do perfil de idioma para gerar o código `YYYYMM`.
- A identidade documental é marcada separadamente da disponibilidade da capa. Um link válido pode identificar a edição mesmo quando o pacote JWPUB não estiver disponível.
- Referências sem ano/mês reconhecível, mês não configurado ou host não oficial permanecem candidatas não resolvidas.
- Testes adicionados para URL oficial, identidade ano/mês, host não autorizado e mês desconhecido.
