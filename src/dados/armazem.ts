import { useSyncExternalStore } from 'react'
import { LOCAIS, localPorId, type Local } from './oficina'
import { SERVICOS, servicoPorId } from './servicos'

// =====================================================================================
// Camada de dados de DEMONSTRAÇÃO: tudo fica no navegador (localStorage).
// Para usar de verdade (admin e montadores em aparelhos diferentes), troque as funções
// `ler`/`gravar` e as de login por um servidor (ex.: Supabase, Firebase ou API própria).
// =====================================================================================

export type EstadoEtapa = 'pendente' | 'feita' | 'nao-feita'
export type Etapa = { texto: string; estado: EstadoEtapa; por?: string; em?: string; nota?: string }
export type TipoRegistro = 'inicio' | 'etapa' | 'relatorio' | 'obs' | 'foto' | 'pausa' | 'retomada' | 'conclusao' | 'documento' | 'producao'
export type Registro = { id: string; os: string; local: string; em: string; quem: string; tipo: TipoRegistro; texto: string; foto?: string; feito?: string; naoFeito?: string }
export type Documento = { nome: string; url?: string }
export type OS = {
  codigo: string
  local: string
  servico: string
  titulo: string
  alvo: string // veículo (modelo + placa) ou peça
  cliente: string
  responsavel: string
  equipe: string[]
  inicio: string
  prazo: string
  etapas: Etapa[]
  documentos: Documento[]
  pausada?: string // motivo
  concluida?: string // data
  arquivada?: string // local liberado (vai para o histórico)
  pecas?: { total: number; feitas: number } // só máquinas
}
export type Dados = { versao: number; os: OS[]; registros: Registro[]; historico: { servico: string; horas: number; local: string; responsavel: string }[] }

export const FUNCIONARIOS = [
  'Carlos Souza', 'Rafael Lima', 'João Pereira', 'Marcos Alves', 'André Costa', 'Bruno Santos', 'Diego Rocha', 'Felipe Martins',
  'Gustavo Nunes', 'Leandro Ribeiro', 'Paulo Teixeira', 'Tiago Mendes', 'Ricardo Dias', 'Sérgio Lopes', 'Vinícius Prado', 'Eduardo Freitas',
]
export const SENHA_ADMIN = 'admin' // demonstração

// ---------------- status (mesmas cores no 3D e no dashboard) ----------------
export type Status = 'livre' | 'no-prazo' | 'atencao' | 'atrasado' | 'concluido'
export const COR_STATUS: Record<Status, string> = { 'no-prazo': '#3fae5a', atencao: '#e6c229', atrasado: '#d64545', livre: '#8a939e', concluido: '#3d8bd9' }
export const NOME_STATUS: Record<Status, string> = { 'no-prazo': 'No prazo', atencao: 'Atenção', atrasado: 'Atrasado', livre: 'Livre', concluido: 'Concluído' }

export const progresso = (o: OS) => (o.etapas.length ? o.etapas.filter(e => e.estado === 'feita').length / o.etapas.length : 0)

export function statusOS(o: OS | undefined, regs: Registro[], agora = Date.now()): { status: Status; motivo: string } {
  if (!o) return { status: 'livre', motivo: 'Sem serviço' }
  if (o.concluida) return { status: 'concluido', motivo: 'Serviço concluído, aguardando liberação' }
  const p = progresso(o)
  const ini = +new Date(o.inicio), fim = +new Date(o.prazo)
  if (agora > fim) return { status: 'atrasado', motivo: `Prazo vencido há ${duracao(agora - fim)}` }
  if (o.pausada) return { status: 'atencao', motivo: `Parado: ${o.pausada}` }
  if (o.etapas.some(e => e.estado === 'nao-feita')) return { status: 'atencao', motivo: 'Etapa com pendência' }
  const ult = regs.filter(r => r.os === o.codigo).reduce((m, r) => Math.max(m, +new Date(r.em)), ini)
  if (agora - ult > 4 * 3600e3) return { status: 'atencao', motivo: `Sem registro há ${duracao(agora - ult)}` }
  const tempo = (agora - ini) / Math.max(1, fim - ini)
  if (tempo - p > 0.3) return { status: 'atencao', motivo: 'Progresso abaixo do esperado para o prazo' }
  return { status: 'no-prazo', motivo: 'Dentro do prazo' }
}

