import { useState } from 'react'
import { localPorId, type Local } from '../dados/oficina'
import { SERVICOS } from '../dados/servicos'
import {
  COR_STATUS, NOME_STATUS, FUNCIONARIOS, useDados, useSessoes, osDoLocal, statusOS, progresso, dataHora, duracao, sessaoDe,
  entrar, sair, marcarEtapa, enviarRelatorio, registrarObs, pausar, retomar, concluir, registrarPecas, anexarDocumento, liberarLocal, abrirOS,
  type OS, type Registro,
} from '../dados/armazem'
import Icone from '../Icone'

// foto da câmera/galeria reduzida (máx. 900 px, JPEG) para caber no armazenamento do navegador
export async function lerFoto(f: File): Promise<string> {
  const bmp = await createImageBitmap(f)
  const k = Math.min(1, 900 / Math.max(bmp.width, bmp.height))
  const cv = document.createElement('canvas')
  cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k)
  cv.getContext('2d')!.drawImage(bmp, 0, 0, cv.width, cv.height)
  return cv.toDataURL('image/jpeg', 0.7)
}

const ICONE: Record<Registro['tipo'], string> = { inicio: 'inicio', etapa: 'check', relatorio: 'nota', obs: 'nota', foto: 'camera', pausa: 'pausa', retomada: 'play', conclusao: 'bandeira', documento: 'clipe', producao: 'maquina' }

export function ItemHistorico({ r, local, onFoto, onAbrir }: { r: Registro; local?: boolean; onFoto: (s: string) => void; onAbrir?: (id: string) => void }) {
  const nao = r.tipo === 'etapa' && r.texto.startsWith('Não feito')
  return (
    <li className={`hist t-${r.tipo}${nao ? ' t-nao' : ''}`}>
      <span className="ic"><Icone n={nao ? 'x' : ICONE[r.tipo]} t={15} /></span>
      <div>
        <div className="h-top">
          <b>{r.quem}</b>
          {local && (onAbrir ? <button className="lnk" onClick={() => onAbrir(r.local)}>{localPorId(r.local)?.nome}</button> : <span>{localPorId(r.local)?.nome}</span>)}
          <time>{dataHora(r.em)}</time>
        </div>
        <div className="h-txt">{r.texto}</div>
        {r.feito && <div className="rel ok"><b>Feito</b> {r.feito}</div>}
        {r.naoFeito && <div className="rel nok"><b>Não feito</b> {r.naoFeito}</div>}
        {r.foto && <img src={r.foto} className="mini" alt="Foto do registro" onClick={e => { e.stopPropagation(); onFoto(r.foto!) }} />}
      </div>
    </li>
  )
}

function Login({ l, o, onFechar }: { l: Local; o?: OS; onFechar: () => void }) {
  const [senha, setSenha] = useState('')
  const [nome, setNome] = useState(o?.responsavel ?? FUNCIONARIOS[0])
  const [erro, setErro] = useState(false)
  return (
    <form className="form login" onSubmit={e => { e.preventDefault(); if (entrar(l, senha, nome)) onFechar(); else setErro(true) }}>
      <h4>Entrar para registrar{o ? ` no ${o.codigo}` : ''}</h4>
      <label>Seu nome
        <select value={nome} onChange={e => setNome(e.target.value)}>{FUNCIONARIOS.map(f => <option key={f}>{f}</option>)}</select>
      </label>
      <label>Senha do local
        <input type="password" value={senha} onChange={e => { setSenha(e.target.value); setErro(false) }} autoFocus />
      </label>
      {erro && <p className="aviso-erro">Senha incorreta. Confira a senha deste local.</p>}
      <p className="dica-demo">Demonstração: a senha deste local é <b>{l.senha}</b>. O admin usa <b>admin</b>.</p>
      <div className="acoes"><button className="btn pri">Entrar</button><button type="button" className="btn" onClick={onFechar}>Cancelar</button></div>
    </form>
  )
}

