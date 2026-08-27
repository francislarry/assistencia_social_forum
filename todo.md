# Painel de Gestão de Parcerias - Assistência Social

## Banco de Dados e Backend
- [x] Schema: tabela `servicos` com todos os campos da planilha
- [x] Schema: tabela `gestores` com dados de gestores de parceria
- [x] Schema: tabela `obs_mes` com observações mensais
- [x] Schema: tabela `notas_mes` para anotações livres do mês
- [x] Schema: tabela `filtros_salvos` para consultas personalizadas
- [x] Migração e seed de dados da planilha Excel (1.376 registros)
- [x] Router: listagem de serviços com filtros e paginação
- [x] Router: CRUD de serviços (criar, ler, atualizar, excluir)
- [x] Router: estatísticas para dashboard
- [x] Router: importação de Excel em lote
- [x] Router: filtros salvos (salvar, listar, excluir)
- [x] Router: gestores de parceria
- [x] Router: notas livres do mês

## Frontend - Layout e Navegação
- [x] Layout base com sidebar (DashboardLayout)
- [x] Tema visual profissional (azul institucional escuro)
- [x] Navegação: Dashboard, Serviços, Gestores, Importar, Alertas, Obs. do Mês

## Frontend - Dashboard
- [x] Cards de KPIs (total serviços, vagas, repasse total, alertas)
- [x] Gráfico: distribuição por região (barras)
- [x] Gráfico: distribuição por rede de proteção (pizza)
- [x] Gráfico: top tipologias de serviço
- [x] Gráfico: repasse financeiro por SAS
- [x] Alertas de contratos próximos do vencimento (≤ 90 dias)

## Frontend - Tabela de Serviços
- [x] Tabela interativa com paginação
- [x] Ordenação por coluna
- [x] Filtros: região, SAS, rede de proteção, tipologia, tipo celebração
- [x] Busca por texto livre
- [x] Exportação para CSV
- [x] Ação: visualizar detalhes
- [x] Ação: editar registro
- [x] Ação: excluir registro

## Frontend - Visualização Detalhada
- [x] Página de detalhe do serviço com todas as informações
- [x] Seção de dados do gestor de parceria
- [x] Badge de status de vigência (ativo, vencendo, vencido)

## Frontend - Formulário de Cadastro/Edição
- [x] Formulário completo de inserção de serviço
- [x] Formulário de edição de serviço existente
- [x] Validação de campos obrigatórios

## Frontend - Importação de Excel
- [x] Upload de arquivo Excel (drag & drop)
- [x] Preview dos dados antes de importar
- [x] Confirmação e importação em lote

## Frontend - Alertas
- [x] Página de alertas de vencimento
- [x] Filtro por urgência (≤ 30, ≤ 60, ≤ 90 dias)
- [x] Indicadores visuais de criticidade

## Frontend - Filtros Salvos
- [x] Salvar conjunto de filtros com nome
- [x] Listar filtros salvos
- [x] Aplicar filtro salvo com um clique
- [x] Excluir filtro salvo

## Testes
- [x] Testes unitários para routers principais (13 testes passando)

## Entrega
- [x] Checkpoint final e publicação

## Melhorias de Busca
- [x] Campo dedicado de busca por CNPJ na página de Serviços

## Controle de Acesso
- [x] Consulta e visualização pública (sem login obrigatório)
- [x] Edição, inserção e exclusão apenas para usuários autenticados

## Controle de Acesso por Papel (Admin/User)
- [x] adminProcedure no backend para todas as mutations
- [x] Frontend mostra botões de edição apenas para admins
- [x] Dono do projeto promovido a admin automaticamente

## Gerenciamento de Usuários
- [x] Backend: listar usuários cadastrados (apenas admin)
- [x] Backend: promover/rebaixar papel de usuário (apenas admin)
- [x] Página de gerenciamento de usuários com tabela e ações
- [x] Link na sidebar para página de usuários (visível apenas para admins)

## Importação Inteligente (Atualização Mensal)
- [x] Backend: importação com upsert (atualiza existentes, insere novos)
- [x] Identificar registros por processo/CNPJ como chave única
- [x] Relatório de importação: X atualizados, Y inseridos, Z removidos
- [x] Opção de substituição total ou atualização incremental

## Bugs
- [x] Gráfico de repasse mensal por SAS mostrando todos os valores zerados no dashboard

## Correções de Usabilidade e Privacidade
- [x] Busca por texto case-insensitive (funciona com minúsculas e maiúsculas)
- [x] Endereço de serviços SAICA oculto para usuários não-administradores (exibe "Sigiloso")