export function duracao(ms: number) {
  const h = Math.abs(ms) / 3600e3
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`
  if (h < 48) return `${Math.round(h)} h`
  return `${Math.round(h / 24)} dias`
}
export const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

// ---------------- dados de exemplo (fictícios) ----------------
const VERSAO = 1
const CHAVE = 'oficina3d:dados'
const H = 3600e3

function exemplo(): Dados {
  const agora = Date.now()
  const iso = (dh: number) => new Date(agora + dh * H).toISOString()
  const os: OS[] = []
  const registros: Registro[] = []
  let seq = 1
  const reg = (o: OS, dh: number, quem: string, tipo: TipoRegistro, texto: string, extra: Partial<Registro> = {}) =>
    registros.push({ id: `r${seq++}`, os: o.codigo, local: o.local, em: iso(dh), quem, tipo, texto, ...extra })

  // [local, serviço, alvo, cliente, responsável, equipe, início (h atrás), prazo (h à frente), etapas feitas, extra]
  type Def = [string, string, string, string, string, string[], number, number, number, { pausada?: string; naoFeita?: number; concluida?: boolean; pecas?: [number, number]; ultimo?: number }?]
  const defs: Def[] = [
    ['b01', 'tecalon', 'Atego 2430 · RQX4F21', 'Transportes Rio Claro (fictício)', 'Carlos Souza', ['Bruno Santos'], 5, 3, 4],
    ['b02', 'quinta-roda', 'Axor 2544 · PLM2B07', 'Logística Serra Azul (fictício)', 'Rafael Lima', [], 3, 2, 3],
    ['b03', 'cacamba', 'Arocs 3345 · SDA9C34', 'Mineração Vale Verde (fictício)', 'João Pereira', ['Diego Rocha'], 30, -4, 2],
    ['b06', 'alongamento', 'Atego 1719 · QWE7H55', 'Distribuidora Sol (fictício)', 'Marcos Alves', ['Felipe Martins', 'Gustavo Nunes'], 26, 30, 5],
    ['b07', 'freios', 'Axor 2036 · TBR3K10', 'Cooperativa Agro Sul (fictício)', 'André Costa', [], 6, 2, 2, { naoFeita: 2 }],
    ['b08', 'embreagem', 'Actros 2651 · MNT8D02', 'Expresso Litoral (fictício)', 'Leandro Ribeiro', ['Tiago Mendes'], 4, 8, 3],
    ['b09', 'inspecao', 'Accelo 1016 · JKL5M88', 'Entregas Rápidas (fictício)', 'Paulo Teixeira', [], 6, 1, 6, { concluida: true }],
    ['b10', 'suspensao', 'Actros 2546 · HGF1N43', 'Transportes Rio Claro (fictício)', 'Tiago Mendes', [], 7, 4, 2, { pausada: 'Aguardando peça (buchas do feixe)', ultimo: 5 }],
    ['b11', 'tecalon', 'Atego 2426 · ZXC6P19', 'Frigorífico Boa Vista (fictício)', 'Vinícius Prado', [], 2, 5, 1],
    ['b14', 'freios', 'Accelo 1316 · VBN2Q77', 'Hortifruti Central (fictício)', 'Eduardo Freitas', [], 3, 4, 3],
    ['b15', 'alongamento', 'Actros 2548 · ASD4R66', 'Logística Serra Azul (fictício)', 'Felipe Martins', ['Gustavo Nunes'], 40, 4, 6],
    ['b16', 'pintura', 'Arocs 4145 · FGH9S12', 'Construtora Horizonte (fictício)', 'Diego Rocha', [], 20, 12, 3],
    ['bc1', 'ajuste', 'Cubo de roda dianteiro (Axor)', 'Uso interno', 'Bruno Santos', [], 2, 2, 2],
    ['bc2', 'valvula', 'Válvula pedal de freio', 'Uso interno', 'Gustavo Nunes', [], 3, -1, 3],
    ['bc4', 'ajuste', 'Suporte do tanque (Actros)', 'Uso interno', 'Eduardo Freitas', [], 1, 3, 1],
    ['bc5', 'valvula', 'Válvula relé', 'Uso interno', 'Paulo Teixeira', [], 2, 2, 4],
    ['torno-cnc', 'eixo', 'Eixo do cardã · 4 peças', 'Para a baia 08', 'Ricardo Dias', [], 3, 3, 3, { pecas: [4, 2] }],
    ['torno-manual', 'bucha', 'Buchas do feixe · 12 peças', 'Para a baia 10', 'Ricardo Dias', [], 5, 1, 4, { pecas: [12, 7], ultimo: 2 }],
    ['fresa-1', 'suporte', 'Suporte de para-lama · 6 peças', 'Para a baia 15', 'Sérgio Lopes', [], 4, 4, 2, { pecas: [6, 2] }],
  ]

  const defsCount = defs.length
  for (let k = 0; k < defsCount; k++) {
    const [local, sid, alvo, cliente, resp, equipe, atras, frente, feitas, ex = {}] = defs[k]
    const s = servicoPorId(sid)!
    const n = String(k + 1).padStart(3, '0')
    const o: OS = {
      codigo: `OS-${n}`, local, servico: sid, titulo: s.nome, alvo, cliente, responsavel: resp, equipe,
      inicio: iso(-atras), prazo: iso(frente), documentos: [{ nome: 'Ordem de serviço (PDF de exemplo)' }, { nome: 'Checklist de entrada' }],
      etapas: s.etapas.map(texto => ({ texto, estado: 'pendente' as EstadoEtapa })),
      pecas: ex.pecas ? { total: ex.pecas[0], feitas: ex.pecas[1] } : undefined,
    }
    reg(o, -atras, resp, 'inicio', `Serviço iniciado: ${s.nome}`)
    // etapas feitas espalhadas entre o início e agora (ou até "ultimo" horas atrás)
    const fimReg = ex.ultimo ?? 0.3
    for (let e = 0; e < Math.min(feitas, o.etapas.length); e++) {
      const dh = -atras + ((atras - fimReg) * (e + 1)) / (feitas + 0.2)
      const quem = e % 2 && equipe[0] ? equipe[0] : resp
      o.etapas[e] = { ...o.etapas[e], estado: 'feita', por: quem, em: iso(dh) }
      reg(o, dh, quem, 'etapa', `Etapa concluída: ${o.etapas[e].texto}`)
    }
    if (ex.naoFeita != null) {
      const e = ex.naoFeita
      o.etapas[e] = { ...o.etapas[e], estado: 'nao-feita', por: resp, em: iso(-0.8), nota: 'Câmara de freio do 2º eixo com vazamento; aguardando aprovação do cliente para troca' }
      reg(o, -0.8, resp, 'etapa', `Não feito: ${o.etapas[e].texto} — ${o.etapas[e].nota}`)
    }
    if (ex.pausada) { o.pausada = ex.pausada; reg(o, -(ex.ultimo ?? 1), resp, 'pausa', `Serviço parado: ${ex.pausada}`) }
    if (ex.pecas) reg(o, -(ex.ultimo ?? 0.5), resp, 'producao', `${ex.pecas[1]} de ${ex.pecas[0]} peças prontas`)
    if (ex.concluida) {
      o.etapas = o.etapas.map(e => ({ ...e, estado: 'feita' as EstadoEtapa, por: e.por ?? resp, em: e.em ?? iso(-0.5) }))
      o.concluida = iso(-0.4)
      reg(o, -0.4, resp, 'conclusao', 'Serviço concluído e veículo pronto para liberação')
    }
    if (k % 3 === 0 && feitas > 1)
      reg(o, -Math.min(atras, 1.5), resp, 'relatorio', 'Relatório do turno', { feito: o.etapas.filter(e => e.estado === 'feita').map(e => e.texto).join('; '), naoFeito: 'Nada pendente no turno' })
    os.push(o)
  }
  // serviços concluídos em semanas anteriores (para o tempo médio por serviço)
  const historico: Dados['historico'] = []
  const baias = LOCAIS.filter(l => l.tipo === 'baia').map(l => l.id)
  let r = 7
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280)
  for (const s of SERVICOS)
    for (let i = 0; i < 4; i++)
      historico.push({ servico: s.id, horas: Math.round(s.horas * (0.75 + rnd() * 0.6) * 10) / 10, local: s.para[0] === 'baia' ? baias[Math.floor(rnd() * baias.length)] : s.para[0] === 'maquina' ? ['torno-cnc', 'torno-manual', 'fresa-1', 'fresa-2'][i] : `bc${1 + i}`, responsavel: FUNCIONARIOS[Math.floor(rnd() * FUNCIONARIOS.length)] })
  return { versao: VERSAO, os, registros, historico }
}

// ---------------- armazenamento + avisos para a tela ----------------
function ler(): Dados {
  try {
    const d = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as Dados | null
    if (d && d.versao === VERSAO) return d
  } catch {}
  return exemplo()
}
let dados = ler()
const ouvintes = new Set<() => void>()
function gravar(novo: Dados) {
  dados = novo
  try { localStorage.setItem(CHAVE, JSON.stringify(novo)) } catch { alert('Sem espaço no navegador para salvar (fotos muito grandes?).') }
  ouvintes.forEach(f => f())
}
// outra aba do mesmo navegador (ex.: admin com o dashboard aberto) recebe as mudanças na hora
window.addEventListener('storage', e => { if (e.key === CHAVE) { dados = ler(); ouvintes.forEach(f => f()) } })

export function useDados() {
  return useSyncExternalStore(f => { ouvintes.add(f); return () => ouvintes.delete(f) }, () => dados)
}
export const osDoLocal = (d: Dados, local: string) => d.os.find(o => o.local === local && !o.arquivada)
export const restaurarExemplo = () => gravar(exemplo())
export const exportar = () => JSON.stringify(dados, null, 2)
export function importar(txt: string) { const d = JSON.parse(txt) as Dados; if (!d.os) throw new Error('Arquivo inválido'); gravar({ ...d, versao: VERSAO }) }

// ---------------- ações (sempre com quem fez e quando) ----------------
const agoraIso = () => new Date().toISOString()
let n = 0
const novoId = () => `r${Date.now().toString(36)}${(n++).toString(36)}`

function mudarOS(codigo: string, f: (o: OS) => OS, registro?: Omit<Registro, 'id' | 'os' | 'local' | 'em'>) {
  const o = dados.os.find(x => x.codigo === codigo)
  if (!o) return
  const novo = f(o)
  gravar({
    ...dados,
    os: dados.os.map(x => (x.codigo === codigo ? novo : x)),
    registros: registro ? [...dados.registros, { id: novoId(), os: codigo, local: o.local, em: agoraIso(), ...registro }] : dados.registros,
  })
}

export function marcarEtapa(codigo: string, i: number, estado: EstadoEtapa, quem: string, nota?: string) {
  mudarOS(codigo, o => ({ ...o, etapas: o.etapas.map((e, k) => (k === i ? { ...e, estado, por: quem, em: agoraIso(), nota: estado === 'nao-feita' ? nota : undefined } : e)) }), {
    quem, tipo: 'etapa',
    texto: `${estado === 'feita' ? 'Etapa concluída' : estado === 'nao-feita' ? 'Não feito' : 'Etapa reaberta'}: ${(dados.os.find(o => o.codigo === codigo)?.etapas[i].texto) ?? ''}${nota && estado === 'nao-feita' ? ` — ${nota}` : ''}`,
  })
}
export const enviarRelatorio = (codigo: string, quem: string, feito: string, naoFeito: string, obs: string, foto?: string) =>
  mudarOS(codigo, o => o, { quem, tipo: 'relatorio', texto: obs || 'Relatório do turno', feito, naoFeito, foto })
export const registrarObs = (codigo: string, quem: string, texto: string, foto?: string) =>
  mudarOS(codigo, o => o, { quem, tipo: foto ? 'foto' : 'obs', texto: texto || 'Foto anexada', foto })
export const pausar = (codigo: string, quem: string, motivo: string) => mudarOS(codigo, o => ({ ...o, pausada: motivo || 'Sem motivo informado' }), { quem, tipo: 'pausa', texto: `Serviço parado: ${motivo || 'sem motivo informado'}` })
export const retomar = (codigo: string, quem: string) => mudarOS(codigo, o => ({ ...o, pausada: undefined }), { quem, tipo: 'retomada', texto: 'Serviço retomado' })
export const concluir = (codigo: string, quem: string) => mudarOS(codigo, o => ({ ...o, concluida: agoraIso(), pausada: undefined }), { quem, tipo: 'conclusao', texto: 'Serviço concluído' })
export const registrarPecas = (codigo: string, quem: string, feitas: number) =>
  mudarOS(codigo, o => ({ ...o, pecas: o.pecas && { ...o.pecas, feitas } }), { quem, tipo: 'producao', texto: `${feitas} de ${dados.os.find(o => o.codigo === codigo)?.pecas?.total ?? '?'} peças prontas` })
export const anexarDocumento = (codigo: string, quem: string, nome: string, url?: string) =>
  mudarOS(codigo, o => ({ ...o, documentos: [...o.documentos, { nome, url }] }), { quem, tipo: 'documento', texto: `Documento anexado: ${nome}` })

// admin: liberar o local (arquiva a OS concluída) e abrir nova OS
export function liberarLocal(local: string, quem: string) {
  const o = osDoLocal(dados, local)
  if (!o) return
  const s = servicoPorId(o.servico)
  const horas = (+new Date(o.concluida ?? agoraIso()) - +new Date(o.inicio)) / 3600e3
  gravar({
    ...dados,
    os: dados.os.map(x => (x.codigo === o.codigo ? { ...x, arquivada: agoraIso() } : x)),
    historico: s ? [...dados.historico, { servico: s.id, horas: Math.round(horas * 10) / 10, local, responsavel: o.responsavel }] : dados.historico,
    registros: [...dados.registros, { id: novoId(), os: o.codigo, local, em: agoraIso(), quem, tipo: 'conclusao', texto: 'Local liberado pelo admin' }],
  })
}
export function abrirOS(local: string, servico: string, alvo: string, cliente: string, responsavel: string, prazoHoras: number, quem: string, pecas?: number) {
  const s = servicoPorId(servico)!
  const num = dados.os.length + 1
  const codigo = `OS-${String(num).padStart(3, '0')}`
  const o: OS = {
    codigo, local, servico, titulo: s.nome, alvo, cliente, responsavel, equipe: [], inicio: agoraIso(), prazo: new Date(Date.now() + prazoHoras * 3600e3).toISOString(),
    etapas: s.etapas.map(texto => ({ texto, estado: 'pendente' })), documentos: [], pecas: pecas ? { total: pecas, feitas: 0 } : undefined,
  }
  gravar({ ...dados, os: [...dados.os, o], registros: [...dados.registros, { id: novoId(), os: codigo, local, em: agoraIso(), quem, tipo: 'inicio', texto: `Serviço aberto: ${s.nome} · responsável ${responsavel}` }] })
  return codigo
}

// ---------------- login de demonstração ----------------
// Senha por local (ex.: "baia01") ou do admin. Fica só nesta aba (sessionStorage).
export type Sessao = { local: string | '*'; nome: string }
const CHAVE_S = 'oficina3d:sessao'
let sessoes: Sessao[] = JSON.parse(sessionStorage.getItem(CHAVE_S) ?? '[]')
const ouvS = new Set<() => void>()
const gravarS = (s: Sessao[]) => { sessoes = s; sessionStorage.setItem(CHAVE_S, JSON.stringify(s)); ouvS.forEach(f => f()) }
export const useSessoes = () => useSyncExternalStore(f => { ouvS.add(f); return () => ouvS.delete(f) }, () => sessoes)
export function entrar(local: Local | '*', senha: string, nome: string): boolean {
  const ok = local === '*' ? senha === SENHA_ADMIN : senha.trim().toLowerCase() === local.senha || senha === SENHA_ADMIN
  if (!ok) return false
  const id = local === '*' ? '*' : local.id
  gravarS([...sessoes.filter(s => s.local !== id), { local: id, nome }])
  return true
}
export const sair = (local: string) => gravarS(sessoes.filter(s => s.local !== local))
export const sessaoDe = (ss: Sessao[], local: string) => ss.find(s => s.local === local) ?? ss.find(s => s.local === '*')
export { localPorId }