function NovaOS({ l, quem, onFechar }: { l: Local; quem: string; onFechar: () => void }) {
  const opcoes = SERVICOS.filter(s => s.para.includes(l.tipo))
  const [sid, setSid] = useState(opcoes[0].id)
  const [alvo, setAlvo] = useState(l.tipo === 'baia' ? `${l.rotulo.slice(3)} ` : '')
  const [cliente, setCliente] = useState('')
  const [resp, setResp] = useState(FUNCIONARIOS[0])
  const [prazo, setPrazo] = useState(opcoes[0].horas + 2)
  const [pecas, setPecas] = useState(4)
  return (
    <form className="form" onSubmit={e => { e.preventDefault(); abrirOS(l.id, sid, alvo || 'Não informado', cliente || 'Não informado', resp, prazo, quem, l.tipo === 'maquina' ? pecas : undefined); onFechar() }}>
      <h4>Nova ordem de serviço</h4>
      <label>Serviço<select value={sid} onChange={e => { setSid(e.target.value); setPrazo((SERVICOS.find(s => s.id === e.target.value)?.horas ?? 4) + 2) }}>{opcoes.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></label>
      <label>{l.tipo === 'baia' ? 'Veículo e placa' : 'Peça ou conjunto'}<input value={alvo} onChange={e => setAlvo(e.target.value)} /></label>
      <label>Cliente ou destino<input value={cliente} onChange={e => setCliente(e.target.value)} /></label>
      <label>Responsável<select value={resp} onChange={e => setResp(e.target.value)}>{FUNCIONARIOS.map(f => <option key={f}>{f}</option>)}</select></label>
      <label>Prazo, em horas a partir de agora<input type="number" min={1} value={prazo} onChange={e => setPrazo(+e.target.value)} /></label>
      {l.tipo === 'maquina' && <label>Quantidade de peças<input type="number" min={1} value={pecas} onChange={e => setPecas(+e.target.value)} /></label>}
      <div className="acoes"><button className="btn pri">Abrir ordem</button><button type="button" className="btn" onClick={onFechar}>Cancelar</button></div>
    </form>
  )
}

function CampoFoto({ foto, setFoto }: { foto?: string; setFoto: (s: string) => void }) {
  return (
    <>
      <label className="arquivo"><Icone n="camera" t={16} /> {foto ? 'Trocar foto' : 'Tirar ou anexar foto'}
        <input type="file" accept="image/*" capture="environment" onChange={async e => e.target.files?.[0] && setFoto(await lerFoto(e.target.files[0]))} />
      </label>
      {foto && <img src={foto} className="mini" alt="Foto anexada" />}
    </>
  )
}

function Relatorio({ o, quem, onFechar }: { o: OS; quem: string; onFechar: () => void }) {
  const [feito, setFeito] = useState(o.etapas.filter(e => e.estado === 'feita').map(e => e.texto).join('; '))
  const [nao, setNao] = useState(o.etapas.filter(e => e.estado === 'nao-feita').map(e => `${e.texto}${e.nota ? ` (${e.nota})` : ''}`).join('; '))
  const [obs, setObs] = useState('')
  const [foto, setFoto] = useState<string>()
  return (
    <form className="form" onSubmit={e => { e.preventDefault(); enviarRelatorio(o.codigo, quem, feito, nao, obs, foto); onFechar() }}>
      <h4>Relatório do turno</h4>
      <label>O que foi feito<textarea rows={3} value={feito} onChange={e => setFeito(e.target.value)} /></label>
      <label>O que ficou para trás e por quê<textarea rows={2} value={nao} onChange={e => setNao(e.target.value)} placeholder="Falta de peça, aguardando aprovação do cliente…" /></label>
      <label>Observações<textarea rows={2} value={obs} onChange={e => setObs(e.target.value)} /></label>
      <CampoFoto foto={foto} setFoto={setFoto} />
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
  const admin = ss.find(s => s.local === '*')
  const [modo, setModo] = useState<null | 'login' | 'relatorio' | 'nova' | 'nao' | 'obs' | 'pausa' | 'doc'>(null)
  const [naoIdx, setNaoIdx] = useState(-1)
  const [txt, setTxt] = useState('')
  const [foto, setFoto] = useState<string>()
  const p = o ? progresso(o) : 0
  const regs = o ? dados.registros.filter(r => r.os === o.codigo).slice().reverse() : dados.registros.filter(r => r.local === id).slice(-8).reverse()
  const fotos = regs.filter(r => r.foto)
  const quem = sessao?.nome ?? ''
  const fecha = () => { setModo(null); setTxt(''); setFoto(undefined) }
  const prazoMs = o ? +new Date(o.prazo) - Date.now() : 0

  return (
    <aside className="painel" style={{ ['--st' as string]: COR_STATUS[st.status] }}>
      <header className="p-cab">
        <div>
          <p className="p-tipo">{l.tipo === 'baia' ? `Baia, ${l.rotulo.slice(3)}` : l.tipo === 'bancada' ? 'Bancada de ajustagem' : 'Usinagem'}</p>
          <h2>{l.nome}</h2>
        </div>
        <button className="fechar" onClick={onFechar} aria-label="Fechar"><Icone n="x" /></button>
      </header>
      <p className="p-status"><b>{NOME_STATUS[st.status]}</b> {st.motivo}</p>

      {!o && (
        <section className="p-sec">
          <p className="vazio">Nenhum serviço aberto neste local.</p>
          {modo === 'nova' && admin ? <NovaOS l={l} quem={admin.nome} onFechar={fecha} />
            : modo === 'login' ? <Login l={l} onFechar={fecha} />
            : <button className="btn" onClick={() => setModo(admin ? 'nova' : 'login')}><Icone n="mais" t={16} /> Abrir ordem de serviço</button>}
          {!admin && modo !== 'login' && <p className="sub">Só o admin abre ordens de serviço.</p>}
        </section>
      )}

      {o && (
        <>
          <section className="p-sec ficha">
            <h3>{o.titulo}</h3>
            <dl>
              <dt>Processo</dt><dd>{o.codigo}</dd>
              <dt>{l.tipo === 'baia' ? 'Veículo' : 'Peça'}</dt><dd>{o.alvo}</dd>
              <dt>Cliente</dt><dd>{o.cliente}</dd>
              <dt>Responsável</dt><dd>{o.responsavel}{o.equipe.length > 0 && <span className="sub"> com {o.equipe.join(', ')}</span>}</dd>
              <dt>Início</dt><dd>{dataHora(o.inicio)}</dd>
              <dt>Prazo</dt><dd>{dataHora(o.prazo)} <span className="sub">{prazoMs > 0 ? `faltam ${duracao(prazoMs)}` : `venceu há ${duracao(-prazoMs)}`}</span></dd>
              {o.pecas && <><dt>Peças</dt><dd>{o.pecas.feitas} de {o.pecas.total} prontas</dd></>}
            </dl>
            <div className="prog" aria-label={`Progresso ${Math.round(p * 100)}%`}><i style={{ width: `${p * 100}%` }} /></div>
            <p className="prog-txt"><b>{Math.round(p * 100)}%</b> {o.etapas.filter(e => e.estado === 'feita').length} de {o.etapas.length} etapas feitas</p>
          </section>

          <section className="p-sec">
            {sessao ? (
              <p className="sessao"><Icone n="aberto" t={16} /> Registrando como <b>{sessao.nome}</b> <button className="lnk" onClick={() => sair(sessao.local)}>Sair</button></p>
            ) : modo === 'login' ? <Login l={l} o={o} onFechar={fecha} /> : (
              <button className="btn pri largo" onClick={() => setModo('login')}><Icone n="cadeado" t={16} /> Entrar para registrar</button>
            )}
          </section>

          <section className="p-sec">
            <h3>Etapas</h3>
            <ol className="etapas">
              {o.etapas.map((e, i) => (
                <li key={i} className={`et-${e.estado}`}>
                  <span className="caixa-et">{e.estado === 'feita' ? <Icone n="check" t={14} /> : e.estado === 'nao-feita' ? <Icone n="x" t={14} /> : null}</span>
                  <div>
                    {e.texto}
                    {e.por && e.estado !== 'pendente' && <small>{e.estado === 'feita' ? 'Feito' : 'Não feito'} por {e.por}, {dataHora(e.em!)}</small>}
                    {e.nota && <small className="nota">{e.nota}</small>}
                    {modo === 'nao' && naoIdx === i && (
                      <form className="inline" onSubmit={ev => { ev.preventDefault(); marcarEtapa(o.codigo, i, 'nao-feita', quem, txt); fecha() }}>
                        <input autoFocus value={txt} onChange={ev => setTxt(ev.target.value)} placeholder="Por que não foi feito?" />
                        <button className="btn">Salvar</button>
                      </form>
                    )}
                  </div>
                  {sessao && !o.concluida && (
                    <span className="et-acoes">
                      {e.estado !== 'feita' && <button title="Marcar como feito" aria-label="Feito" onClick={() => marcarEtapa(o.codigo, i, 'feita', quem)}><Icone n="check" t={16} /></button>}
                      {e.estado !== 'nao-feita' && <button title="Marcar como não feito" aria-label="Não feito" onClick={() => { setModo('nao'); setNaoIdx(i); setTxt('') }}><Icone n="x" t={16} /></button>}
                      {e.estado !== 'pendente' && <button title="Desfazer" aria-label="Desfazer" onClick={() => marcarEtapa(o.codigo, i, 'pendente', quem)}><Icone n="desfazer" t={16} /></button>}
                    </span>
                  )}
                </li>
              ))}
            </ol>

            {sessao && !o.concluida && (
              <div className="acoes">
                <button className="btn pri" onClick={() => setModo('relatorio')}><Icone n="nota" t={16} /> Relatório do turno</button>
                <button className="btn" onClick={() => setModo('obs')}><Icone n="camera" t={16} /> Observação ou foto</button>
                {o.pausada ? <button className="btn" onClick={() => retomar(o.codigo, quem)}><Icone n="play" t={16} /> Retomar</button> : <button className="btn" onClick={() => setModo('pausa')}><Icone n="pausa" t={16} /> Parar serviço</button>}
                {o.pecas && <label className="pecas">Peças prontas <input type="number" min={0} max={o.pecas.total} value={o.pecas.feitas} onChange={e => registrarPecas(o.codigo, quem, Math.max(0, Math.min(o.pecas!.total, +e.target.value)))} /></label>}
                {p === 1 && <button className="btn ok" onClick={() => concluir(o.codigo, quem)}><Icone n="bandeira" t={16} /> Concluir serviço</button>}
              </div>
            )}
            {o.concluida && admin && <button className="btn" onClick={() => liberarLocal(id, admin.nome)}><Icone n="check" t={16} /> Liberar {l.tipo === 'baia' ? 'a baia' : 'o local'}</button>}
            {o.concluida && !admin && <p className="sub">Serviço concluído. O admin libera o local depois de conferir.</p>}

            {modo === 'relatorio' && sessao && <Relatorio o={o} quem={quem} onFechar={fecha} />}
            {(modo === 'obs' || modo === 'pausa') && sessao && (
              <form className="form" onSubmit={e => { e.preventDefault(); modo === 'obs' ? registrarObs(o.codigo, quem, txt, foto) : pausar(o.codigo, quem, txt); fecha() }}>
                <h4>{modo === 'obs' ? 'Observação' : 'Por que o serviço parou?'}</h4>
                <textarea rows={2} value={txt} onChange={e => setTxt(e.target.value)} placeholder={modo === 'pausa' ? 'Aguardando peça, falta de ferramenta…' : ''} autoFocus />
                {modo === 'obs' && <CampoFoto foto={foto} setFoto={setFoto} />}
                <div className="acoes"><button className="btn pri">{modo === 'obs' ? 'Salvar observação' : 'Parar serviço'}</button><button type="button" className="btn" onClick={fecha}>Cancelar</button></div>
              </form>
            )}
          </section>

          {fotos.length > 0 && (
            <details className="p-dobra">
              <summary><Icone n="seta" t={14} /> Fotos <span className="sub">{fotos.length}</span></summary>
              <div className="fotos">{fotos.map(r => <img key={r.id} src={r.foto} alt={r.texto} onClick={() => onFoto(r.foto!)} />)}</div>
            </details>
          )}

          <details className="p-dobra">
            <summary><Icone n="seta" t={14} /> Documentos <span className="sub">{o.documentos.length}</span></summary>
            <ul className="docs">
              {o.documentos.map((d, k) => <li key={k}><Icone n="clipe" t={14} /> {d.url ? <a href={d.url} target="_blank" rel="noreferrer">{d.nome}</a> : d.nome}</li>)}
              {o.documentos.length === 0 && <li className="sub">Nenhum documento anexado.</li>}
            </ul>
            {sessao && (modo === 'doc' ? (
              <form className="inline" onSubmit={e => { e.preventDefault(); if (txt.trim()) anexarDocumento(o.codigo, quem, txt.trim()); fecha() }}>
                <input autoFocus value={txt} onChange={e => setTxt(e.target.value)} placeholder="Nome do documento, ex.: nota da peça" />
                <button className="btn">Anexar</button>
              </form>
            ) : <button className="lnk" onClick={() => { setModo('doc'); setTxt('') }}>Anexar documento</button>)}
          </details>
        </>
      )}

      <details className="p-dobra" open>
        <summary><Icone n="seta" t={14} /> Histórico <span className="sub">{regs.length}</span></summary>
        <ul className="historico">
          {regs.map(r => <ItemHistorico key={r.id} r={r} onFoto={onFoto} />)}
          {regs.length === 0 && <li className="sub">Nenhum registro ainda.</li>}
        </ul>
      </details>
    </aside>
  )
}
