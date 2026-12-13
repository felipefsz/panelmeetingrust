# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

[Inferido do escopo confirmado] Operadores de mídia de congregações que
preparam e controlam reuniões no OBS Studio, normalmente em um computador
Windows durante uma reunião ao vivo.

## Product Purpose

O Painel OBS - Reuniões organiza o programa da reunião, mídias oficiais e
personalizadas, QR codes, relógio e lower thirds em um painel de operação. A
saída correspondente é exibida no OBS por Browser Source. Sucesso significa
anunciar o conteúdo correto com rapidez, previsibilidade e possibilidade de
recuperação quando a rede falhar.

## Positioning

[Inferido] É uma ferramenta local, orientada à operação, que combina dados
oficiais JW/WOL, cache validado por semana e idioma, biblioteca de mídia e uma
saída OBS sincronizada sem exigir hospedagem pública ou dependência do JW
Library instalado.

## Operating Context

O operador usa `panel.html` como dock do OBS ou navegador e `overlay.html` como
saída visual. O servidor PowerShell roda por padrão em `127.0.0.1:9387`. As
reuniões de meio de semana e fim de semana são selecionáveis; conteúdo oficial
é consultado online e preservado em cache para uso offline. Português e inglês
são interfaces e idiomas de conteúdo prioritários.

## Capabilities and Constraints

O sistema oferece atualização de reuniões, semanas, imagens, vídeos, cânticos,
playlists `.jwlplaylist`, QR, timer, lower thirds, fontes Plyr/native e
catálogo bibliográfico WOL. O backend é PowerShell e o frontend é HTML, CSS e
JavaScript sem framework de runtime. O servidor continua local por padrão,
fontes externas são oficiais e validadas, uploads não executam HTML, e o
Watchtower/JW Library instalado não é dependência de runtime.

## Brand Commitments

O produto é independente e não afiliado à Watch Tower. A interface deve ser
clara para operação, preservar a identidade editorial reconhecida das fontes
JW/WOL e manter textos próprios localizáveis em português e inglês. Conteúdo,
marcas e mídias JW permanecem de seus respectivos titulares.

## Evidence on Hand

As decisões são sustentadas por `README.md`, `docs/PROJECT.md`,
`docs/TECHNICAL-DOCUMENTATION.md`, os fluxos existentes em `src/` e a suíte de
regressão em `tests/`. O projeto também possui exemplos reais de reuniões,
playlists, mídia e uso no OBS documentados e testados localmente.

## Product Principles

- A operação correta e recuperável vem antes de efeitos visuais.
- O estado do servidor é a fonte de verdade entre painel e overlay.
- Conteúdo oficial deve manter identidade de semana, idioma e publicação.
- O modo local deve ser seguro, simples e funcional sem internet após o cache.
- Melhorias visuais devem preservar leitura, foco, teclado e operação ao vivo.

## Accessibility & Inclusion

O painel deve funcionar em desktop, mobile e resoluções usadas pelo OBS, com
contraste adequado, foco visível, labels e nomes acessíveis, navegação por
teclado, áreas de toque úteis, textos alternativos e suporte a
`prefers-reduced-motion`. O overlay deve permanecer limpo e legível para quem
acompanha a reunião.