## Módulo de Contratos Administrativos
- [x] Schema: tabela `contratos` com todos os campos normalizados
- [x] Migração e seed de dados (2024 do site + 2025 e 2026 das planilhas)
- [x] Router: listagem com filtros, busca e paginação
- [x] Router: detalhe do contrato
- [x] Router: estatísticas para dashboard de contratos
- [x] Router: importação de planilha Excel de contratos
- [x] Frontend: seção "Contratos Administrativos" na sidebar (separada de Parcerias)
- [x] Frontend: tabela de contratos com filtros e busca
- [x] Frontend: página de detalhe do contrato
- [x] Frontend: dashboard de contratos (KPIs, gráficos, alertas)
- [x] Frontend: importação de planilha de contratos
- [x] Testes unitários para routers de contratos

## Módulo de Inscrições COMAS
- [x] Schema: tabela `inscricoesComas` com todos os campos normalizados
- [x] Migração e seed de dados (cruzamento das duas planilhas)
- [x] Router: listagem com filtros, busca e paginação
- [x] Router: detalhe da inscrição
- [x] Router: estatísticas para dashboard COMAS
- [x] Router: importação de planilha Excel COMAS
- [x] Frontend: seção "Inscrições COMAS" na sidebar
- [x] Frontend: tabela de inscrições com filtros e busca
- [x] Frontend: página de detalhe da inscrição
- [x] Frontend: dashboard COMAS (KPIs, alertas de manutenção)
- [x] Frontend: importação de planilha COMAS
- [x] Testes unitários para routers COMAS

## Resolução COMAS 2547/2025 e Página de Manutenções do Ano
- [x] Extrair inscrições do Anexo da Resolução 2547/2025 (PDF)
- [x] Cruzar com banco e identificar inconsistências no campo proximaManutencao
- [x] Corrigir registros com proximaManutencao incorreto
- [x] Criar página "Manutenções do Ano" com lista filtrada por ano corrente
- [x] Adicionar campo de prazo/resolução de referência para manutenções do ano
- [x] Integrar na sidebar do módulo COMAS
- [x] Testes e checkpoint

## Melhorias de UX e Transparência
- [x] Componente de aviso de fonte oficial (discreto, reutilizável)
- [x] Aviso nos dashboards: Parcerias, Contratos e COMAS
- [x] Contratos: ordenar vigentes primeiro por padrão
- [x] Contratos: filtro de vigência (Vigentes / Vencidos / Todos)

## Melhorias de Navegação e Visual
- [x] Indicador visual de vigência na tabela de contratos (verde/amarelo/vermelho)
- [x] Aviso de fonte oficial nas páginas de detalhe (ServicoDetalhe, ContratoDetalhe, ComasDetalhe)
- [x] KPI "Vencidos" clicável no Dashboard de Contratos (navega para listagem filtrada)

## Sigilo de Endereço Ampliado
- [x] Estender sigilo de endereço para: CASA DE PASSAGEM PARA MULHERES VÍTIMAS DE VIOLÊNCIA DOMÉSTICA E FAMILIAR (CPMSV), CENTRO DE ACOLHIDA PARA MULHERES EM SITUAÇÃO DE VIOLÊNCIA e SERVIÇO DE PROTEÇÃO SOCIAL ÀS CRIANÇAS E ADOLESCENTES VÍTIMAS DE VIOLÊNCIA (SPSCAVV)

## Melhorias de Usabilidade (Filtros)
- [x] Página Serviços: filtros sempre visíveis (sem toggle de mostrar/ocultar)

## Correção Urgente - Contratos Administrativos
- [x] Analisar planilhas e identificar duplicatas e CNPJs incorretos
- [x] Limpar banco e reimportar dados corretos
- [x] Corrigir CNPJs errados (Planar Distribuidora, America Serve) - cada empresa agora é registro independente
- [x] Melhorar busca: adicionar campo CNPJ e busca por nome de empresa

## Bug - Busca de Contratos
- [x] Busca por nome e CNPJ retorna zero resultados (bug reportado pelo usuário) - corrigido: busca muda vigência para "todos" automaticamente

## Bug - Busca por CNPJ em Contratos
- [x] Busca por CNPJ no campo separado não funciona - unificar em campo único

## Correção de Dados - CNPJs
- [x] Corrigir CNPJ da Planar Distribuidora: de 52.968.361/0001-20 para 52.454.382/0001-27
- [x] Corrigir CNPJ da America Serve: de 52.968.361/0001-20 para 09.424.115/0001-88

## Bug/Melhoria - CNPJ em Contratos
- [x] Exibir CNPJ na página de detalhe do contrato (atualmente não aparece)
- [x] Corrigir busca por CNPJ na listagem: Planar e America Serve não são encontradas pelo CNPJ

## Análise e Correção de Dados - Planilhas Jan/Fev 2026
- [x] Analisar todas as abas das planilhas de janeiro e fevereiro 2026
- [x] Comparar dados das planilhas com o banco de dados do sistema
- [x] Identificar causa do repasse mensal incorreto (R\$ 3.506.000 vs valor real) - causa: coluna "VALOR DO REPASSE MENSAL" não era mapeada
- [x] Identificar inconsistências nos serviços por região - causa: coluna regiao vazia, usar coluna SAS
- [x] Verificar se há abas/campos novos nas planilhas não contemplados no sistema
- [x] Corrigir importação ou dados no sistema - 1.378 registros corrigidos, mapeamento atualizado
- [x] Corrigir gráfico de serviços por região para usar SAS quando região está vazia

