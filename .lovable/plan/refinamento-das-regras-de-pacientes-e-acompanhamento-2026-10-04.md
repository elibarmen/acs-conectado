# Refinamento das regras de pacientes e acompanhamento

## O que será ajustado

- Ampliar o cadastro com sexo e nome obrigatório da mãe, preservando cadastros antigos.
- Automatizar as categorias por idade: recém-nascido, criança até 11 anos, subtotal de 0–24 meses, idoso 60+ e Geral exclusiva.
- Impedir combinações inválidas: sexo masculino ou criança não podem ser gestante/puérpera; gestante e puérpera não coexistem.
- Completar o cadastro direto de puérpera com tipo, situação, data e local do parto.
- Trocar a frequência de acamados pelas combinações permitidas.
- Corrigir o painel para mostrar Crianças como total até 11 anos e destacar o subtotal de 0–24 meses.
- Separar a meta pré-natal: 7 consultas apenas com médico/enfermeiro e odontologia em contador próprio.
- Adicionar altura às consultas, reaproveitar a última medida, permitir correção para idosos e mostrar as três últimas para os demais.
- Incluir busca por nome, CPF ou CNS ao escolher pacientes em tarefas.
- Permitir participantes de grupos por categorias em lote e busca individual, mantendo os avisos por WhatsApp.

## Compatibilidade e validação

- Campos novos serão opcionais nos registros antigos, mas obrigatórios nos novos cadastros e nas edições após preenchimento.
- As regras automáticas serão calculadas sem apagar consultas, tarefas, grupos, vacinas ou históricos existentes.
- Entradas serão limitadas e validadas no formulário antes de salvar.
- O resultado será conferido no painel, cadastro, ficha, tarefas e grupos em telas ampla e móvel.

## Detalhes técnicos

- Evoluir os tipos e funções centrais de categorização sem trocar a chave de armazenamento local.
- Centralizar normalização de categorias para que cadastro, edição, filtros, contagens e alertas usem as mesmas regras.
- Estender os registros de consulta e puerpério de forma retrocompatível.
- Acrescentar testes das regras clínicas e de categorização mais críticas.
