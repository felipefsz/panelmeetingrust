# Third-Party Notices

Este catálogo separa o código original dos componentes e conteúdos de
terceiros. A licença MIT em `LICENSE` cobre somente código, testes,
configurações e documentação originais deste projeto.

## Plyr

Path: `src/web/vendor/plyr/`. Player de vídeo selecionável no painel e no
overlay, distribuído sob MIT. A licença acompanha
`src/web/vendor/plyr/LICENSE.txt`.
Upstream: https://github.com/sampotts/plyr

## qrcode-generator

Path: `src/web/vendor/qrcode/`. Gerador local de QR, distribuído sob MIT. A
licença acompanha `src/web/vendor/qrcode/LICENSE.txt`.
Upstream: https://github.com/kazuhikoarase/qrcode-generator

## Motion

Path: `src/web/vendor/motion/`. O bundle local usa somente o núcleo mini do
Motion `13.2.0` para transições visuais do painel e do overlay. A licença MIT
acompanha `src/web/vendor/motion/LICENSE.txt`.
Upstream: https://motion.dev/ e https://github.com/motiondivision/motion

O projeto não usa Motion+ nem recursos premium. O bundle é gerado em
desenvolvimento com `esbuild`; essa ferramenta não é distribuída no runtime.

## GSAP

GSAP não é dependência nem runtime desta versão. Nenhum arquivo GSAP é
carregado pelo painel ou pelo overlay. Projetos externos que ainda distribuam
GSAP devem seguir a licença correspondente à versão usada.

## Playwright

Playwright é dependência de desenvolvimento em `package.json`, usada somente
pelos testes, sob Apache-2.0. Não é parte do runtime. A licença e os termos
devem ser revalidados antes de empacotar uma distribuição diferente.
Upstream: https://github.com/microsoft/playwright

## Ferramentas locais

`.agents/` contém tooling opcional de desenvolvimento e não é runtime nem
parte da licença do painel. O bundle Caveman possui licenciamento dividido por
diretório; consulte os arquivos de licença e `skills-lock.json` antes de
redistribuí-lo.

## Impeccable

Impeccable é tooling opcional para auditoria e refinamento visual durante o
desenvolvimento. É instalado fora do runtime, não entra no `package.json`, nos
releases nem no bundle do painel. O repositório upstream é distribuído sob
Apache-2.0; consulte a licença e os termos da versão instalada antes de
redistribuir o tooling.
Upstream: https://github.com/pbakaus/impeccable

## Conteúdo JW

Textos, publicações, marcas, imagens, vídeos, capas, fontes e ícones obtidos
de JW.org, WOL ou JW CDN pertencem aos respectivos titulares. Mídia importada
pelo usuário é responsabilidade do operador. Este projeto não é afiliado,
endossado ou distribuído pela Watch Tower Bible and Tract Society. A MIT não
concede direitos sobre conteúdo JW ou marcas de terceiros.

## Astryx Design System

Path: `src/web/ui-kit.js` e `src/web/ui-kit.css`. Primitivas de popover e menu
adaptadas para JavaScript puro a partir do comportamento e dos valores de
movimento (molas, escalas e raios) do Astryx, da Meta Platforms, distribuído
sob MIT. O código React não é copiado: o kit usa as cores e o tema deste
projeto. O aviso de licença do Astryx segue abaixo, como exigido.
Upstream: https://github.com/meta/astryx e https://astryx.atmeta.com/

```text
MIT License

Copyright (c) 2026 Meta Platforms, Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
