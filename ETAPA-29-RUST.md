# Etapa 29 — correspondência documental WOL mais rigorosa

- O enriquecimento agora prioriza igualdade exata de `documentId` entre o estudo e o catálogo.
- Na ausência de ID, o fallback por `shortTitle`, `fullTitle` ou `mnemonic` exige igualdade após normalização alfanumérica; correspondências por prefixo foram removidas para evitar falsos positivos.
- `catalogReference.confidence` diferencia `document-id-exact` de `title-exact`.
- Os metadados originais do estudo permanecem intactos. A correspondência por título ainda não equivale a validação editorial humana.
