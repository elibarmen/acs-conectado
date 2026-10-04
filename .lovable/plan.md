# Metas clínicas separadas e vínculo mãe-bebê

## O que será ajustado

- Separar, para crianças de 0–24 meses, idosos, hipertensos e diabéticos, as consultas de médico/enfermeiro das odontológicas.
- Contabilizar na meta infantil de 9 consultas somente atendimentos realizados por médico ou enfermeiro, exibindo odontologia em indicador próprio.
- Fazer os prazos semestral e anual considerarem somente consultas realizadas por médico ou enfermeiro, sem que dentista reinicie a contagem.
- Exibir na ficha indicadores claros de acompanhamento clínico e odontológico para cada categoria aplicável.
- Manter no formulário as três especialidades e informar quais contam para as metas oficiais.
- Ao cadastrar o bebê após o parto, salvar o vínculo nos dois cadastros e mostrar atalhos entre as fichas da mãe e do recém-nascido.
- Preservar automaticamente consultas, vínculos e metas no armazenamento atual do aplicativo.

## Compatibilidade e validação

- Os novos campos de vínculo serão opcionais, mantendo todos os cadastros já salvos compatíveis.
- Rotas, categorias, consultas, vacinas, tarefas e históricos existentes serão preservados.
- Serão testados os contadores com consultas médicas, de enfermagem e odontológicas, além da navegação mãe-bebê e da persistência após recarregar a página.

## Detalhes técnicos

- Centralizar a classificação das consultas realizadas e os indicadores por paciente nas funções compartilhadas.
- Estender o paciente com `maeId` e `filhoId`, gravando ambos na mesma atualização ao criar o recém-nascido.
- Ajustar alertas infantis e periódicos para usar exclusivamente consultas médicas/de enfermagem.
- Acrescentar testes das regras de contagem e da retrocompatibilidade dos dados locais.
