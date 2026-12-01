import { useState, type FormEvent } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { trocarSenhaInicial } from '../../services/auth.service'

const MINIMO = 8

// Bloqueia o sistema até a senha inicial ser trocada. Não pode ser fechado.
export function TrocaSenhaModal({ aoSair }: { aoSair: () => void }) {
  const { user, recarregar } = useAuth()
  const [nova, setNova] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!user) return
    setErro('')
    if (nova.length < MINIMO) return setErro(`A senha deve ter pelo menos ${MINIMO} caracteres.`)
    if (nova !== confirmar) return setErro('As senhas não conferem.')
    if (nova === user.identificador.repeat(2)) return setErro('A nova senha não pode ser igual à atual.')

    setSalvando(true)
    try {
      await trocarSenhaInicial(user.identificador, nova)
      await recarregar() // com o primeiro acesso concluído, o modal some sozinho
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro inesperado.')
      setSalvando(false)
    }
  }

  const campo =
    'mt-1 w-full rounded border border-gray-300 px-3 py-2 text-black focus:border-gray-500 focus:outline-none'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="titulo-troca-senha"
        onSubmit={enviar}
        className="w-full max-w-sm space-y-3 rounded-lg bg-white p-6 text-black shadow-xl"
      >
        <h2 id="titulo-troca-senha" className="text-xl font-semibold">Defina sua nova senha</h2>
        <p className="text-sm text-gray-700">
          Este é o seu primeiro acesso. Escolha uma senha nova, com pelo menos {MINIMO} caracteres e diferente da atual.
        </p>

        <label className="block text-sm font-medium">
          Nova senha:
          <input type="password" autoComplete="new-password" autoFocus className={campo}
            value={nova} onChange={(e) => setNova(e.target.value)} required />
        </label>
        <label className="block text-sm font-medium">
          Repita a nova senha:
          <input type="password" autoComplete="new-password" className={campo}
            value={confirmar} onChange={(e) => setConfirmar(e.target.value)} required />
        </label>

        {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}

        <button type="submit" disabled={salvando}
          className="w-full rounded bg-black px-4 py-2 font-medium text-white hover:bg-gray-800 disabled:opacity-50">
          {salvando ? 'Salvando…' : 'Salvar nova senha'}
        </button>
        <button type="button" onClick={aoSair} className="w-full text-sm text-gray-600 underline">
          Sair
        </button>
      </form>
    </div>
  )
}