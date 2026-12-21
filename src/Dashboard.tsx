import { useMemo, useState } from 'react'
import { LOCAIS, type TipoLocal } from './dados/oficina'
import { SERVICOS, servicoPorId } from './dados/servicos'
import { COR_STATUS, NOME_STATUS, FUNCIONARIOS, useDados, osDoLocal, statusOS, progresso, dataHora, duracao, type Status } from './dados/armazem'
import { ItemHistorico } from './oficina/Painel'

const TIPOS: Record<TipoLocal, string> = { baia: 'Baias', bancada: 'Bancadas', maquina: 'Máquinas' }
const ORDEM: Status[] = ['atrasado', 'atencao', 'no-prazo', 'concluido', 'livre']

export default function Dashboard({ onAbrir, onFoto }: { onAbrir: (id: string) => void; onFoto: (s: string) => void }) {
  const dados = useDados()
  const agora = Date.now()
  const [tipo, setTipo] = useState<TipoLocal | ''>('')
  const [status, setStatus] = useState<Status | ''>('')
  const [pessoa, setPessoa] = useState('')
  const [busca, setBusca] = useState('')
  const [periodo, setPeriodo] = useState(24) // horas da linha do tempo

  const linhas = useMemo(() => LOCAIS.map(l => {
    const o = osDoLocal(dados, l.id)
    const st = statusOS(o, dados.registros, agora)
    const regs = o ? dados.registros.filter(r => r.os === o.codigo) : []
    const ult = regs[regs.length - 1]
    return { l, o, st, p: o ? progresso(o) : 0, ult }
  }), [dados])

  const filtradas = linhas
    .filter(x => !tipo || x.l.tipo === tipo)
    .filter(x => !status || x.st.status === status)
    .filter(x => !pessoa || x.o?.responsavel === pessoa || x.o?.equipe.includes(pessoa) || dados.registros.some(r => r.os === x.o?.codigo && r.quem === pessoa))
    .filter(x => !busca || `${x.l.nome} ${x.o?.codigo ?? ''} ${x.o?.titulo ?? ''} ${x.o?.alvo ?? ''} ${x.o?.cliente ?? ''}`.toLowerCase().includes(busca.toLowerCase()))
    .sort((a, b) => ORDEM.indexOf(a.st.status) - ORDEM.indexOf(b.st.status) || a.l.nome.localeCompare(b.l.nome))

  const ativos = linhas.filter(x => x.o && !x.o.concluida)
  const conta = (s: Status) => linhas.filter(x => x.st.status === s).length
  const baias = linhas.filter(x => x.l.tipo === 'baia')
  const ocupadas = baias.filter(x => x.o).length
  const media = ativos.length ? ativos.reduce((s, x) => s + x.p, 0) / ativos.length : 0
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
  const relHoje = dados.registros.filter(r => r.tipo === 'relatorio' && +new Date(r.em) >= +hoje).length

  // tempo médio por serviço (histórico) x tempo previsto
  const tempos = SERVICOS.map(s => {
    const h = dados.historico.filter(x => x.servico === s.id)
    return { s, media: h.length ? h.reduce((a, x) => a + x.horas, 0) / h.length : 0, n: h.length }
  }).filter(x => x.n > 0)
  const maxT = Math.max(...tempos.map(t => Math.max(t.media, t.s.horas)))

  // produtividade das máquinas
  const maquinas = linhas.filter(x => x.l.tipo === 'maquina').map(x => {
    const hist = dados.historico.filter(h => h.local === x.l.id)
    return { ...x, concluidos: hist.length, horas: hist.reduce((a, h) => a + h.horas, 0), emUso: x.o && !x.o.concluida ? (agora - +new Date(x.o.inicio)) / 3600e3 : 0 }
  })

  // por montador
  const pessoas = FUNCIONARIOS.map(f => {
    const regs = dados.registros.filter(r => r.quem === f)
    const ult = regs[regs.length - 1]
    const os = ativos.filter(x => x.o!.responsavel === f || x.o!.equipe.includes(f))
    const etapasHoje = regs.filter(r => r.tipo === 'etapa' && +new Date(r.em) >= +hoje).length
    return { f, ult, os, etapasHoje, rel: regs.filter(r => r.tipo === 'relatorio').length }
  }).filter(p => p.ult || p.os.length)

  const tl = dados.registros
    .filter(r => +new Date(r.em) >= agora - periodo * 3600e3)
    .filter(r => !pessoa || r.quem === pessoa)
    .filter(r => !tipo || LOCAIS.find(l => l.id === r.local)?.tipo === tipo)
    .slice().reverse().slice(0, 60)

  return (
    <div className="dash">
      <div className="d-filtros">
        <input className="busca" placeholder="Buscar OS, veículo, cliente…" value={busca} onChange={e => setBusca(e.target.value)} />
        <select value={tipo} onChange={e => setTipo(e.target.value as TipoLocal | '')}><option value="">Todos os locais</option>{Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select value={status} onChange={e => setStatus(e.target.value as Status | '')}><option value="">Todos os status</option>{ORDEM.map(s => <option key={s} value={s}>{NOME_STATUS[s]}</option>)}</select>
        <select value={pessoa} onChange={e => setPessoa(e.target.value)}><option value="">Todos os montadores</option>{FUNCIONARIOS.map(f => <option key={f}>{f}</option>)}</select>
      </div>

      <div className="kpis">
        <div className="kpi"><span>Em andamento</span><b>{ativos.length}</b></div>
        <div className="kpi" style={{ borderColor: COR_STATUS.atrasado }}><span>Atrasados</span><b style={{ color: COR_STATUS.atrasado }}>{conta('atrasado')}</b></div>
        <div className="kpi" style={{ borderColor: COR_STATUS.atencao }}><span>Atenção / parados</span><b style={{ color: COR_STATUS.atencao }}>{conta('atencao')}</b></div>
        <div className="kpi"><span>Ocupação das baias</span><b>{ocupadas}/{baias.length}</b><small>{Math.round((ocupadas / baias.length) * 100)}%</small></div>
        <div className="kpi"><span>Progresso médio</span><b>{Math.round(media * 100)}%</b></div>
        <div className="kpi"><span>Relatórios hoje</span><b>{relHoje}</b></div>
      </div>

      <section className="d-bloco largo">
        <h3>Progresso por local <small>clique para ver no 3D</small></h3>
        <div className="tabela">
          <div className="t-cab"><span>Local</span><span>Serviço</span><span>Responsável</span><span>Progresso</span><span>Prazo</span><span>Último registro</span></div>
          {filtradas.map(({ l, o, st, p, ult }) => (
            <button key={l.id} className="t-lin" onClick={() => onAbrir(l.id)}>
              <span><i className="pt" style={{ background: COR_STATUS[st.status] }} /><b>{l.nome}</b><small>{NOME_STATUS[st.status]}</small></span>
              <span>{o ? <>{o.titulo}<small>{o.codigo} · {o.alvo}</small></> : <small>—</small>}</span>
              <span>{o?.responsavel ?? '—'}</span>
              <span>{o && <span className="barra"><i style={{ width: `${p * 100}%`, background: COR_STATUS[st.status] }} /><em>{Math.round(p * 100)}%</em></span>}</span>
              <span>{o ? <>{dataHora(o.prazo)}<small>{st.motivo}</small></> : '—'}</span>
              <span>{ult ? <>{ult.quem}<small>há {duracao(agora - +new Date(ult.em))} · {ult.texto.slice(0, 48)}</small></> : '—'}</span>
            </button>
          ))}
          {filtradas.length === 0 && <p className="sub">Nada com esses filtros.</p>}
        </div>
      </section>

      <section className="d-bloco">
        <h3>Ocupação das baias</h3>
        <div className="mapa-baias">
          {baias.map(x => (
            <button key={x.l.id} style={{ background: COR_STATUS[x.st.status] }} onClick={() => onAbrir(x.l.id)} title={`${x.l.nome}: ${NOME_STATUS[x.st.status]}`}>
              {x.l.rotulo.slice(0, 2)}<small>{x.o ? `${Math.round(x.p * 100)}%` : 'livre'}</small>
            </button>
          ))}
        </div>
        <div className="legenda-st">{ORDEM.map(s => <span key={s}><i style={{ background: COR_STATUS[s] }} />{NOME_STATUS[s]} ({conta(s)})</span>)}</div>
      </section>

      <section className="d-bloco">
        <h3>Tempo médio por serviço <small>horas · realizado x previsto</small></h3>
        <ul className="barras">
          {tempos.map(t => (
            <li key={t.s.id}>
              <span className="rot">{t.s.nome}</span>
              <span className="trilho">
                <i style={{ width: `${(t.media / maxT) * 100}%`, background: t.media > t.s.horas * 1.1 ? COR_STATUS.atencao : COR_STATUS['no-prazo'] }} />
                <b className="meta" style={{ left: `${(t.s.horas / maxT) * 100}%` }} title={`previsto ${t.s.horas} h`} />
              </span>
              <span className="val">{t.media.toFixed(1)} h <small>/ {t.s.horas}</small></span>
            </li>
          ))}
        </ul>
      </section>

      <section className="d-bloco">
        <h3>Produtividade das máquinas</h3>
        <div className="maqs">
          {maquinas.map(m => (
            <button key={m.l.id} className="maq" onClick={() => onAbrir(m.l.id)}>
              <b><i className="pt" style={{ background: COR_STATUS[m.st.status] }} />{m.l.nome}</b>
              <span>{m.o ? `${m.o.titulo} · ${m.o.responsavel}` : 'Livre'}</span>
              {m.o?.pecas && <span className="barra"><i style={{ width: `${(m.o.pecas.feitas / m.o.pecas.total) * 100}%`, background: COR_STATUS[m.st.status] }} /><em>{m.o.pecas.feitas}/{m.o.pecas.total} peças</em></span>}
              <small>{m.emUso ? `em uso há ${duracao(m.emUso * 3600e3)} · ` : ''}{m.concluidos} serviços no histórico ({m.horas.toFixed(0)} h)</small>
            </button>
          ))}
        </div>
      </section>

      <section className="d-bloco">
        <h3>Montadores</h3>
        <ul className="pessoas">
          {pessoas.map(p => (
            <li key={p.f} className={pessoa === p.f ? 'on' : ''} onClick={() => setPessoa(pessoa === p.f ? '' : p.f)}>
              <b>{p.f}</b>
              <span>{p.os.map(x => x.l.nome).join(', ') || 'sem serviço ativo'}</span>
              <small>{p.etapasHoje} etapas hoje · {p.rel} relatórios{p.ult ? ` · último registro há ${duracao(agora - +new Date(p.ult.em))}` : ''}</small>
            </li>
          ))}
        </ul>
      </section>

      <section className="d-bloco largo">
        <h3>Linha do tempo
          <select value={periodo} onChange={e => setPeriodo(+e.target.value)}><option value={8}>últimas 8 h</option><option value={24}>últimas 24 h</option><option value={72}>últimos 3 dias</option><option value={720}>30 dias</option></select>
        </h3>
        <ul className="historico">
          {tl.map(r => (
            <div key={r.id} className="tl-item" onClick={() => onAbrir(r.local)}>
              <ItemHistorico r={r} local onFoto={onFoto} />
              <small className="tl-os">{r.os} · {servicoPorId(dados.os.find(o => o.codigo === r.os)?.servico ?? '')?.nome}</small>
            </div>
          ))}
          {tl.length === 0 && <li className="sub">Nenhum registro no período.</li>}
        </ul>
      </section>
    </div>
  )
}
