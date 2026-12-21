import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { Corpo, type PropsComp } from './comum'

const cacheTex = new Map<string, THREE.Texture>()
function repintar(tex: THREE.Texture, de: THREE.Color, para: THREE.Color) {
  const chave = `${tex.uuid}|${de.getHex()}|${para.getHex()}`
  const pronta = cacheTex.get(chave)
  if (pronta) return pronta
  const img = tex.image as CanvasImageSource & { width: number; height: number }
  const cv = document.createElement('canvas')
  cv.width = img.width; cv.height = img.height
  const ctx = cv.getContext('2d')!
  ctx.drawImage(img, 0, 0)
  const dados = ctx.getImageData(0, 0, cv.width, cv.height)
  const d = dados.data
  // cores em sRGB (como estão na imagem)
  const o = new THREE.Color().copy(de).convertLinearToSRGB(), n = new THREE.Color().copy(para).convertLinearToSRGB()
  const ho = { h: 0, s: 0, l: 0 }, hn = { h: 0, s: 0, l: 0 }, hp = { h: 0, s: 0, l: 0 }
  o.getHSL(ho); n.getHSL(hn)
  const px = new THREE.Color()
  const saturada = ho.s > 0.3 // lataria colorida: compara o matiz; lataria cinza/branca: compara cinza claro
  for (let i = 0; i < d.length; i += 4) {
    px.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255)
    px.getHSL(hp)
    let pinta: boolean
    if (saturada) {
      const dh = Math.min(Math.abs(hp.h - ho.h), 1 - Math.abs(hp.h - ho.h))
      pinta = dh < 0.06 && hp.s > 0.3 && hp.l > 0.08
    } else pinta = hp.s < 0.12 && hp.l > ho.l * 0.6 && hp.l < Math.min(0.97, ho.l * 1.35)
    if (!pinta) continue
    // mantém o sombreado: claridade relativa à da lataria original
    px.setHSL(hn.h, hn.s, Math.min(0.95, hn.l * (hp.l / (ho.l || 1))))
    d[i] = px.r * 255; d[i + 1] = px.g * 255; d[i + 2] = px.b * 255
  }
  ctx.putImageData(dados, 0, 0)
  const t = tex.clone()
  t.image = cv
  t.needsUpdate = true
  cacheTex.set(chave, t)
  return t
}

export const urlModelo = (arquivo: string) => `${import.meta.env.BASE_URL}modelos/${arquivo}.glb`

// Carrega public/modelos/<arquivo>.glb, põe a origem no centro do chão (frente em +Z)
// e, se vier cor, troca só o material da lataria (corMaterial = nome do material no .glb).
export default function Modelo({ arquivo, corMaterial, cor, ...p }: PropsComp & { arquivo: string; corMaterial?: string }) {
  const { scene } = useGLTF(urlModelo(arquivo))
  const { obj, tam } = useMemo(() => {
    const obj = scene.clone(true)
    // cor original da lataria (para achar os pixels da textura pintados com ela)
    let orig: THREE.Color | null = null
    scene.traverse(o => {
      const m = o as THREE.Mesh
      if (m.isMesh) for (const mt of [m.material].flat()) if (mt.name === corMaterial) orig = (mt as THREE.MeshStandardMaterial).color
    })
    obj.traverse(o => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.castShadow = true
      if (cor && corMaterial) {
        const lista = Array.isArray(m.material) ? m.material : [m.material]
        const novas = lista.map(mt => {
          const sm = mt as THREE.MeshStandardMaterial
          if (mt.name === corMaterial) {
            const c = sm.clone()
            c.color.set(cor)
            return c
          }
          // parte da lataria vem pintada na textura (ex.: "Acabamento"): repinta só esses pixels
          if (sm.map && orig) {
            const c = sm.clone()
            c.map = repintar(sm.map, orig, new THREE.Color(cor))
            return c
          }
          return mt
        })
        m.material = Array.isArray(m.material) ? novas : novas[0]
      }
    })
    const caixa = new THREE.Box3().setFromObject(obj)
    const centro = caixa.getCenter(new THREE.Vector3())
    obj.position.set(-centro.x, -caixa.min.y, -centro.z)
    const t = caixa.getSize(new THREE.Vector3())
    return { obj, tam: [t.x, t.y, t.z] as [number, number, number] }
  }, [scene, cor, corMaterial])
  return (
    <Corpo {...p} tam={tam}>
      <primitive object={obj} />
    </Corpo>
  )
}
