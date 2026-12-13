# Etapa 30 — primeira versão do parser de fim de semana

- O endpoint `/api/meeting/preview` passa a aceitar `type: "weekend"` e usa cache separado por semana, idioma e tipo.
- O resolver localiza a listagem oficial e procura o artigo de estudo de A Sentinela por contexto semântico e caminho WOL da biblioteca configurada.
- O parser extrai título, objetivo quando o rótulo configurado está presente, texto bíblico, imagens/vídeos presentes no artigo e referências a cânticos.
- Cria a estrutura do programa com discurso público (30 min) e estudo de A Sentinela (60 min), associando o artigo, imagens e mídias à parte de estudo.
- Limitações deliberadas: tema/orador do discurso público, capa/edição, resolução audiovisual dos cânticos e enriquecimento documental completo ainda não estão migrados. O parser não afirma conclusão nem ativa reunião.
