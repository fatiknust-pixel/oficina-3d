import { createElement, type ComponentType } from 'react'
import type { PropsComp } from './comum'
import Atego from './Atego'
import Modelo from './Modelo'

// Lista da galeria. Cada item usa o .glb de public/modelos; "Geo" é o modelo geométrico alternativo (se existir).
export type ItemCatalogo = {
  id: string
  nome: string
  grupo: 'Caminhões' | 'Equipamentos de baia' | 'Bancada' | 'Máquinas'
  Comp: ComponentType<PropsComp>
  Geo?: ComponentType<PropsComp>
  medidas: { comprimento: number; largura: number; altura: number } // m, tiradas do .glb
  cores?: { nome: string; cor: string }[]
}

const CORES_CAMINHAO = [
  { nome: 'Branco', cor: '#e8ebee' },
  { nome: 'Azul', cor: '#1f3fa8' },
  { nome: 'Vermelho', cor: '#b5121b' },
  { nome: 'Laranja', cor: '#f07c12' },
]

// arquivo .glb, material da lataria (para trocar a cor) e medidas
const glb = (arquivo: string, corMaterial?: string): ComponentType<PropsComp> => {
  const C = (p: PropsComp) => createElement(Modelo, { ...p, arquivo, corMaterial })
  C.displayName = `Modelo(${arquivo})`
  return C
}
const m = (comprimento: number, largura: number, altura: number) => ({ comprimento, largura, altura })

export const CATALOGO: ItemCatalogo[] = [
  { id: 'atego', nome: 'Atego (chassi com cabine)', grupo: 'Caminhões', Comp: glb('atego', 'M_edf0f1'), Geo: Atego, medidas: m(7.76, 3, 3.3), cores: CORES_CAMINHAO },
  { id: 'accelo', nome: 'Accelo (chassi com cabine)', grupo: 'Caminhões', Comp: glb('accelo', 'M_b4b9c0'), medidas: m(5.66, 2.56, 2.65), cores: CORES_CAMINHAO },
  { id: 'axor', nome: 'Axor (cavalo mecânico)', grupo: 'Caminhões', Comp: glb('axor', 'M_154899'), medidas: m(6.57, 2.96, 3.79), cores: CORES_CAMINHAO },
  { id: 'actros', nome: 'Actros (cavalo mecânico)', grupo: 'Caminhões', Comp: glb('actros', 'M_b41228'), medidas: m(6.65, 3, 4.07), cores: CORES_CAMINHAO },
  { id: 'arocs', nome: 'Arocs (caçamba basculante)', grupo: 'Caminhões', Comp: glb('arocs', 'M_ed6c0e'), medidas: m(8.87, 3.02, 3.6), cores: CORES_CAMINHAO },
  { id: 'carrinho', nome: 'Carrinho de ferramentas', grupo: 'Equipamentos de baia', Comp: glb('carrinho'), medidas: m(0.57, 0.92, 0.77) },
  { id: 'bancada', nome: 'Bancada de ajustagem', grupo: 'Bancada', Comp: glb('bancada'), medidas: m(0.77, 2.08, 1.58) },
  { id: 'torno-cnc', nome: 'Torno CNC', grupo: 'Máquinas', Comp: glb('torno-cnc'), medidas: m(1.93, 3.68, 2.35) },
  { id: 'torno-manual', nome: 'Torno manual', grupo: 'Máquinas', Comp: glb('torno-manual'), medidas: m(0.82, 3.14, 2.05) },
  { id: 'fresa-fechada', nome: 'Fresa CNC (porta fechada)', grupo: 'Máquinas', Comp: glb('fresa-fechada'), medidas: m(1.85, 2.48, 2.42) },
  { id: 'fresa-aberta', nome: 'Fresa CNC (porta aberta)', grupo: 'Máquinas', Comp: glb('fresa-aberta'), medidas: m(1.85, 2.47, 2.42) },
]
