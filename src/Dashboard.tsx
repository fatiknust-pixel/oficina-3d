import { useMemo, useState, type ReactNode } from 'react'
import { LOCAIS, type Local, type TipoLocal } from './dados/oficina'
import { SERVICOS } from './dados/servicos'
import { COR_STATUS, NOME_STATUS, FUNCIONARIOS, useDados, osDoLocal, statusOS, progresso, dataHora, duracao, type Status, type OS, type Registro, type Dados } from './dados/armazem'
import { ItemHistorico } from './oficina/Painel'
import Icone from './Icone'

const ORDEM: Status[] = ['atrasado', 'atencao', 'no-prazo', 'concluido', 'livre']
type Linha = { l: Local; o?: OS; st: { status: Status; motivo: string }; p: number; regs: Registro[] }

// Seção que abre e fecha: título à esquerda, resumo curto à direita
function Secao({ titulo, resumo, aberta, children }: { titulo: string; resumo?: ReactNode; aberta?: boolean; children: ReactNode }) {
  return (
    <details className="secao" open={aberta}>
      <summary>
        <Icone n="seta" t={16} />
        <span className="s-tit">{titulo}</span>
        {resumo && <span className="s-res">{resumo}</span>}
      </summary>
      <div className="s-corpo">{children}</div>
    </details>
  )
}

