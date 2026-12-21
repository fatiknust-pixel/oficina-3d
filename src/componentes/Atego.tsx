import { RoundedBox } from '@react-three/drei'
import { Face } from './vistas'
import { Caixa, Cilindro, Corpo, Roda, PRETO, GRAFITE, VIDRO, type PropsComp } from './comum'

// Atego — chassi com cabine, 4x2. Medidas tiradas da vista lateral (px → m, s = 0,0105)
// e da vista de frente (largura). Origem no centro do chão, frente em +Z, lado esquerdo em +X.
export const ATEGO = { comprimento: 6.25, largura: 2.4, altura: 3.3 }

const CAB_L = 2.36 // largura da cabine
const R = 0.54 // raio do pneu
const Z_DIANT = 1.63 // eixo dianteiro
const Z_TRAS = -1.89 // eixo traseiro
const BITOLA = 1.0 // meia distância entre os centros dos pneus de fora

const COR_ORIGINAL = '#e2e5e8'

export default function Atego({ cor = COR_ORIGINAL, ...p }: PropsComp) {
  const ladoX = CAB_L / 2
  const tinta = cor === COR_ORIGINAL ? undefined : cor // repinta a lataria só se a cor mudar
  return (
    <Corpo {...p} tam={[ATEGO.largura, ATEGO.altura, ATEGO.comprimento]}>
      {/* ---------- cabine ---------- */}
      <RoundedBox args={[CAB_L, 2.02, 1.98]} radius={0.08} smoothness={2} position={[0, 2.23, 2.03]} castShadow>
        <meshStandardMaterial color={cor} metalness={0.12} roughness={0.5} />
      </RoundedBox>
      {/* faces da cabine com os recortes das vistas enviadas (public/vistas/atego.png) */}
      <Face folha="atego" lado="frente" r={[250, 118, 470, 315]} p={[0, 2.23, 3.026]} t={[CAB_L, 2.02]} cor={tinta} />
      <Face folha="atego" lado="frente" r={[250, 315, 470, 362]} p={[0, 0.88, 3.112]} t={[CAB_L, 0.5]} cor={tinta} />
      <Face folha="atego" lado="esq" r={[70, 525, 262, 721]} p={[ladoX + 0.004, 2.23, 2.03]} t={[1.98, 2.02]} cor={tinta} />
      <Face folha="atego" lado="dir" r={[1178, 525, 1370, 721]} p={[-ladoX - 0.004, 2.23, 2.03]} t={[1.98, 2.02]} cor={tinta} />
      <Face folha="atego" lado="tras" r={[970, 116, 1190, 306]} p={[0, 2.23, 1.036]} t={[CAB_L, 2.02]} cor={tinta} />
      <Face folha="atego" lado="topo" r={[420, 941, 600, 1143]} p={[0, 3.243, 2.03]} t={[1.98, CAB_L]} cor={tinta} fundo={false} />
      {[-1, 1].map(s => (
        <group key={s}>
          {/* retrovisor: haste + espelho */}
          <Caixa p={[s * (ladoX + 0.13), 2.8, 2.85]} t={[0.26, 0.04, 0.04]} cor={PRETO} />
          <Caixa p={[s * (ladoX + 0.13), 2.2, 2.85]} t={[0.26, 0.04, 0.04]} cor={PRETO} />
          <Caixa p={[s * (ladoX + 0.27), 2.5, 2.85]} t={[0.08, 0.62, 0.22]} cor={PRETO} />
          {/* degrau e para-lama dianteiro */}
          <Caixa p={[s * (ladoX - 0.08), 0.95, 1.12]} t={[0.2, 0.5, 0.18]} cor={PRETO} />
          <mesh position={[s * (BITOLA + 0.02), 0.55, Z_DIANT]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[R + 0.09, R + 0.09, 0.38, 16, 1, true, 0, Math.PI]} />
            <meshStandardMaterial color={PRETO} side={2} />
          </mesh>
        </group>
      ))}
      {/* para-choque e faróis de neblina */}
      <Caixa p={[0, 0.88, 2.93]} t={[CAB_L, 0.5, 0.36]} cor={PRETO} />
      <Caixa p={[0, 0.62, 2.92]} t={[1.7, 0.06, 0.3]} cor={GRAFITE} />
      {/* teto: luzes e antena */}
      {[-1, 1].map(s => <Caixa key={s} p={[s * 0.95, 3.26, 2.7]} t={[0.12, 0.05, 0.08]} cor={GRAFITE} />)}
      <Cilindro p={[0.85, 3.45, 1.35]} r={0.01} c={0.45} eixo="y" cor={PRETO} lados={5} />
      {/* motor sob a cabine */}
      <Caixa p={[0, 0.95, 1.8]} t={[0.9, 0.55, 1.6]} cor={GRAFITE} />

      {/* ---------- chassi ---------- */}
      {[-1, 1].map(s => <Caixa key={s} p={[s * 0.43, 1.2, -0.25]} t={[0.09, 0.24, 5.7]} cor={PRETO} rug={0.5} />)}
      {[0.6, -0.3, -1.1, -2.6, -3.05].map(z => <Caixa key={z} p={[0, 1.2, z]} t={[0.86, 0.12, 0.08]} cor={PRETO} />)}
      {/* furação do chassi (marcas claras nas longarinas) */}
      {[-1, 1].map(s => Array.from({ length: 9 }, (_, k) => <Caixa key={`${s}${k}`} p={[s * 0.48, 1.24, 0.7 - k * 0.45]} t={[0.01, 0.06, 0.06]} cor="#9aa0a6" />))}
      {/* barra traseira com lanternas */}
      <Caixa p={[0, 1.05, -3.08]} t={[2.2, 0.12, 0.08]} cor={PRETO} />
      {[-1, 1].map(s => (
        <group key={s}>
          <Caixa p={[s * 0.95, 1.12, -3.13]} t={[0.3, 0.16, 0.04]} cor="#c0262d" rug={0.3} />
          <Caixa p={[s * 0.75, 1.12, -3.13]} t={[0.1, 0.16, 0.04]} cor="#e8902a" rug={0.3} />
        </group>
      ))}
      {/* tanque de combustível (esquerda) e caixa de bateria (direita) */}
      <Caixa p={[0.62, 0.86, 0.5]} t={[0.36, 0.48, 0.75]} cor={PRETO} />
      <Caixa p={[-0.62, 0.86, 0.35]} t={[0.36, 0.48, 0.55]} cor="#c9ced3" />
      <Caixa p={[-0.62, 0.86, -0.35]} t={[0.36, 0.44, 0.6]} cor={PRETO} />
      {/* cardã, eixos e diferencial */}
      <Cilindro p={[0, 0.66, -0.15]} r={0.05} c={3.2} eixo="z" cor={GRAFITE} metal={0.4} />
      <Cilindro p={[0, R, Z_TRAS]} r={0.08} c={1.75} cor={PRETO} />
      <mesh position={[0, R, Z_TRAS]}><sphereGeometry args={[0.22, 12, 8]} /><meshStandardMaterial color={PRETO} /></mesh>
      <Caixa p={[0, R + 0.05, Z_DIANT]} t={[1.75, 0.1, 0.12]} cor={PRETO} />
      {/* feixes de mola */}
      {[-1, 1].map(s => [Z_DIANT, Z_TRAS].map(z => <Caixa key={`${s}${z}`} p={[s * 0.43, R + 0.22, z]} t={[0.08, 0.1, 1.1]} cor={GRAFITE} />))}

      {/* ---------- rodas ---------- */}
      {([1, -1] as const).map(s => (
        <group key={s}>
          <Roda x={s * BITOLA} y={R} z={Z_DIANT} r={R} larg={0.32} lado={s} />
          <Roda x={s * (BITOLA + 0.04)} y={R} z={Z_TRAS} r={R} larg={0.28} lado={s} dupla />
        </group>
      ))}
    </Corpo>
  )
}
