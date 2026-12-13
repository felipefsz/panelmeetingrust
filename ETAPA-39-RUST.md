# Etapa 39 — detalhes estruturados do discurso público

- Quando a listagem semanal fornece um link WOL oficial dentro do bloco de discurso público, o Rust consulta a página vinculada.
- O título só é promovido a `publicTalk.title` quando há um `h1` na página oficial de documento WOL.
- O orador só é preenchido quando existe metadado explícito `author` ou `article:author`; não é inferido a partir do texto do artigo.
- A URL, o candidato original e a origem dos detalhes são preservados. Falha de rede ou página sem título mantém a informação como não resolvida.
- O resultado é associado a `publicTalk` e `program[0].talkCandidate`, sem alterar duração ou ordem do programa.
- Testes adicionados para título, autoria explícita, ausência de título e rejeição de URL não oficial.
