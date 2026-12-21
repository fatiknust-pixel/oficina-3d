import { useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import * as THREE from 'three'

// Texturas tiradas das folhas de vistas enviadas (public/vistas/<id>.png).
// Cada face do modelo recebe um recorte [x0, y0, x1, y1] em pixels da folha.
export type Recorte = [number, number, number, number]
type V3 = [number, number, number]

export const urlVista = (id: string) => `${import.meta.env.BASE_URL}vistas/${id}.png`

const cache = new Map<string, THREE.CanvasTexture>()

// Recorta, apaga o fundo branco (só o que toca a borda, para não furar a pintura branca)
// e, se vier uma cor, repinta a lataria clara com ela (cor por parâmetro).
function textura(img: HTMLImageElement, r: Recorte, cor?: string, fundo = true) {
  const chave = `${img.src}|${r.join(',')}|${cor ?? ''}|${fundo}`
  const pronta = cache.get(chave)
  if (pronta) return pronta
  const [x0, y0, x1, y1] = r
  const w = x1 - x0, h = y1 - y0
  const cv = document.createElement('canvas')
  cv.width = w; cv.height = h
  const ctx = cv.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, x0, y0, w, h, 0, 0, w, h)
  const dados = ctx.getImageData(0, 0, w, h)
  const d = dados.data
  if (fundo) {
    // inundação a partir das bordas: pixel quase branco e sem cor vira transparente
    const claro = (i: number) => d[i] > 238 && d[i + 1] > 238 && d[i + 2] > 238
    const visto = new Uint8Array(w * h)
    const pilha: number[] = []
    for (let x = 0; x < w; x++) pilha.push(x, x + (h - 1) * w)
    for (let y = 0; y < h; y++) pilha.push(y * w, y * w + w - 1)
    while (pilha.length) {
      const p = pilha.pop()!
      if (visto[p]) continue
      visto[p] = 1
      if (!claro(p * 4)) continue
      d[p * 4 + 3] = 0
      const x = p % w, y = (p - x) / w
      if (x > 0) pilha.push(p - 1)
      if (x < w - 1) pilha.push(p + 1)
      if (y > 0) pilha.push(p - w)
      if (y < h - 1) pilha.push(p + w)
    }
  }
  if (cor) {
    const c = new THREE.Color(cor)
    const [cr, cg, cb] = [c.r, c.g, c.b].map(v => Math.pow(v, 1 / 2.2) * 255)
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue
      const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2])
      // lataria = pixel claro e pouco saturado; vidro, borracha e plástico preto ficam como estão
      if (mx > 150 && mx - mn < 28) {
        const l = mx / 225
        d[i] = Math.min(255, cr * l); d[i + 1] = Math.min(255, cg * l); d[i + 2] = Math.min(255, cb * l)
      }
    }
  }
  ctx.putImageData(dados, 0, 0)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  cache.set(chave, t)
  return t
}

// Plano com o recorte da vista. Rotação: frente (+Z) = 0, esquerda (+X) = 'esq', direita = 'dir', trás = 'tras', teto = 'topo'.
const ROT: Record<string, V3> = { frente: [0, 0, 0], esq: [0, Math.PI / 2, 0], dir: [0, -Math.PI / 2, 0], tras: [0, Math.PI, 0] }

export function Face({ folha, r, p, t, lado, cor, fundo = true }: { folha: string; r: Recorte; p: V3; t: [number, number]; lado: 'frente' | 'esq' | 'dir' | 'tras' | 'topo'; cor?: string; fundo?: boolean }) {
  const img = useLoader(THREE.ImageLoader, urlVista(folha))
  const tex = useMemo(() => textura(img, r, cor, fundo), [img, r.join(','), cor, fundo])
  const mat = <meshStandardMaterial map={tex} transparent alphaTest={0.4} roughness={0.55} metalness={0.05} />
  // teto: na folha, a frente fica à esquerda e o lado esquerdo do veículo embaixo
  if (lado === 'topo')
    return (
      <group position={p} rotation={[0, Math.PI / 2, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={t} />
          {mat}
        </mesh>
      </group>
    )
  return (
    <mesh position={p} rotation={ROT[lado]}>
      <planeGeometry args={t} />
      {mat}
    </mesh>
  )
}
