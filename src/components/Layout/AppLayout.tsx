import { LogOut, Settings } from 'lucide-react'
import { Link, Outlet, useMatch, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useHoje } from '../../hooks/useHoje'
import { BotaoCalendario } from './BotaoCalendario'
import { TrocaSenhaModal } from './TrocaSenhaModal'
import { TempoRealProvider } from '../../contexts/TempoRealProvider'

const botaoIcone = 'rounded p-2 text-black hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-black'

export function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const hojeAuto = useHoje() // troca sozinho à meia-noite
  const noDia = useMatch('/deslocamentos/:data') // se já está na tela de um dia, o calendário abre nele

  async function sair() {
    await logout()
    navigate('/login', { replace: true })
  }

  // Escolheu o dia de hoje: volta ao painel. Outro dia: abre a tela daquele dia.
  function escolher(data: string) {
    navigate(data === hojeAuto ? '/painel' : `/deslocamentos/${data}`)
  }

  return (
    <div className="min-h-screen bg-white text-black">
      <header className="sticky top-0 z-30 grid grid-cols-[1fr_auto_1fr] items-center bg-[#4dff00] px-3 py-2 shadow-sm sm:px-4">
        <div>
          <BotaoCalendario inicial={noDia?.params.data ?? hojeAuto} aoEscolher={escolher} />
        </div>
        <h1 className="text-2xl font-semibold sm:text-3xl">
          <Link to="/painel" className="rounded px-2 hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-black">
            BCO Viaturas
          </Link>
        </h1>
        <div className="flex min-w-0 items-center justify-end gap-2">
          <span className="hidden min-w-0 max-w-[8rem] truncate text-sm font-medium sm:block lg:max-w-[16rem] lg:text-base">
            Olá, {user?.nome}
          </span>
          <button type="button" aria-label="Configurações" title="Configurações" className={botaoIcone}>
            <Settings size={24} />
          </button>
          <button
            type="button"
            onClick={sair}
            aria-label="Sair"
            className="flex items-center gap-1.5 rounded border border-black px-3 py-1.5 font-medium text-black transition-colors hover:border-red-600 hover:bg-red-600 hover:text-white focus-visible:outline-2 focus-visible:outline-black"
          >
            <LogOut size={18} />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </header>

      {/* No primeiro acesso, só o modal de troca de senha: nada do sistema carrega antes disso */}
      {user?.primeiro_acesso ? (
        <TrocaSenhaModal aoSair={sair} />
      ) : (
        <TempoRealProvider>
          <Outlet />
        </TempoRealProvider>
      )}
    </div>
  )
}