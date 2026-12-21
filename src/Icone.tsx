// Ícones de traço simples (SVG), no lugar de emojis.
const P: Record<string, string> = {
  check: 'M4 12.5l5 5L20 6.5',
  x: 'M6 6l12 12M18 6L6 18',
  desfazer: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z',
  nota: 'M5 4h14v16H5zM8 9h8M8 13h8M8 17h5',
  pausa: 'M8 5v14M16 5v14',
  play: 'M7 5l12 7-12 7z',
  bandeira: 'M5 21V4M5 4h12l-2 4 2 4H5',
  clipe: 'M16 7l-7.5 7.5a2.5 2.5 0 003.5 3.5L19 11a4.5 4.5 0 00-6.4-6.4L5 12.2',
  seta: 'M9 6l6 6-6 6',
  casa: 'M4 11l8-7 8 7M6 9.5V20h12V9.5',
  cadeado: 'M6 11h12v9H6zM9 11V8a3 3 0 016 0v3',
  aberto: 'M6 11h12v9H6zM9 11V8a3 3 0 015.8-1',
  pessoa: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  mais: 'M12 5v14M5 12h14',
  baixar: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  subir: 'M12 20V9M7 14l5-5 5 5M5 4h14',
  menu: 'M4 7h16M4 12h16M4 17h16',
  filtro: 'M4 6h16M7 12h10M10 18h4',
  inicio: 'M7 5l12 7-12 7z',
  maquina: 'M4 20V9l5 3V9l5 3V6h6v14z',
}
export default function Icone({ n, t = 18 }: { n: keyof typeof P | string; t?: number }) {
  return (
    <svg className="ico" width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[n] ?? P.nota} />
    </svg>
  )
}
