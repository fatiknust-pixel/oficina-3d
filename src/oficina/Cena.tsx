import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Html, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { LOCAIS, LARGURA, PROFUNDIDADE, BLOCO, X_DIREITA, Z_PRINCIPAL, Z_MEIO, Z_BAIXO, type Local } from '../dados/oficina'
import { COR_STATUS, osDoLocal, progresso, statusOS, useDados, type Status } from '../dados/armazem'
import { CATALOGO } from '../componentes/catalogo'
import { urlModelo } from '../componentes/Modelo'

const AMARELO = '#f2c200'
const CX = LARGURA / 2, CZ = PROFUNDIDADE / 2

// pré-carrega os modelos usados na planta
for (const m of new Set(['carrinho', ...LOCAIS.map(l => l.modelo)])) useGLTF.preload(urlModelo(m))

// texto pintado no chão (desenhado num canvas)
// redesenha quando a fonte Barlow Condensed terminar de carregar
let fonteOk: Promise<unknown> | null = null
function useFonte() {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    fonteOk ??= document.fonts.load("700 40px 'Barlow Condensed'")
    fonteOk.then(() => setOk(true), () => setOk(true))
  }, [])
  return ok
}

function TextoChao({ texto, x, z, larg, alt, rot = 0, cor = '#ffffff', fundo }: { texto: string; x: number; z: number; larg: number; alt: number; rot?: number; cor?: string; fundo?: string }) {
  const fonte = useFonte()
  const tex = useMemo(() => {
    const cv = document.createElement('canvas')
    const esc = 64
    cv.width = Math.round(larg * esc); cv.height = Math.round(alt * esc)
    const c = cv.getContext('2d')!
    if (fundo) { c.fillStyle = fundo; c.fillRect(0, 0, cv.width, cv.height) }
    c.fillStyle = cor
    c.textAlign = 'center'; c.textBaseline = 'middle'
    let fs = cv.height * 0.72
    c.font = `700 ${fs}px 'Barlow Condensed', system-ui, sans-serif`
    while (c.measureText(texto).width > cv.width * 0.94 && fs > 6) { fs -= 2; c.font = `700 ${fs}px 'Barlow Condensed', system-ui, sans-serif` }
    c.fillText(texto, cv.width / 2, cv.height / 2 + fs * 0.04)
    const t = new THREE.CanvasTexture(cv)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
  }, [texto, larg, alt, cor, fundo, fonte])
  return (
    <mesh position={[x, 0.02, z]} rotation={[-Math.PI / 2, 0, rot]} raycast={() => null}>
      <planeGeometry args={[larg, alt]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  )
}

function Faixa({ x0, z0, x1, z1, cor = AMARELO, l = 0.12 }: { x0: number; z0: number; x1: number; z1: number; cor?: string; l?: number }) {
  const w = Math.max(l, Math.abs(x1 - x0)), d = Math.max(l, Math.abs(z1 - z0))
  return (
    <mesh position={[(x0 + x1) / 2, 0.015, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
      <planeGeometry args={[w, d]} />
      <meshBasicMaterial color={cor} />
    </mesh>
  )
}

// Carretel de mangueira em coluna (geométrico)
function Carretel({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.4, 0]}><boxGeometry args={[0.14, 2.8, 0.14]} /><meshStandardMaterial color="#5b6470" /></mesh>
      <mesh position={[0, 0.03, 0]}><boxGeometry args={[0.5, 0.06, 0.5]} /><meshStandardMaterial color="#3a3f46" /></mesh>
      <mesh position={[0, 2.35, 0.2]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.34, 0.34, 0.26, 18]} /><meshStandardMaterial color="#f2c200" /></mesh>
      <mesh position={[0, 2.35, 0.2]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.22, 0.22, 0.28, 14]} /><meshStandardMaterial color="#1d2126" /></mesh>
      <mesh position={[0, 1.6, 0.32]}><boxGeometry args={[0.04, 1.4, 0.04]} /><meshStandardMaterial color="#1d2126" /></mesh>
    </group>
  )
}

