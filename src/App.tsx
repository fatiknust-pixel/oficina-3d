import { useEffect, useState } from 'react'
import Galeria from './Galeria'
import Dashboard from './Dashboard'
import Cena from './oficina/Cena'
import Painel from './oficina/Painel'
import Icone from './Icone'
import { LOCAIS } from './dados/oficina'
import { COR_STATUS, NOME_STATUS, useSessoes, entrar, sair, restaurarExemplo, exportar, importar, type Status } from './dados/armazem'

type Rota = 'oficina' | 'dashboard' | 'galeria'
const lerRota = (): { rota: Rota; sel: string | null } => {
  const [r, q] = location.hash.replace(/^#\/?/, '').split('?')
  const rota = (['oficina', 'dashboard', 'galeria'] as Rota[]).includes(r as Rota) ? (r as Rota) : 'oficina'
  return { rota, sel: new URLSearchParams(q).get('l') }
}

function LoginAdmin({ onFechar }: { onFechar: () => void }) {
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState(false)
  return (
    <div className="modal" onClick={onFechar}>
      <form className="form" onClick={e => e.stopPropagation()} onSubmit={e => { e.preventDefault(); if (entrar('*', senha, 'Admin')) onFechar(); else setErro(true) }}>
        <h4>Entrar como admin</h4>
        <p className="sub">O admin pode abrir ordens de serviço, registrar em qualquer local e liberar locais concluídos.</p>
        <input type="password" autoFocus value={senha} onChange={e => { setSenha(e.target.value); setErro(false) }} placeholder="Senha" />
        {erro && <p className="aviso-erro">Senha incorreta.</p>}
        <p className="dica-demo">Demonstração: a senha é <b>admin</b>.</p>
        <div className="acoes"><button className="btn pri">Entrar</button><button type="button" className="btn" onClick={onFechar}>Cancelar</button></div>
      </form>
    </div>
  )
}

export default function App() {
  const [{ rota, sel }, setR] = useState(lerRota)
  const [geral, setGeral] = useState(0)
  const [foto, setFoto] = useState<string | null>(null)
  const [loginAdmin, setLoginAdmin] = useState(false)
  const ss = useSessoes()
  const admin = ss.find(s => s.local === '*')
  useEffect(() => { const f = () => setR(lerRota()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  const ir = (r: Rota, l?: string | null) => { location.hash = `#/${r}${l ? `?l=${l}` : ''}` }
  const selecionar = (id: string | null) => ir('oficina', id)

  // setas do teclado: próximo / anterior local
  useEffect(() => {
    if (rota !== 'oficina') return
    const f = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select')) return
      const i = LOCAIS.findIndex(l => l.id === sel)
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') selecionar(LOCAIS[(i + 1) % LOCAIS.length].id)
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') selecionar(LOCAIS[(i - 1 + LOCAIS.length) % LOCAIS.length].id)
      else if (e.key === 'Escape') selecionar(null)
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [rota, sel])

  const baixar = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([exportar()], { type: 'application/json' }))
    a.download = `oficina-dados-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }
  const carregar = () => {
    const i = document.createElement('input')
    i.type = 'file'; i.accept = 'application/json'
    i.onchange = async () => { try { importar(await i.files![0].text()) } catch (e) { alert(`Não foi possível importar: ${e}`) } }
    i.click()
  }

  return (
    <div className="app">
      <header className="barra-topo">
        <b className="marca">Oficina<span>3D</span></b>
        <nav className="abas">
          <button className={rota === 'oficina' ? 'on' : ''} onClick={() => ir('oficina')}>Oficina</button>
          <button className={rota === 'dashboard' ? 'on' : ''} onClick={() => ir('dashboard')}>Painel<span className="so-pc"> geral</span></button>
          <button className={rota === 'galeria' ? 'on' : ''} onClick={() => ir('galeria')}>Modelos</button>
        </nav>
        <span className="demo" title="Dados de exemplo e senhas de demonstração, guardados só neste navegador">Demonstração</span>
        {admin ? <button className="btn topo-btn on" aria-label="Sair do admin" onClick={() => sair('*')}><Icone n="pessoa" t={16} /> <span className="so-pc">Admin, sair</span></button>
          : <button className="btn topo-btn" aria-label="Entrar como admin" onClick={() => setLoginAdmin(true)}><Icone n="pessoa" t={16} /> <span className="so-pc">Entrar como admin</span></button>}
        <details className="menu">
          <summary className="btn topo-btn" aria-label="Dados"><Icone n="menu" t={16} /><span className="so-pc"> Dados</span></summary>
          <div className="menu-itens">
            <button className="btn" onClick={baixar}><Icone n="baixar" t={16} /> Exportar dados</button>
            <button className="btn" onClick={carregar}><Icone n="subir" t={16} /> Importar dados</button>
            <button className="btn" onClick={() => confirm('Apagar os registros feitos e voltar aos dados de exemplo?') && restaurarExemplo()}><Icone n="desfazer" t={16} /> Restaurar exemplo</button>
          </div>
        </details>
      </header>

      <main className="conteudo">
        {rota === 'oficina' && (
          <div className="oficina">
            <Cena sel={sel} onSel={selecionar} geral={geral} />
            <div className="flutua-topo">
              <button className="btn" onClick={() => { selecionar(null); setGeral(g => g + 1) }}><Icone n="casa" t={16} /> Visão geral</button>
              <select className="btn" value={sel ?? ''} onChange={e => selecionar(e.target.value || null)}>
                <option value="">Ir para um local</option>
                {LOCAIS.map(l => <option key={l.id} value={l.id}>{l.tipo === 'baia' ? `Baia ${l.rotulo}` : l.nome}</option>)}
              </select>
            </div>
            <div className="legenda">{(['no-prazo', 'atencao', 'atrasado', 'concluido', 'livre'] as Status[]).map(s => <span key={s}><i style={{ background: COR_STATUS[s] }} />{NOME_STATUS[s]}</span>)}</div>
            {sel && LOCAIS.some(l => l.id === sel) && <Painel key={sel} id={sel} onFechar={() => selecionar(null)} onFoto={setFoto} />}
          </div>
        )}
        {rota === 'dashboard' && <Dashboard onAbrir={id => ir('oficina', id)} onFoto={setFoto} />}
        {rota === 'galeria' && <Galeria />}
      </main>

      <footer className="rodape">Criado por Fábio Sarri</footer>
      {foto && <div className="lightbox" onClick={() => setFoto(null)}><img src={foto} alt="" /></div>}
      {loginAdmin && <LoginAdmin onFechar={() => setLoginAdmin(false)} />}
    </div>
  )
}
