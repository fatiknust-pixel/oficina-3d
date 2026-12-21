import type { ComponentType } from 'react'
import type { PropsComp } from './comum'
import Atego, { ATEGO } from './Atego'

// Lista da galeria. Cada item: componente React + medidas (m) + cores possíveis.
export type ItemCatalogo = {
  id: string
  nome: string
  grupo: 'Caminhões' | 'Equipamentos de baia' | 'Bancada' | 'Máquinas'
  Comp: ComponentType<PropsComp> | null // null = ainda não feito
  medidas?: { comprimento: number; largura: number; altura: number }
  cores?: { nome: string; cor: string }[]
}

const CORES_CAMINHAO = [
  { nome: 'Branco', cor: '#d8dce0' },
  { nome: 'Azul', cor: '#1f3fa8' },
  { nome: 'Vermelho', cor: '#b5121b' },
  { nome: 'Laranja', cor: '#f07c12' },
]

export const CATALOGO: ItemCatalogo[] = [
  { id: 'atego', nome: 'Atego (chassi com cabine)', grupo: 'Caminhões', Comp: Atego, medidas: ATEGO, cores: CORES_CAMINHAO },
  { id: 'accelo', nome: 'Accelo (chassi com cabine)', grupo: 'Caminhões', Comp: null },
  { id: 'axor', nome: 'Axor (cavalo mecânico)', grupo: 'Caminhões', Comp: null },
  { id: 'actros', nome: 'Actros (cavalo mecânico)', grupo: 'Caminhões', Comp: null },
  { id: 'arocs', nome: 'Arocs (caçamba basculante)', grupo: 'Caminhões', Comp: null },
  { id: 'carretel', nome: 'Carretel de mangueira', grupo: 'Equipamentos de baia', Comp: null },
  { id: 'carrinho', nome: 'Carrinho de ferramentas', grupo: 'Equipamentos de baia', Comp: null },
  { id: 'bancada', nome: 'Bancada de ajustagem', grupo: 'Bancada', Comp: null },
  { id: 'torno-cnc', nome: 'Torno CNC', grupo: 'Máquinas', Comp: null },
  { id: 'torno-manual', nome: 'Torno manual', grupo: 'Máquinas', Comp: null },
  { id: 'fresa-cnc', nome: 'Fresa CNC', grupo: 'Máquinas', Comp: null },
]
