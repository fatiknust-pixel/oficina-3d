import { type ReactNode } from 'react'
import { Edges } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'

// Cores fixas usadas por vários componentes
export const PRETO = '#1d2126'
export const GRAFITE = '#3a3f46'
export const VIDRO = '#55697d'
export const CROMO = '#c4c9cf'
export const PNEU = '#1a1a1a'

export type PropsComp = {
  cor?: string
  escala?: number
  selecionado?: boolean
  onClick?: (e: ThreeEvent<MouseEvent>) => void
}

type V3 = [number, number, number]

// Caixa simples: posição = centro, tamanho em metros
export function Caixa({ p, t, cor, rot, metal = 0.1, rug = 0.6 }: { p: V3; t: V3; cor: string; rot?: V3; metal?: number; rug?: number }) {
  return (
    <mesh position={p} rotation={rot} castShadow>
      <boxGeometry args={t} />
      <meshStandardMaterial color={cor} metalness={metal} roughness={rug} />
    </mesh>
  )
}

// Cilindro deitado no eixo X (rodas, eixos) ou em pé (eixo Y)
export function Cilindro({ p, r, c, cor, eixo = 'x', lados = 16, metal = 0.1, rug = 0.6 }: { p: V3; r: number; c: number; cor: string; eixo?: 'x' | 'y' | 'z'; lados?: number; metal?: number; rug?: number }) {
  const rot: V3 = eixo === 'x' ? [0, 0, Math.PI / 2] : eixo === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0]
  return (
    <mesh position={p} rotation={rot} castShadow>
      <cylinderGeometry args={[r, r, c, lados]} />
      <meshStandardMaterial color={cor} metalness={metal} roughness={rug} />
    </mesh>
  )
}

// Roda de caminhão: pneu + aro + cubo. lado = +1 (esquerda, +X) ou -1 (direita); a face do aro fica para fora.
export function Roda({ x, y, z, r, larg, lado, dupla = false }: { x: number; y: number; z: number; r: number; larg: number; lado: 1 | -1; dupla?: boolean }) {
  const pneus = dupla ? [x, x - lado * (larg + 0.03)] : [x]
  return (
    <group>
      {pneus.map((px, k) => (
        <group key={k} position={[px, y, z]}>
          <Cilindro p={[0, 0, 0]} r={r} c={larg} cor={PNEU} lados={20} rug={0.9} />
          {/* faixa do flanco, um pouco menor, para dar volume ao pneu */}
          <Cilindro p={[lado * 0.005, 0, 0]} r={r * 0.82} c={larg + 0.01} cor="#2a2a2a" lados={20} rug={0.9} />
        </group>
      ))}
      {/* aro e cubo só na roda de fora */}
      <group position={[x + lado * (larg / 2 + 0.006), y, z]}>
        <Cilindro p={[0, 0, 0]} r={r * 0.6} c={0.02} cor={CROMO} lados={20} metal={0.6} rug={0.35} />
        <Cilindro p={[lado * 0.02, 0, 0]} r={r * 0.27} c={0.05} cor="#8c939b" lados={12} metal={0.6} rug={0.4} />
        <Cilindro p={[lado * 0.05, 0, 0]} r={r * 0.1} c={0.05} cor={GRAFITE} lados={10} />
        {Array.from({ length: 8 }, (_, k) => {
          const a = (k / 8) * Math.PI * 2
          return <Cilindro key={k} p={[lado * 0.025, Math.sin(a) * r * 0.2, Math.cos(a) * r * 0.2]} r={0.018} c={0.04} cor={GRAFITE} lados={6} />
        })}
      </group>
    </group>
  )
}

// Envolve o componente: escala, área clicável e contorno de seleção (caixa branca + placa no chão)
export function Corpo({ escala = 1, selecionado, onClick, tam, children }: PropsComp & { tam: V3; children: ReactNode }) {
  const [w, h, l] = tam
  return (
    <group
      scale={escala}
      onClick={onClick ? e => { e.stopPropagation(); onClick(e) } : undefined}
      onPointerOver={onClick ? e => { e.stopPropagation(); document.body.style.cursor = 'pointer' } : undefined}
      onPointerOut={onClick ? () => { document.body.style.cursor = 'auto' } : undefined}
    >
      {children}
      {selecionado && (
        <>
          <mesh position={[0, h / 2, 0]} raycast={() => null}>
            <boxGeometry args={[w + 0.3, h + 0.2, l + 0.3]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            <Edges color="#ffffff" lineWidth={2} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} raycast={() => null}>
            <planeGeometry args={[w + 0.6, l + 0.6]} />
            <meshBasicMaterial color="#5a93e0" transparent opacity={0.35} />
          </mesh>
        </>
      )}
    </group>
  )
}
