# Etapa 20 — Parser semanal de meio de semana: mídias e referências editoriais

## Objetivo

Avançar o porte de `Get-MeetingData` em `src/server/MeetingData.ps1`, preservando a distinção entre uma prévia parcial e uma reunião pronta para ativação. O parser legado faz mais do que identificar cabeçalhos: para cada parte ele associa detalhes, estudo, imagens, vídeos, poster e ordem editorial. Esta etapa porta uma parte delimitada desse comportamento sem declarar equivalência completa.

## Implementação

- O parser Rust continua identificando data, leitura bíblica, seções, partes, duração, cânticos e comentários iniciais.
- Cada parte agora examina o HTML entre seu cabeçalho e o próximo cabeçalho de nível 2/3.
- Extrai imagens por `data-img-large-src`, `data-img-src`, `data-src` e `src`.
- Extrai fontes de vídeo por `video[src]` e `source[src]`, incluindo MP4/WebM.
- Resolve URLs relativas contra a página semanal e aceita somente HTTPS em `jw.org`, `jw-cdn.org` e `jwpub.org` e subdomínios correspondentes.
- Preserva a ordem de origem e associa `partId`, `sourceUrl`, `canonicalUrl`, título e poster quando disponível.
- Reconhece links `/wol/pc/` relacionados ao estudo e registra `studyReference` como referência ainda não resolvida.
- Mantém `study: null` até que a página vinculada seja consultada e seus metadados/imagem sejam validados; não finge que o `Get-StudyDetails` legado já foi portado.
- A resposta explicita `publicationResolved:false`, `studyDetailsResolved:false` e `mediaResolved:false`; continua `complete:false` e `canActivate:false`.

## Limites conhecidos

- Não porta `Save-OrderedMeetingMedia`, `Get-StudyDetails` completo, `Add-LegacyMeetingParts`, `Get-PublicationInfo` nem `Complete-MeetingWithWolCatalog`.
- Não baixa nem valida o conteúdo binário das imagens/vídeos nesta etapa; somente extrai e valida os endereços oficiais.
- A extração HTML usa regex, assim como parte do legado. Variações estruturais da página ainda exigem fixtures reais por idioma.
- O parser continua limitado a `midweek`; fim de semana permanece explicitamente não migrado.
- Nenhum dado desta prévia é ativado em `state.meeting` nem gravado no cache oficial de reuniões.

## Testes adicionados

- Extração de imagem, vídeo e referência `/wol/pc/` de uma parte.
- Rejeição de imagens/vídeos de hosts não autorizados.
- Contrato estático exige os helpers e os testes novos.

## Validação

A validação estática Node será executada nesta etapa. `cargo check` e `cargo test` não podem ser declarados aprovados sem toolchain Rust; a compilação/testes unitários Rust permanecem pendentes quando `cargo` não estiver disponível.
