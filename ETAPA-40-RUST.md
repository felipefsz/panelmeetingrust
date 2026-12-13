# Etapa 40 — Cântico de abertura do fim de semana

- Porta a leitura de `settings.weekendOpeningSongs` usando a chave `YYYY-WW-language`, equivalente ao legado.
- Resolve o número selecionado pelo catálogo oficial de cânticos já carregado/atualizado.
- Exige URL HTTPS oficial JW CDN antes de publicar a seleção no objeto da reunião.
- Preserva `sourceOrder: -100`, `occurrence: 0`, duração, título, vídeo e poster.
- Baixa/reutiliza poster pelo mesmo fluxo de cache dos demais cânticos.
- A prévia não altera a seleção persistida nem ativa a reunião.
- Invalida o cache de prévia quando o cântico selecionado diverge da configuração atual.

Limitação: o Rust lê a configuração persistida atual, mas a edição da seleção pela interface Rust ainda depende do fluxo de configuração/estado existente; esta etapa apenas consome a seleção já persistida.
