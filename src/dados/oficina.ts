// Planta da oficina em metros. X = da esquerda para a direita, Z = de cima para baixo da planta.
// A planta enviada é "ilustrativa, sem escala": aqui ficam medidas reais assumidas, na mesma disposição.
export const BAIA_L = 4.5 // largura de cada baia
export const BAIA_P = 12 // profundidade de cada baia
export const CORR_PRINCIPAL = 4 // corredor principal (horizontal)
export const CORR_SECUNDARIO = 3 // corredor secundário (vertical, no meio)
export const BLOCO = 3 * BAIA_L // largura de um bloco de 3 baias
export const LARGURA = 2 * BLOCO + CORR_SECUNDARIO
export const Z_PRINCIPAL = BAIA_P // início do corredor principal
export const Z_MEIO = BAIA_P + CORR_PRINCIPAL // início da 2ª fileira de baias
export const Z_BAIXO = Z_MEIO + BAIA_P // início da área de bancadas e usinagem
export const PROFUNDIDADE = Z_BAIXO + 16
export const X_DIREITA = BLOCO + CORR_SECUNDARIO

export type TipoLocal = 'baia' | 'bancada' | 'maquina'
export type Local = {
  id: string
  tipo: TipoLocal
  nome: string // "Baia 01"
  rotulo: string // "01 Atego"
  modelo: string // id do catálogo (glb)
  cor?: string
  x: number
  z: number
  senha: string // senha de exemplo do local (demonstração)
  area?: [number, number, number, number] // retângulo no chão (x0, z0, x1, z1)
}

const baia = (num: number, modelo: string, nomeModelo: string, col: number, fileira: 0 | 1, cor?: string): Local => {
  const x0 = (col < 3 ? col * BAIA_L : X_DIREITA + (col - 3) * BAIA_L)
  const z0 = fileira === 0 ? 0 : Z_MEIO
  const n = String(num).padStart(2, '0')
  return { id: `b${n}`, tipo: 'baia', nome: `Baia ${n}`, rotulo: `${n} ${nomeModelo}`, modelo, cor, x: x0 + BAIA_L / 2, z: z0 + BAIA_P / 2, senha: `baia${n}`, area: [x0, z0, x0 + BAIA_L, z0 + BAIA_P] }
}

const bancada = (n: number, col: number, lin: number): Local => {
  const x = (BLOCO / 4) * (col === 0 ? 1 : 3)
  const z = Z_BAIXO + 3.5 + lin * 4.5
  return { id: `bc${n}`, tipo: 'bancada', nome: `Bancada ${n}`, rotulo: `Bancada ${n}`, modelo: 'bancada', x, z, senha: `bancada${n}`, area: [x - 1.6, z - 1.3, x + 1.6, z + 1.6] }
}

const maquina = (id: string, nome: string, modelo: string, col: number, lin: number): Local => {
  const x = X_DIREITA + (BLOCO / 4) * (col === 0 ? 1 : 3)
  const z = Z_BAIXO + 4 + lin * 7
  return { id, tipo: 'maquina', nome, rotulo: nome, modelo, x, z, senha: id, area: [x - 2.6, z - 1.6, x + 2.6, z + 2.6] }
}

// Posições e rótulos tirados da planta
export const LOCAIS: Local[] = [
  baia(1, 'atego', 'Atego', 0, 0),
  baia(2, 'axor', 'Axor', 1, 0),
  baia(3, 'arocs', 'Arocs', 2, 0),
  baia(6, 'atego', 'Atego', 3, 0),
  baia(7, 'axor', 'Axor', 4, 0),
  baia(8, 'actros', 'Actros', 5, 0),
  baia(9, 'accelo', 'Accelo', 0, 1),
  baia(10, 'actros', 'Actros', 1, 1),
  baia(11, 'atego', 'Atego', 2, 1),
  baia(14, 'accelo', 'Accelo', 3, 1),
  baia(15, 'actros', 'Actros', 4, 1),
  baia(16, 'arocs', 'Arocs', 5, 1),
  bancada(1, 0, 0), bancada(2, 1, 0), bancada(3, 0, 1), bancada(4, 1, 1), bancada(5, 0, 2), bancada(6, 1, 2),
  maquina('torno-cnc', 'Torno CNC', 'torno-cnc', 0, 0),
  maquina('torno-manual', 'Torno manual', 'torno-manual', 1, 0),
  maquina('fresa-1', 'Fresa CNC 1', 'fresa-fechada', 0, 1),
  maquina('fresa-2', 'Fresa CNC 2', 'fresa-fechada', 1, 1),
]
export const localPorId = (id: string) => LOCAIS.find(l => l.id === id)
