import { CalendarDays, LogOut, Settings } from 'lucide-react'
import { Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

const botaoIcone = 'rounded p-2 text-black hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-black'

export function AppLayout() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  async function sair() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-white text-black">
      <header className="sticky top-0 z-30 grid grid-cols-[1fr_auto_1fr] items-center bg-[#4dff00] px-3 py-2 shadow-sm sm:px-4">
        <div>
          <button type="button" aria-label="Calendário" title="Calendário" className={botaoIcone}>
            <CalendarDays size={24} />
          </button>
        </div>
        <h1 className="text-2xl font-semibold sm:text-3xl">BCO Viaturas</h1>
        <div className="flex items-center justify-end gap-2">
          <button type="button" aria-label="Configurações" title="Configurações" className={botaoIcone}>
            <Settings size={24} />
          </button>
          <button
            type="button"
            onClick={sair}
            aria-label="Sair"
            className="flex items-center gap-1.5 rounded border border-black px-3 py-1.5 font-medium text-black hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-black"
          >
            <LogOut size={18} />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </header>
      <Outlet />
    </div>
  )
}