# Etapa 50 — Auditoria semântica conservadora

- Comparador agora avalia durações quando os caminhos contêm `duration`, `lengthSeconds` ou `durationSeconds`.
- Aceita números, segundos/minutos/horas explicitamente indicados e formatos `MM:SS` ou `HH:MM:SS`.
- Diferenças de até um segundo são toleradas apenas nesta auditoria semântica; a comparação JSON estrita continua registrando a diferença.
- Campos com nomes `date`, `datetime`, `publishedAt` ou `scheduledAt` podem ser comparados como instantes ISO quando ambos forem parseáveis.
- Valores ambíguos ou formatos não reconhecidos são sinalizados para revisão, nunca convertidos por suposição.
- Não há normalização semântica automática de ordem, títulos, URLs, referências bíblicas ou identidade de publicações.
