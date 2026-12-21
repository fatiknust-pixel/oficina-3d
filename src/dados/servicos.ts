import type { TipoLocal } from './oficina'

// Modelos de serviço usados como base das ordens de serviço (etapas típicas de oficina de caminhões).
// Exemplos de demonstração: ajuste os textos aqui para os procedimentos reais da oficina.
export type Servico = { id: string; nome: string; para: TipoLocal[]; horas: number; etapas: string[] }

export const SERVICOS: Servico[] = [
  { id: 'tecalon', nome: 'Troca de tubulação de ar (tecalon)', para: ['baia'], horas: 6, etapas: [
    'Esvaziar os reservatórios de ar', 'Localizar vazamentos e linhas danificadas', 'Cortar e substituir os tubos de tecalon',
    'Trocar conexões de engate rápido danificadas', 'Fixar as linhas com abraçadeiras', 'Teste de estanqueidade (sistema carregado)'] },
  { id: 'alongamento', nome: 'Alongamento de chassi / extensão de carroceria', para: ['baia'], horas: 32, etapas: [
    'Conferir projeto e medidas do entre-eixos', 'Marcar o ponto de corte das longarinas', 'Remover chicotes, tubulações e suportes da área',
    'Cortar as longarinas', 'Encaixar o prolongamento e soldar', 'Instalar reforços internos (parafusados/rebitados)',
    'Prolongar cardã, chicotes e linhas de ar', 'Reposicionar suportes e para-lamas', 'Pintura anticorrosiva', 'Conferência dimensional e laudo'] },
  { id: 'embreagem', nome: 'Troca de embreagem', para: ['baia'], horas: 10, etapas: [
    'Remover o eixo cardã', 'Remover a caixa de câmbio', 'Inspecionar o volante do motor', 'Substituir platô, disco e rolamento',
    'Reinstalar a caixa de câmbio e o cardã', 'Sangrar e regular o acionamento', 'Teste de rodagem'] },
  { id: 'freios', nome: 'Revisão do sistema de freios', para: ['baia'], horas: 8, etapas: [
    'Medir lonas e tambores', 'Substituir lonas de freio', 'Regular os ajustadores (catracas)', 'Revisar câmaras e válvulas',
    'Teste de vazamento de ar', 'Teste de frenagem'] },
  { id: 'quinta-roda', nome: 'Manutenção da quinta roda', para: ['baia'], horas: 4, etapas: [
    'Limpar e desengraxar a quinta roda', 'Inspecionar mandíbula e trava', 'Medir folga com o pino-rei', 'Regular a trava',
    'Lubrificar a mesa', 'Teste de engate e desengate'] },
  { id: 'suspensao', nome: 'Revisão de suspensão', para: ['baia'], horas: 9, etapas: [
    'Inspecionar feixes de mola', 'Trocar buchas e pinos de jumelo', 'Verificar amortecedores', 'Reapertar grampos U',
    'Conferir bolsas de ar (se houver)', 'Alinhamento de eixos'] },
  { id: 'cacamba', nome: 'Reparo da caçamba basculante', para: ['baia'], horas: 12, etapas: [
    'Inspecionar o cilindro hidráulico', 'Trocar vedações do cilindro', 'Reparar soldas e chapas da caçamba', 'Revisar tomada de força e bomba', 'Teste de basculamento'] },
  { id: 'pintura', nome: 'Funilaria e pintura da cabine', para: ['baia'], horas: 20, etapas: [
    'Desmontar acessórios', 'Funilaria e lixamento', 'Massa e correções', 'Primer', 'Pintura', 'Polimento e montagem dos acessórios'] },
  { id: 'inspecao', nome: 'Revisão preventiva / inspeção', para: ['baia'], horas: 5, etapas: [
    'Troca de óleo e filtros', 'Conferir níveis (arrefecimento, direção, freio)', 'Inspeção elétrica e iluminação', 'Inspeção de pneus',
    'Diagnóstico eletrônico', 'Checklist final e liberação'] },
  { id: 'eixo', nome: 'Usinagem de eixo', para: ['maquina'], horas: 6, etapas: [
    'Conferir desenho e material', 'Preparar e fixar a peça', 'Desbaste', 'Acabamento', 'Controle dimensional', 'Liberar peças'] },
  { id: 'bucha', nome: 'Usinagem de buchas', para: ['maquina'], horas: 4, etapas: [
    'Conferir desenho e material', 'Cortar o tarugo', 'Tornear diâmetros', 'Furação e acabamento', 'Controle dimensional', 'Liberar peças'] },
  { id: 'flange', nome: 'Usinagem de flange', para: ['maquina'], horas: 5, etapas: [
    'Conferir desenho e material', 'Fixar a peça', 'Facear e tornear', 'Furação do flange', 'Controle dimensional', 'Liberar peças'] },
  { id: 'suporte', nome: 'Fresagem de suporte', para: ['maquina'], horas: 7, etapas: [
    'Conferir desenho e programa CNC', 'Fixar a peça na morsa', 'Fresar faces', 'Fresar rasgos e furos', 'Rebarbar', 'Controle dimensional e liberação'] },
  { id: 'ajuste', nome: 'Ajuste e montagem de conjunto', para: ['bancada'], horas: 4, etapas: [
    'Separar peças e conferir a lista', 'Limpeza das peças', 'Ajuste (limagem, rebarbação)', 'Montagem do conjunto', 'Teste e conferência'] },
  { id: 'valvula', nome: 'Recondicionamento de válvula de freio', para: ['bancada'], horas: 3, etapas: [
    'Desmontar a válvula', 'Limpar e inspecionar', 'Trocar o kit de reparo', 'Montar', 'Teste na bancada de ar'] },
]
export const servicoPorId = (id: string) => SERVICOS.find(s => s.id === id)
