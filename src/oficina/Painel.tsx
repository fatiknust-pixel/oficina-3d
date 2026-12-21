import { useState } from 'react'
import { localPorId, type Local } from '../dados/oficina'
import { SERVICOS } from '../dados/servicos'
import {
  COR_STATUS, NOME_STATUS, FUNCIONARIOS, useDados, useSessoes, osDoLocal, statusOS, progresso, dataHora, duracao, sessaoDe,
  entrar, sair, marcarEtapa, enviarRelatorio, registrarObs, pausar, retomar, concluir, registrarPecas, anexarDocumento, liberarLocal, abrirOS,
  type OS, type Registro,
} from '../dados/armazem'

// foto da câmera/galeria reduzida (máx. 900 px, JPEG) para caber no armazenamento do navegador
export async function lerFoto(f: File): Promise<string> {
  const bmp = await createImageBitmap(f)
  const k = Math.min(1, 900 / Math.max(bmp.width, bmp.height))
  const cv = document.createElement('canvas')
  cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k)
  cv.getContext('2d')!.drawImage(bmp, 0, 0, cv.width, cv.height)
  return cv.toDataURL('image/jpeg', 0.7)
}

const ICONE: Record<Registro['tipo'], string> = { inicio: '▶', etapa: '✓', relatorio: '📝', obs: '💬', foto: '📷', pausa: '⏸', retomada: '▶', conclusao: '🏁', documento: '📎', producao: '⚙' }

export function ItemHistorico({ r, local, onFoto }: { r: Registro; local?: boolean; onFoto: (s: string) => void }) {
  return (
    <li className={`hist t-${r.tipo}`}>
      <span className="ic">{ICONE[r.tipo]}</span>
      <div>
        <div className="h-top"><b>{r.quem}</b><time>{dataHora(r.em)}</time>{local && <em>{localPorId(r.local)?.nome}</em>}</div>
        <div>{r.texto}</div>
        {r.feito && <div className="rel ok"><b>Feito:</b> {r.feito}</div>}
        {r.naoFeito && <div className="rel nok"><b>Não feito / pendências:</b> {r.naoFeito}</div>}
        {r.foto && <img src={r.foto} className="mini" alt="foto do registro" onClick={e => { e.stopPropagation(); onFoto(r.foto!) }} />}
      </div>
    </li>
  )
}

function Login({ l, o, onFechar }: { l: Local; o?: OS; onFechar: () => void }) {
  const [senha, setSenha] = useState('')
  const [nome, setNome] = useState(o?.responsavel ?? FUNCIONARIOS[0])
  const [erro, setErro] = useState(false)
  return (
    <form className="caixa login" onSubmit={e => { e.preventDefault(); if (entrar(l, senha, nome)) onFechar(); else setErro(true) }}>
      <b>Entrar para registrar</b>
      {o && <div className="sub">Processo <b>{o.codigo}</b> · {l.nome}</div>}
      <label>Quem é você?
        <select value={nome} onChange={e => setNome(e.target.value)}>{FUNCIONARIOS.map(f => <option key={f}>{f}</option>)}</select>
      </label>
      <label>Senha do local
        <input type="password" value={senha} onChange={e => { setSenha(e.target.value); setErro(false) }} autoFocus placeholder={`ex.: ${l.senha}`} />
      </label>
      {erro && <div className="aviso-erro">Senha incorreta.</div>}
      <div className="dica-demo">Demonstração: a senha deste local é <code>{l.senha}</code> (o admin usa <code>admin</code>).</div>
      <div className="acoes"><button className="btn pri">Entrar</button><button type="button" className="btn" onClick={onFechar}>Cancelar</button></div>
    </form>
  )
}

