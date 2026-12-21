import Galeria from './Galeria'

// Etapa 1: só a galeria de componentes. A oficina montada e o dashboard entram nas próximas etapas.
export default function App() {
  return (
    <div className="app">
      <Galeria />
      <footer className="rodape">Criado por Fábio Sarri e Eviton Capistrano</footer>
    </div>
  )
}