// Linha de um serviço: compacta; ao tocar, mostra etapas e os últimos registros
function LinhaServico({ x, agora, onAbrir, onFoto }: { x: Linha; agora: number; onAbrir: (id: string) => void; onFoto: (s: string) => void }) {
  const { l, o, st, p, regs } = x
  const ult = regs[regs.length - 1]
  return (
    <details className="lin" style={{ ['--st' as string]: COR_STATUS[st.status] }}>
      <summary>
        <span className="lin-local">{l.nome}</span>
        <span className="lin-serv">{o ? o.titulo : 'Livre'}<small>{o ? o.alvo : ''}</small></span>
        <span className="lin-resp">{o?.responsavel ?? ''}</span>
        <span className="lin-prog">{o && <><span className="trilho"><i style={{ width: `${p * 100}%` }} /></span><b>{Math.round(p * 100)}%</b></>}</span>
        <span className="lin-st">{NOME_STATUS[st.status]}<small>{o ? st.motivo : ''}</small></span>
      </summary>
      {o && (
        <div className="lin-det">
          <div className="det-col">
            <p className="det-meta">
              <span>Processo <b>{o.codigo}</b></span>
              <span>Cliente <b>{o.cliente}</b></span>
              <span>Prazo <b>{dataHora(o.prazo)}</b></span>
              {o.equipe.length > 0 && <span>Equipe <b>{o.equipe.join(', ')}</b></span>}
              {o.pecas && <span>Peças <b>{o.pecas.feitas} de {o.pecas.total}</b></span>}
            </p>
            <ol className="det-etapas">
              {o.etapas.map((e, i) => (
                <li key={i} className={`e-${e.estado}`}>
                  <Icone n={e.estado === 'feita' ? 'check' : e.estado === 'nao-feita' ? 'x' : 'seta'} t={14} />
                  <span>{e.texto}{e.nota && <small>{e.nota}</small>}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="det-col">
            <ul className="historico">{regs.slice(-3).reverse().map(r => <ItemHistorico key={r.id} r={r} onFoto={onFoto} />)}</ul>
            {ult && <p className="sub">Último registro há {duracao(agora - +new Date(ult.em))}</p>}
            <button className="btn" onClick={() => onAbrir(l.id)}>Ver na oficina</button>
          </div>
        </div>
      )}
      {!o && <div className="lin-det"><button className="btn" onClick={() => onAbrir(l.id)}>Ver na oficina</button></div>}
    </details>
  )
}

function Lista({ linhas, agora, onAbrir, onFoto, vazio }: { linhas: Linha[]; agora: number; onAbrir: (id: string) => void; onFoto: (s: string) => void; vazio: string }) {
  if (!linhas.length) return <p className="vazio">{vazio}</p>
  return (
    <div className="lista-serv">
      <div className="lin-cab"><span>Local</span><span>Serviço</span><span>Responsável</span><span>Progresso</span><span>Situação</span></div>
      {linhas.map(x => <LinhaServico key={x.l.id} x={x} agora={agora} onAbrir={onAbrir} onFoto={onFoto} />)}
    </div>
  )
}

function montar(d: Dados, agora: number): Linha[] {
  return LOCAIS.map(l => {
    const o = osDoLocal(d, l.id)
    return { l, o, st: statusOS(o, d.registros, agora), p: o ? progresso(o) : 0, regs: o ? d.registros.filter(r => r.os === o.codigo) : [] }
  })
}

export default function Dashboard({ onAbrir, onFoto }: { onAbrir: (id: string) => void; onFoto: (s: string) => void }) {
  const dados = useDados()
  const agora = Date.now()
  const [status, setStatus] = useState<Status | ''>('')
  const [tipo, setTipo] = useState<TipoLocal | ''>('')
  const [pessoa, setPessoa] = useState('')
  const [busca, setBusca] = useState('')
  const [maisReg, setMaisReg] = useState(8)
  const todas = useMemo(() => montar(dados, agora), [dados])

  const filtro = (x: Linha) =>
    (!status || x.st.status === status) && (!tipo || x.l.tipo === tipo) &&
    (!pessoa || x.o?.responsavel === pessoa || !!x.o?.equipe.includes(pessoa) || x.regs.some(r => r.quem === pessoa)) &&
    (!busca || `${x.l.nome} ${x.o?.codigo ?? ''} ${x.o?.titulo ?? ''} ${x.o?.alvo ?? ''} ${x.o?.cliente ?? ''}`.toLowerCase().includes(busca.toLowerCase()))
  const ordenar = (a: Linha, b: Linha) => ORDEM.indexOf(a.st.status) - ORDEM.indexOf(b.st.status) || (a.o ? +new Date(a.o.prazo) : 0) - (b.o ? +new Date(b.o.prazo) : 0)
  const vis = todas.filter(filtro).sort(ordenar)
  const atencao = vis.filter(x => x.st.status === 'atrasado' || x.st.status === 'atencao')
  const conta = (s: Status) => todas.filter(x => x.st.status === s).length
  const ativos = todas.filter(x => x.o && !x.o.concluida)
  const filtrando = !!(status || tipo || pessoa || busca)

  const baias = todas.filter(x => x.l.tipo === 'baia')
  const ocupadas = baias.filter(x => x.o).length
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0)

  const tempos = SERVICOS.map(s => {
    const h = dados.historico.filter(x => x.servico === s.id)
    return { s, media: h.length ? h.reduce((a, x) => a + x.horas, 0) / h.length : 0, n: h.length }
  }).filter(x => x.n > 0)
  const maxT = Math.max(1, ...tempos.map(t => Math.max(t.media, t.s.horas)))
  const acima = tempos.filter(t => t.media > t.s.horas * 1.1).length

  const maquinas = todas.filter(x => x.l.tipo === 'maquina')
  const pessoas = FUNCIONARIOS.map(f => {
    const regs = dados.registros.filter(r => r.quem === f)
    return { f, ult: regs[regs.length - 1], os: ativos.filter(x => x.o!.responsavel === f || x.o!.equipe.includes(f)), hoje: regs.filter(r => +new Date(r.em) >= +hoje).length }
  }).filter(p => p.ult || p.os.length)

  const regs = dados.registros.filter(r => (!pessoa || r.quem === pessoa) && (!tipo || LOCAIS.find(l => l.id === r.local)?.tipo === tipo)).slice().reverse()

  return (
    <div className="dash">
      <div className="d-topo">
        <h1>Situação da oficina</h1>
        <p className="d-frase">
          {ativos.length} serviços em andamento, {ocupadas} de {baias.length} baias ocupadas.
          {conta('atrasado') + conta('atencao') > 0 ? ` ${conta('atrasado') + conta('atencao')} pedem atenção.` : ' Nada pedindo atenção agora.'}
        </p>
        <div className="contadores" role="group" aria-label="Filtrar por situação">
          {ORDEM.map(s => (
            <button key={s} className={status === s ? 'on' : ''} onClick={() => setStatus(status === s ? '' : s)} style={{ ['--st' as string]: COR_STATUS[s] }}>
              <b>{conta(s)}</b><span>{NOME_STATUS[s]}</span>
            </button>
          ))}
        </div>
        <details className="filtros" open={filtrando}>
          <summary><Icone n="filtro" t={16} /> Filtrar{filtrando ? ' (ativo)' : ''}</summary>
          <div className="f-campos">
            <input placeholder="Buscar processo, veículo ou cliente" value={busca} onChange={e => setBusca(e.target.value)} />
            <select value={tipo} onChange={e => setTipo(e.target.value as TipoLocal | '')}><option value="">Baias, bancadas e máquinas</option><option value="baia">Só baias</option><option value="bancada">Só bancadas</option><option value="maquina">Só máquinas</option></select>
            <select value={pessoa} onChange={e => setPessoa(e.target.value)}><option value="">Todos os montadores</option>{FUNCIONARIOS.map(f => <option key={f}>{f}</option>)}</select>
            {filtrando && <button className="btn" onClick={() => { setStatus(''); setTipo(''); setPessoa(''); setBusca('') }}>Limpar filtros</button>}
          </div>
        </details>
      </div>

      {!filtrando && (
        <Secao titulo="Precisa de atenção" resumo={atencao.length ? `${atencao.length} serviços` : 'nenhum'} aberta>
          <Lista linhas={atencao} agora={agora} onAbrir={onAbrir} onFoto={onFoto} vazio="Nenhum serviço atrasado ou parado." />
        </Secao>
      )}

      <Secao titulo={filtrando ? 'Resultado do filtro' : 'Todos os locais'} resumo={`${vis.length} locais`} aberta={filtrando}>
        <Lista linhas={vis} agora={agora} onAbrir={onAbrir} onFoto={onFoto} vazio="Nenhum local com esses filtros." />
      </Secao>

      <Secao titulo="Baias" resumo={`${ocupadas} de ${baias.length} ocupadas`}>
        {/* mesma disposição da planta: fileira de cima e fileira de baixo, corredor secundário no meio */}
        <div className="planta-mini">
          {[0, 1].map(f => (
            <div key={f} className="pm-fileira">
              {baias.filter((_, k) => (f === 0 ? k < 6 : k >= 6)).map((x, k) => (
                <button key={x.l.id} className={k === 3 ? 'pm-baia pm-depois' : 'pm-baia'} style={{ ['--st' as string]: COR_STATUS[x.st.status] }} onClick={() => onAbrir(x.l.id)} title={`${x.l.nome}: ${NOME_STATUS[x.st.status]}`}>
                  <b>{x.l.rotulo.slice(0, 2)}</b>
                  <span>{x.l.rotulo.slice(3)}</span>
                  <small>{x.o ? `${Math.round(x.p * 100)}%` : 'livre'}</small>
                </button>
              ))}
            </div>
          ))}
        </div>
      </Secao>

      <Secao titulo="Equipe" resumo={`${pessoas.length} pessoas com registros`}>
        <ul className="equipe">
          {pessoas.map(p => (
            <li key={p.f}>
              <button className={pessoa === p.f ? 'on' : ''} onClick={() => setPessoa(pessoa === p.f ? '' : p.f)}>
                <b>{p.f}</b>
                <span>{p.os.map(x => x.l.nome).join(', ') || 'Sem serviço ativo'}</span>
                <small>{p.hoje} registros hoje{p.ult ? `, o último há ${duracao(agora - +new Date(p.ult.em))}` : ''}</small>
              </button>
            </li>
          ))}
        </ul>
      </Secao>

      <Secao titulo="Máquinas" resumo={`${maquinas.filter(m => m.o && !m.o.concluida).length} de ${maquinas.length} em uso`}>
        <ul className="maqs">
          {maquinas.map(m => {
            const hist = dados.historico.filter(h => h.local === m.l.id)
            return (
              <li key={m.l.id} style={{ ['--st' as string]: COR_STATUS[m.st.status] }}>
                <button onClick={() => onAbrir(m.l.id)}>
                  <b>{m.l.nome}</b>
                  <span>{m.o ? `${m.o.titulo}, com ${m.o.responsavel}` : 'Livre'}</span>
                  {m.o?.pecas && <span className="trilho"><i style={{ width: `${(m.o.pecas.feitas / m.o.pecas.total) * 100}%` }} /></span>}
                  <small>{m.o?.pecas ? `${m.o.pecas.feitas} de ${m.o.pecas.total} peças prontas. ` : ''}{hist.length} serviços anteriores, {hist.reduce((a, h) => a + h.horas, 0).toFixed(0)} h de uso</small>
                </button>
              </li>
            )
          })}
        </ul>
      </Secao>

      <Secao titulo="Tempo por serviço" resumo={acima ? `${acima} acima do previsto` : 'dentro do previsto'}>
        <p className="sub">Média dos serviços já concluídos. A marca escura é o tempo previsto.</p>
        <ul className="tempos">
          {tempos.map(t => (
            <li key={t.s.id}>
              <span className="t-nome">{t.s.nome}</span>
              <span className="t-barra">
                <i style={{ width: `${(t.media / maxT) * 100}%`, background: t.media > t.s.horas * 1.1 ? COR_STATUS.atencao : COR_STATUS['no-prazo'] }} />
                <b style={{ left: `${(t.s.horas / maxT) * 100}%` }} />
              </span>
              <span className="t-val">{t.media.toFixed(1)} h</span>
            </li>
          ))}
        </ul>
      </Secao>

      <Secao titulo="Registros recentes" resumo={regs[0] ? `último há ${duracao(agora - +new Date(regs[0].em))}` : undefined}>
        <ul className="historico">
          {regs.slice(0, maisReg).map(r => <ItemHistorico key={r.id} r={r} local onFoto={onFoto} onAbrir={onAbrir} />)}
        </ul>
        {regs.length > maisReg && <button className="btn" onClick={() => setMaisReg(n => n + 15)}>Mostrar mais</button>}
      </Secao>
    </div>
  )
}