function NovaOS({ l, quem, onFechar }: { l: Local; quem: string; onFechar: () => void }) {
  const opcoes = SERVICOS.filter(s => s.para.includes(l.tipo))
  const [sid, setSid] = useState(opcoes[0].id)
  const [alvo, setAlvo] = useState(l.tipo === 'baia' ? `${l.rotulo.slice(3)} · ` : '')
  const [cliente, setCliente] = useState('')
  const [resp, setResp] = useState(FUNCIONARIOS[0])
  const [prazo, setPrazo] = useState(opcoes[0].horas + 2)
  const [pecas, setPecas] = useState(4)
  return (
    <form className="caixa" onSubmit={e => { e.preventDefault(); abrirOS(l.id, sid, alvo || 'Não informado', cliente || 'Não informado', resp, prazo, quem, l.tipo === 'maquina' ? pecas : undefined); onFechar() }}>
      <b>Nova ordem de serviço</b>
      <label>Serviço<select value={sid} onChange={e => { setSid(e.target.value); setPrazo((SERVICOS.find(s => s.id === e.target.value)?.horas ?? 4) + 2) }}>{opcoes.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></label>
      <label>{l.tipo === 'baia' ? 'Veículo (modelo · placa)' : 'Peça / conjunto'}<input value={alvo} onChange={e => setAlvo(e.target.value)} /></label>
      <label>Cliente / destino<input value={cliente} onChange={e => setCliente(e.target.value)} /></label>
      <label>Responsável<select value={resp} onChange={e => setResp(e.target.value)}>{FUNCIONARIOS.map(f => <option key={f}>{f}</option>)}</select></label>
      <label>Prazo (horas a partir de agora)<input type="number" min={1} value={prazo} onChange={e => setPrazo(+e.target.value)} /></label>
      {l.tipo === 'maquina' && <label>Quantidade de peças<input type="number" min={1} value={pecas} onChange={e => setPecas(+e.target.value)} /></label>}
      <div className="acoes"><button className="btn pri">Abrir OS</button><button type="button" className="btn" onClick={onFechar}>Cancelar</button></div>
    </form>
  )
}

function Relatorio({ o, quem, onFechar }: { o: OS; quem: string; onFechar: () => void }) {
  const feitas = o.etapas.filter(e => e.estado === 'feita').map(e => e.texto).join('; ')
  const naoFeitas = o.etapas.filter(e => e.estado === 'nao-feita').map(e => `${e.texto}${e.nota ? ` (${e.nota})` : ''}`).join('; ')
  const [feito, setFeito] = useState(feitas)
  const [nao, setNao] = useState(naoFeitas)
  const [obs, setObs] = useState('')
  const [foto, setFoto] = useState<string>()
  return (
    <form className="caixa" onSubmit={e => { e.preventDefault(); enviarRelatorio(o.codigo, quem, feito, nao, obs, foto); onFechar() }}>
      <b>Relatório do turno · {quem}</b>
      <label>O que foi feito<textarea rows={3} value={feito} onChange={e => setFeito(e.target.value)} /></label>
      <label>O que não foi feito / pendências<textarea rows={2} value={nao} onChange={e => setNao(e.target.value)} placeholder="Ex.: falta peça, aguardando aprovação…" /></label>
      <label>Observações<textarea rows={2} value={obs} onChange={e => setObs(e.target.value)} /></label>
      <label className="arquivo">📷 {foto ? 'Foto anexada' : 'Anexar foto'}<input type="file" accept="image/*" capture="environment" onChange={async e => e.target.files?.[0] && setFoto(await lerFoto(e.target.files[0]))} /></label>
      {foto && <img src={foto} className="mini" alt="" />}
      <div className="acoes"><button className="btn pri">Enviar relatório</button><button type="button" className="btn" onClick={onFechar}>Cancelar</button></div>
    </form>
  )
}

export default function Painel({ id, onFechar, onFoto }: { id: string; onFechar: () => void; onFoto: (s: string) => void }) {
  const dados = useDados()
  const ss = useSessoes()
  const l = localPorId(id)!
  const o = osDoLocal(dados, id)
  const st = statusOS(o, dados.registros)
  const sessao = sessaoDe(ss, id)
  const admin = ss.some(s => s.local === '*')
  const [modo, setModo] = useState<null | 'login' | 'relatorio' | 'nova' | 'nao' | 'obs' | 'pausa' | 'doc'>(null)
  const [naoIdx, setNaoIdx] = useState(-1)
  const [txt, setTxt] = useState('')
  const [foto, setFoto] = useState<string>()
  const p = o ? progresso(o) : 0
  const regs = o ? dados.registros.filter(r => r.os === o.codigo).slice().reverse() : dados.registros.filter(r => r.local === id).slice(-8).reverse()
  const fotos = regs.filter(r => r.foto)
  const quem = sessao?.nome ?? ''
  const fechaForm = () => { setModo(null); setTxt(''); setFoto(undefined) }

  return (
    <aside className="painel">
      <button className="x" onClick={onFechar} aria-label="Fechar">×</button>
      <div className="p-cab">
        <span className="tipo">{l.tipo === 'baia' ? 'Baia' : l.tipo === 'bancada' ? 'Bancada de ajustagem' : 'Usinagem'}</span>
        <h2>{l.nome}{l.tipo === 'baia' && <small> · {l.rotulo.slice(3)}</small>}</h2>
        <span className="chip-st" style={{ background: COR_STATUS[st.status] }}>{NOME_STATUS[st.status]}</span>
        <span className="motivo">{st.motivo}</span>
      </div>

      {!o && (
        <>
          <p className="sub">Nenhum serviço neste local.</p>
          {modo === 'nova' && admin ? <NovaOS l={l} quem={ss.find(s => s.local === '*')!.nome} onFechar={fechaForm} /> : (
            <button className="btn" onClick={() => setModo(admin ? 'nova' : 'login')}>＋ Abrir ordem de serviço {admin ? '' : '(admin)'}</button>
          )}
          {modo === 'login' && <Login l={l} onFechar={fechaForm} />}
        </>
      )}

      {o && (
        <>
          <div className="grade-dados">
            <span>Processo</span><b className="cod">{o.codigo}</b>
            <span>Atividade</span><b>{o.titulo}</b>
            <span>{l.tipo === 'baia' ? 'Veículo' : 'Peça'}</span><b>{o.alvo}</b>
            <span>Cliente</span><b>{o.cliente}</b>
            <span>Responsável</span><b>{o.responsavel}{o.equipe.length > 0 && <small> + {o.equipe.join(', ')}</small>}</b>
            <span>Início</span><b>{dataHora(o.inicio)}</b>
            <span>Prazo</span><b>{dataHora(o.prazo)} <small>({+new Date(o.prazo) > Date.now() ? `faltam ${duracao(+new Date(o.prazo) - Date.now())}` : `vencido há ${duracao(Date.now() - +new Date(o.prazo))}`})</small></b>
          </div>
          <div className="prog"><div style={{ width: `${p * 100}%`, background: COR_STATUS[st.status] }} /><span>{Math.round(p * 100)}%</span></div>
          {o.pecas && <div className="sub">Peças: <b>{o.pecas.feitas}</b> de {o.pecas.total}</div>}

          {/* acesso do montador */}
          {sessao ? (
            <div className="sessao">🔓 Registrando como <b>{sessao.nome}</b>{sessao.local === '*' && ' (admin)'} <button className="lnk" onClick={() => sair(sessao.local)}>sair</button></div>
          ) : modo === 'login' ? <Login l={l} o={o} onFechar={fechaForm} /> : (
            <button className="btn pri largo" onClick={() => setModo('login')}>🔒 Entrar para registrar (montador)</button>
          )}

          <h3>Etapas</h3>
          <ol className="etapas">
            {o.etapas.map((e, i) => (
              <li key={i} className={`et-${e.estado}`}>
                <span className="marca">{e.estado === 'feita' ? '✓' : e.estado === 'nao-feita' ? '✗' : ''}</span>
                <div>
                  {e.texto}
                  {e.por && e.estado !== 'pendente' && <small>{e.estado === 'feita' ? 'feito' : 'não feito'} por {e.por} · {dataHora(e.em!)}</small>}
                  {e.nota && <small className="nota">{e.nota}</small>}
                  {modo === 'nao' && naoIdx === i && (
                    <form className="inline" onSubmit={ev => { ev.preventDefault(); marcarEtapa(o.codigo, i, 'nao-feita', quem, txt); fechaForm() }}>
                      <input autoFocus value={txt} onChange={ev => setTxt(ev.target.value)} placeholder="Por que não foi feito?" />
                      <button className="btn">OK</button>
                    </form>
                  )}
                </div>
                {sessao && !o.concluida && (
                  <span className="et-acoes">
                    {e.estado !== 'feita' && <button title="Feito" onClick={() => marcarEtapa(o.codigo, i, 'feita', quem)}>✓</button>}
                    {e.estado !== 'nao-feita' && <button title="Não feito" onClick={() => { setModo('nao'); setNaoIdx(i); setTxt('') }}>✗</button>}
                    {e.estado !== 'pendente' && <button title="Desfazer" onClick={() => marcarEtapa(o.codigo, i, 'pendente', quem)}>↺</button>}
                  </span>
                )}
              </li>
            ))}
          </ol>

          {sessao && !o.concluida && (
            <div className="acoes">
              <button className="btn pri" onClick={() => setModo('relatorio')}>📝 Relatório do turno</button>
              <button className="btn" onClick={() => setModo('obs')}>💬 Observação / foto</button>
              {o.pausada ? <button className="btn" onClick={() => retomar(o.codigo, quem)}>▶ Retomar</button> : <button className="btn" onClick={() => setModo('pausa')}>⏸ Parar</button>}
              {o.pecas && <label className="pecas">Peças prontas <input type="number" min={0} max={o.pecas.total} value={o.pecas.feitas} onChange={e => registrarPecas(o.codigo, quem, Math.max(0, Math.min(o.pecas!.total, +e.target.value)))} /></label>}
              {p === 1 && <button className="btn ok" onClick={() => concluir(o.codigo, quem)}>🏁 Concluir serviço</button>}
            </div>
          )}
          {o.concluida && admin && <button className="btn" onClick={() => liberarLocal(id, ss.find(s => s.local === '*')!.nome)}>✔ Liberar {l.tipo === 'baia' ? 'baia' : 'local'} (arquivar OS)</button>}
          {o.concluida && !admin && <p className="sub">Concluído. O admin libera o local depois de conferir.</p>}

          {modo === 'relatorio' && sessao && <Relatorio o={o} quem={quem} onFechar={fechaForm} />}
          {(modo === 'obs' || modo === 'pausa') && sessao && (
            <form className="caixa" onSubmit={e => { e.preventDefault(); modo === 'obs' ? registrarObs(o.codigo, quem, txt, foto) : pausar(o.codigo, quem, txt); fechaForm() }}>
              <b>{modo === 'obs' ? 'Observação' : 'Motivo da parada'}</b>
              <textarea rows={2} value={txt} onChange={e => setTxt(e.target.value)} placeholder={modo === 'pausa' ? 'Ex.: aguardando peça' : ''} autoFocus />
              {modo === 'obs' && <label className="arquivo">📷 {foto ? 'Foto anexada' : 'Tirar / anexar foto'}<input type="file" accept="image/*" capture="environment" onChange={async e => e.target.files?.[0] && setFoto(await lerFoto(e.target.files[0]))} /></label>}
              {foto && <img src={foto} className="mini" alt="" />}
              <div className="acoes"><button className="btn pri">Salvar</button><button type="button" className="btn" onClick={fechaForm}>Cancelar</button></div>
            </form>
          )}

          {fotos.length > 0 && (
            <>
              <h3>Fotos</h3>
              <div className="fotos">{fotos.map(r => <img key={r.id} src={r.foto} alt={r.texto} onClick={() => onFoto(r.foto!)} />)}</div>
            </>
          )}

          <h3>Documentos</h3>
          <ul className="docs">
            {o.documentos.map((d, k) => <li key={k}>📄 {d.url ? <a href={d.url} target="_blank" rel="noreferrer">{d.nome}</a> : d.nome}</li>)}
            {o.documentos.length === 0 && <li className="sub">Nenhum documento.</li>}
          </ul>
          {sessao && (modo === 'doc' ? (
            <form className="inline" onSubmit={e => { e.preventDefault(); if (txt.trim()) anexarDocumento(o.codigo, quem, txt.trim()); fechaForm() }}>
              <input autoFocus value={txt} onChange={e => setTxt(e.target.value)} placeholder="Nome do documento (ex.: nota da peça)" />
              <button className="btn">Anexar</button>
            </form>
          ) : <button className="lnk" onClick={() => { setModo('doc'); setTxt('') }}>＋ anexar documento</button>)}
        </>
      )}

      <h3>Histórico</h3>
      <ul className="historico">
        {regs.map(r => <ItemHistorico key={r.id} r={r} onFoto={onFoto} />)}
        {regs.length === 0 && <li className="sub">Sem registros.</li>}
      </ul>
    </aside>
  )
}