## Histórico de Importações com Rollback (Admin)
- [x] Schema: tabela `importacaoHistorico` com metadados (data, usuário, qtd registros, mês referência)
- [x] Schema: tabela `importacaoSnapshot` com cópia dos dados antes de cada importação
- [x] Backend: salvar snapshot automático antes de cada importação de planilha de serviços
- [x] Backend: procedure para listar histórico de importações (admin)
- [x] Backend: procedure para restaurar snapshot de uma importação anterior (admin)
- [x] Backend: comparar snapshot anterior com dados atuais (diff resumido)
- [x] Frontend: página "Histórico de Importações" visível apenas para admins
- [x] Frontend: tabela com lista de importações (data, usuário, mês, qtd alterações)
- [x] Frontend: botão "Ver diferenças" mostrando resumo do que mudou
- [x] Frontend: botão "Restaurar esta versão" com confirmação
- [x] Testes e checkpoint

## Correção de Serviços Sigilosos no Dashboard
- [x] Analisar como SAS dos sigilosos está nas planilhas de janeiro e fevereiro
- [x] Verificar no banco quantos registros têm sas="SIGILOSO" e qual era o valor correto
- [x] Corrigir importação: preservar SAS real dos sigilosos (ocultar só endereço/nome fantasia)
- [x] Corrigir dados no banco: restaurar SAS real dos sigilosos importados com fevereiro - 197 de 200 corrigidos
- [x] Verificar gráfico do dashboard após correção - gráfico agora mostra todos os territórios sem barra SIGILOSO

## Proteção de Dados e Relatório de Diff de Importações
- [x] Proteger dados originais na importação: nunca sobrescrever endereço/distrito com valor vazio
- [x] Backend: gerar diff campo a campo ao importar (quais campos mudaram em cada serviço)
- [x] Backend: salvar diff campo a campo na tabela importacao_diff, vinculada ao histórico de importações
- [x] Frontend: exibir diff detalhado no Histórico de Importações (por serviço, campo a campo)
- [x] Frontend: tela de preenchimento manual de SAS para sigilosos sem região definida
- [x] Frontend: filtro/busca de sigilosos sem SAS na tela de administração

## Investigação e Restauração de Endereços
- [x] Comparar endereços na planilha de resumo original vs banco atual - causa: planilha de fevereiro não tem coluna de endereço
- [x] Identificar causa dos endereços ausentes em serviços não-sigilosos
- [x] Restaurar endereços ausentes a partir da planilha de resumo original de janeiro - 192 restaurados, 24 novos de fev sem endereço
- [x] Garantir que sigilosos mostrem "Endereço sigiloso" para público e endereço real para admin

## Identidade Visual FAS-SP
- [x] Upload do logo FAS-SP para CDN
- [x] Simplificar mensagem de sigilo: remover texto "(visível apenas para administradores)"
- [x] Aplicar cores FAS-SP: vermelho e cinza escuro no tema
- [x] Adicionar logo FAS-SP na sidebar do DashboardLayout
- [x] Logo discreto nas páginas

## Atualização de Dados e Separação de Serviços Vencidos
- [x] Importar planilha de Abril/2026 (1.385 registros atualizados)
- [x] Limpar duplicatas geradas durante importação
- [x] Separar serviços vencidos: aba "Parcerias Ativas" padrão + aba "Histórico / Encerrados"
- [x] Corrigir totais do dashboard para considerar apenas serviços ativos

## Auditoria da Atualização Julho/2026
- [x] Comparar a planilha de julho de 2026 com a base de dados atual, identificando inclusões, ausências e duplicidades
- [x] Validar totais de serviços ativos, vagas e repasse mensal contra a planilha de referência
- [x] Auditar a preservação de endereços e da regra de sigilo, mantendo para administradores os dados históricos já conhecidos
- [x] Corrigir apenas inconsistências comprovadas e validar os resultados no painel
- [x] Elaborar relatório detalhado de auditoria com achados, correções e pendências de dados
- [x] Verificar e corrigir o processamento das abas complementares da planilha mensal, incluindo Gestores da Parceria e Obs do Mês
- [x] Impedir a entrega de endereços de tipologias sigilosas pela API a usuários sem perfil administrativo
- [x] Corrigir o leitor de planilhas para usar a aba Serviços, valores numéricos brutos e a soma das vagas de acolhimento noturno
- [x] Restaurar os componentes financeiros, vagas e vigências afetados na atualização de julho a partir da planilha oficial
- [x] Sincronizar as abas Gestores da Parceria e Obs do Mês da planilha de julho sem importar abas de consolidação como registros