// as etiquetas ficam dentro da área do canvas: o clique nelas não pode chegar ao 3D (senão vira "clique no vazio")
function pararClique(el: HTMLElement | null, f: () => void) {
  if (!el) return
  el.onclick = e => { e.stopPropagation(); f() }
  el.onpointerdown = e => e.stopPropagation()
  el.onpointerup = e => e.stopPropagation()
}

const comp = (id: string) => CATALOGO.find(c => c.id === id)!.Comp

function PecaLocal({ l, status, sel, ocupado, onSel }: { l: Local; status: Status; sel: boolean; ocupado: boolean; onSel: (id: string) => void }) {
  const C = comp(l.modelo)
  const [x0, z0, x1, z1] = l.area!
  const cor = COR_STATUS[status]
  const clicar = (e: { stopPropagation: () => void }) => { e.stopPropagation(); onSel(l.id) }
  return (
    <group>
      {/* área do local tingida com a cor do status (clicável) */}
      <mesh position={[(x0 + x1) / 2, 0.01, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} onClick={clicar}>
        <planeGeometry args={[x1 - x0 - 0.2, z1 - z0 - 0.2]} />
        <meshBasicMaterial color={cor} transparent opacity={sel ? 0.45 : 0.22} depthWrite={false} />
      </mesh>
      {(l.tipo !== 'baia' || ocupado) && (
        <Suspense fallback={null}>
          <group position={[l.x, 0, l.z]}>
            <C selecionado={sel} cor={l.cor} onClick={() => onSel(l.id)} />
          </group>
        </Suspense>
      )}
      {l.tipo === 'baia' && (
        <>
          <Carretel x={x0 + 0.45} z={z0 + 0.6} />
          <Suspense fallback={null}>
            <group position={[x1 - 0.55, 0, z1 - 1.6]} rotation={[0, -Math.PI / 2, 0]}>
              <C2 />
            </group>
          </Suspense>
        </>
      )}
    </group>
  )
}
const C2 = () => { const C = comp('carrinho'); return <C /> }

type Vista = { alvo: THREE.Vector3; pos: THREE.Vector3; n: number }
function Camera({ vista }: { vista: React.MutableRefObject<Vista> }) {
  const ctrl = useRef<any>(null)
  useFrame(({ camera }) => {
    const v = vista.current
    if (!ctrl.current || v.n <= 0) return
    v.n--
    ctrl.current.target.lerp(v.alvo, 0.12)
    camera.position.lerp(v.pos, 0.12)
    ctrl.current.update()
  })
  return <OrbitControls ref={ctrl} makeDefault maxPolarAngle={Math.PI / 2.1} minDistance={3} maxDistance={110} enableDamping dampingFactor={0.12} />
}

export default function Cena({ sel, onSel, geral }: { sel: string | null; onSel: (id: string | null) => void; geral: number }) {
  const dados = useDados()
  const [agora, setAgora] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), 60e3); return () => clearInterval(t) }, [])
  const info = useMemo(() => {
    const m = new Map<string, { status: Status; p: number; ocupado: boolean }>()
    for (const l of LOCAIS) {
      const o = osDoLocal(dados, l.id)
      m.set(l.id, { status: statusOS(o, dados.registros, agora).status, p: o ? progresso(o) : 0, ocupado: !!o })
    }
    return m
  }, [dados, agora])

  // câmera: visão geral ou foco no local selecionado
  const vista = useRef<Vista>({ alvo: new THREE.Vector3(), pos: new THREE.Vector3(0, 60, 40), n: 0 })
  const asp = typeof window !== 'undefined' ? window.innerWidth / window.innerHeight : 1.5
  useEffect(() => {
    const v = vista.current
    const l = sel ? LOCAIS.find(x => x.id === sel) : null
    if (l) {
      const k = l.tipo === 'baia' ? 1 : 0.55
      const af = Math.max(1, 1.1 / asp)
      v.alvo.set(l.x - CX, asp < 1 ? -3 * k : 1.2, l.z - CZ + (asp < 1 ? 5 * k : 0))
      v.pos.set(l.x - CX + 5 * k, 10 * k * af, l.z - CZ + 14 * k * af)
    } else {
      const d = Math.max(PROFUNDIDADE * 1.05, (LARGURA * 1.25) / Math.min(asp, 1.6))
      v.alvo.set(0, 0, 2)
      v.pos.set(0, d * 0.95, d * (asp < 1 ? 0.25 : 0.55))
    }
    v.n = 80
  }, [sel, geral, asp])

  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 55, 40], fov: 45, near: 0.5, far: 400 }} onPointerMissed={() => onSel(null)}>
      <color attach="background" args={['#d5d6d2']} />
      <fog attach="fog" args={['#d5d6d2', 90, 190]} />
      <hemisphereLight args={['#ffffff', '#6b7280', 1.25]} />
      <directionalLight position={[20, 40, 25]} intensity={1.5} />
      <directionalLight position={[-25, 20, -15]} intensity={0.5} />
      <group position={[-CX, 0, -CZ]}>
        {/* piso de concreto e paredes baixas */}
        <mesh position={[CX, -0.01, CZ]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <planeGeometry args={[LARGURA + 2, PROFUNDIDADE + 2]} />
          <meshStandardMaterial color="#8e9194" roughness={0.95} />
        </mesh>
        {[[CX, -1, LARGURA + 2, 0.3], [CX, PROFUNDIDADE + 1, LARGURA + 2, 0.3]].map(([x, z, w, d], k) => (
          <mesh key={`p${k}`} position={[x, 0.6, z]}><boxGeometry args={[w, 1.2, d]} /><meshStandardMaterial color="#1f3550" /></mesh>
        ))}
        {[-1, LARGURA + 1].map((x, k) => (
          <mesh key={`l${k}`} position={[x, 0.6, CZ]}><boxGeometry args={[0.3, 1.2, PROFUNDIDADE + 2]} /><meshStandardMaterial color="#1f3550" /></mesh>
        ))}
        {/* pilares nas laterais */}
        {Array.from({ length: 8 }, (_, k) => (k * (PROFUNDIDADE + 2)) / 7 - 1).flatMap(z => [-1, LARGURA + 1].map(x => (
          <mesh key={`c${x}${z}`} position={[x, 2.5, z]}><boxGeometry args={[0.5, 5, 0.5]} /><meshStandardMaterial color="#9aa3ad" /></mesh>
        )))}

        {/* corredores */}
        <mesh position={[CX, 0.005, Z_PRINCIPAL + 2]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <planeGeometry args={[LARGURA + 2, Z_MEIO - Z_PRINCIPAL]} />
          <meshStandardMaterial color="#9da0a3" roughness={0.95} />
        </mesh>
        <mesh position={[BLOCO + (X_DIREITA - BLOCO) / 2, 0.005, CZ]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <planeGeometry args={[X_DIREITA - BLOCO, PROFUNDIDADE + 2]} />
          <meshStandardMaterial color="#9da0a3" roughness={0.95} />
        </mesh>
        <TextoChao texto="CORREDOR PRINCIPAL" x={CX} z={Z_PRINCIPAL + 2} larg={16} alt={1.8} />
        <TextoChao texto="←" x={3} z={Z_PRINCIPAL + 2} larg={3} alt={2} />
        <TextoChao texto="→" x={LARGURA - 3} z={Z_PRINCIPAL + 2} larg={3} alt={2} />
        <TextoChao texto="CORREDOR SECUNDÁRIO" x={BLOCO + 1.5} z={Z_BAIXO + 6} larg={14} alt={1.6} rot={Math.PI / 2} />
        <TextoChao texto="↑" x={BLOCO + 1.5} z={5} larg={2} alt={2.4} />
        <TextoChao texto="↓" x={BLOCO + 1.5} z={Z_MEIO + 4} larg={2} alt={2.4} />
        {/* bordas amarelas dos corredores */}
        {[[0, Z_PRINCIPAL, BLOCO, Z_PRINCIPAL], [X_DIREITA, Z_PRINCIPAL, LARGURA, Z_PRINCIPAL], [0, Z_MEIO, BLOCO, Z_MEIO], [X_DIREITA, Z_MEIO, LARGURA, Z_MEIO],
          [BLOCO, 0, BLOCO, Z_PRINCIPAL], [X_DIREITA, 0, X_DIREITA, Z_PRINCIPAL], [BLOCO, Z_MEIO, BLOCO, PROFUNDIDADE], [X_DIREITA, Z_MEIO, X_DIREITA, PROFUNDIDADE],
          [0, Z_BAIXO, BLOCO, Z_BAIXO], [X_DIREITA, Z_BAIXO, LARGURA, Z_BAIXO]].map(([a, b, c, d], k) => <Faixa key={`f${k}`} x0={a} z0={b} x1={c} z1={d} l={0.18} />)}
        {/* divisórias das baias */}
        {LOCAIS.filter(l => l.tipo === 'baia').map(l => <Faixa key={`d${l.id}`} x0={l.area![0] + 0.1} z0={l.area![1] + 0.3} x1={l.area![0] + 0.1} z1={l.area![3] - 0.3} />)}
        <TextoChao texto="BANCADAS DE AJUSTAGEM" x={BLOCO / 2} z={Z_BAIXO + 1} larg={11} alt={1.1} fundo="#17324fdd" />
        <TextoChao texto="USINAGEM" x={X_DIREITA + BLOCO / 2} z={Z_BAIXO + 1} larg={7} alt={1.1} fundo="#17324fdd" />
        {/* número da baia pintado no chão, na frente */}
        {LOCAIS.filter(l => l.tipo === 'baia').map(l => (
          <TextoChao key={`n${l.id}`} texto={l.rotulo} x={l.x} z={l.area![1] < Z_PRINCIPAL ? l.area![3] - 0.6 : l.area![3] - 0.6} larg={3.6} alt={0.8} fundo="#17324fee" />
        ))}

        {LOCAIS.map(l => {
          const i = info.get(l.id)!
          return <PecaLocal key={l.id} l={l} status={i.status} sel={sel === l.id} ocupado={i.ocupado} onSel={onSel} />
        })}

        {/* etiquetas flutuantes: nome, cor do status e % */}
        {LOCAIS.map(l => {
          const i = info.get(l.id)!
          const alt = l.tipo === 'baia' ? 4.6 : 3
          return (
            <Html key={`h${l.id}`} position={[l.x, alt, l.tipo === 'baia' ? l.z + 2.5 : l.z]} center zIndexRange={[5, 0]}>
              <button className={`etq${sel === l.id ? ' on' : ''}`} style={{ ['--st' as string]: COR_STATUS[i.status] }} ref={el => pararClique(el, () => onSel(l.id))}>
                {l.tipo === 'baia' ? l.rotulo.slice(0, 2) : l.tipo === 'bancada' ? l.rotulo.replace('Bancada ', 'B') : (
                  <><span className="longo">{l.rotulo}</span><span className="curto">{l.rotulo.replace('Torno manual', 'Torno').replace('Torno CNC', 'CNC').replace('Fresa CNC ', 'Fresa ')}</span></>
                )}
                {i.ocupado && i.status !== 'livre' && <small>{Math.round(i.p * 100)}%</small>}
              </button>
            </Html>
          )
        })}
      </group>
      <Camera vista={vista} />
    </Canvas>
  )
}
