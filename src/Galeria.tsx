import { Suspense, useEffect, useState } from "react"
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import { CATALOGO, type ItemCatalogo } from './componentes/catalogo'

// direção da câmera para cada vista (frente do componente = +Z, esquerda = +X)
const VISTAS: { id: string; nome: string; dir: [number, number, number] }[] = [
  { id: 'frente', nome: 'Frente', dir: [0, 0.08, 1] },
  { id: 'tras', nome: 'Trás', dir: [0, 0.08, -1] },
  { id: 'esq', nome: 'Lat. esquerda', dir: [1, 0.08, 0] },
  { id: 'dir', nome: 'Lat. direita', dir: [-1, 0.08, 0] },
  { id: 'topo', nome: 'Topo', dir: [0, 1, 0.0001] },
  { id: '34f', nome: '3/4 frente', dir: [0.85, 0.45, 1] },
  { id: '34t', nome: '3/4 trás', dir: [-0.85, 0.45, -1] },
]

function Luzes() {
  return (
    <>
      <hemisphereLight args={['#ffffff', '#9aa0a8', 1.6]} />
      <directionalLight position={[6, 10, 8]} intensity={1.8} />
      <directionalLight position={[-8, 5, -6]} intensity={0.8} />
    </>
  )
}

// posiciona a câmera para o componente inteiro caber na tela
function Enquadrar({ item, dir, n }: { item: ItemCatalogo; dir: [number, number, number]; n: number }) {
  const { camera, size, controls } = useThree() as any
  useEffect(() => {
    const m = item.medidas ?? { comprimento: 3, largura: 2, altura: 2 }
    const raio = 0.5 * Math.hypot(m.comprimento, m.largura, m.altura)
    const fov = (camera.fov * Math.PI) / 180
    const asp = size.width / size.height
    const d = (raio * 1.1) / Math.sin(Math.min(fov, 2 * Math.atan(Math.tan(fov / 2) * asp)) / 2)
    const alvo = new THREE.Vector3(0, m.altura / 2, 0)
    camera.position.copy(alvo.clone().add(new THREE.Vector3(...dir).normalize().multiplyScalar(d)))
    camera.lookAt(alvo)
    if (controls) { controls.target.copy(alvo); controls.update() }
  }, [item, dir, n, size.width, size.height])
  return null
}

function Visor({ item, cor, sel, girar, dir, n, onClick, geo }: { geo?: boolean; item: ItemCatalogo; cor?: string; sel: boolean; girar: boolean; dir: [number, number, number]; n: number; onClick?: () => void }) {
  const C = geo && item.Geo ? item.Geo : item.Comp
  return (
    <Canvas dpr={[1, 2]} camera={{ fov: 35, position: [8, 5, 8] }} gl={{ preserveDrawingBuffer: true }}>
      <color attach="background" args={['#eef1f4']} />
      <Luzes />
      <Suspense fallback={null}><C cor={cor} selecionado={sel} onClick={onClick} /></Suspense>
      <ContactShadows position={[0, 0.005, 0]} scale={14} blur={2.2} opacity={0.45} far={4} />
      <Enquadrar item={item} dir={dir} n={n} />
      <OrbitControls makeDefault autoRotate={girar} autoRotateSpeed={1.6} enablePan={false} maxPolarAngle={Math.PI / 2.02} />
    </Canvas>
  )
}

export default function Galeria() {
  const [id, setId] = useState(() => new URLSearchParams(location.hash.split('?')[1]).get('c') ?? 'atego')
  const item = CATALOGO.find(c => c.id === id) ?? CATALOGO[0]
  const [cor, setCor] = useState<string | undefined>(undefined)
  const [sel, setSel] = useState(false)
  const [girar, setGirar] = useState(true)
  const [vista, setVista] = useState(VISTAS[5])
  const [n, setN] = useState(0)
  const [modo, setModo] = useState<'giro' | 'vistas'>(() => (location.hash.includes('vistas') ? 'vistas' : 'giro'))
  const [geo, setGeo] = useState(false)
  useEffect(() => { setCor(undefined) }, [item])

  return (
    <div className="galeria">
      <aside className="gal-lista">
        <h1>Galeria de componentes</h1>
        {(['Caminhões', 'Equipamentos de baia', 'Bancada', 'Máquinas'] as const).map(g => (
          <section key={g}>
            <h3>{g}</h3>
            {CATALOGO.filter(c => c.grupo === g).map(c => (
              <button key={c.id} className={`gal-item${c.id === item.id ? ' on' : ''}`} onClick={() => setId(c.id)}>
                {c.nome}
              </button>
            ))}
          </section>
        ))}
      </aside>

      <main className="gal-palco">
        <div className="gal-barra">
          <div className="seg">
            <button className={modo === 'giro' ? 'on' : ''} onClick={() => setModo('giro')}>3D girando</button>
            <button className={modo === 'vistas' ? 'on' : ''} onClick={() => setModo('vistas')}>Comparar vistas</button>
          </div>
          {item.cores && (
            <div className="cores">
              <button title="Cor original" className={`bolinha original${cor === undefined ? ' on' : ''}`} onClick={() => setCor(undefined)} />
              {item.cores.map(c => (
                <button key={c.cor} title={c.nome} className={`bolinha${cor === c.cor ? ' on' : ''}`} style={{ background: c.cor }} onClick={() => setCor(c.cor)} />
              ))}
            </div>
          )}
          {item.Geo && <label className="chk"><input type="checkbox" checked={geo} onChange={e => setGeo(e.target.checked)} /> modelo geométrico</label>}
          <label className="chk"><input type="checkbox" checked={sel} onChange={e => setSel(e.target.checked)} /> selecionado</label>
        </div>

        {modo === 'giro' ? (
          <>
            <div className="gal-visor">
              <Visor geo={geo} item={item} cor={cor} sel={sel} girar={girar} dir={vista.dir} n={n} onClick={() => setSel(s => !s)} />
            </div>
            <div className="gal-barra baixo">
              <button className={`btn${girar ? ' on' : ''}`} onClick={() => setGirar(g => !g)}>{girar ? '⏸ Parar' : '▶ Girar'}</button>
              {VISTAS.map(v => (
                <button key={v.id} className="btn" onClick={() => { setGirar(false); setVista(v); setN(k => k + 1) }}>{v.nome}</button>
              ))}
            </div>
            {(
              <p className="gal-info">
                {item.nome} · {item.medidas.comprimento.toFixed(2)} × {item.medidas.largura.toFixed(2)} × {item.medidas.altura.toFixed(2)} m (comp. × larg. × alt.) · toque no modelo para selecionar
              </p>
            )}
          </>
        ) : (
          <div className="gal-grade">
            {VISTAS.map(v => (
              <figure key={v.id} className={v.id === 'topo' ? 'largo' : ''}>
                <Visor geo={geo} item={item} cor={cor} sel={sel} girar={false} dir={v.dir} n={0} />
                <figcaption>{v.nome}</figcaption>
              </figure>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
