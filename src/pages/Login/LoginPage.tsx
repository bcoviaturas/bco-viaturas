import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { FormField } from '../../components/FormField'
import { Button } from '../../components/Button'
import { CHAVE_AVISO } from '../../config/sessao'

export default function LoginPage() {
  const { user, login } = useAuth()
  const [identificador, setIdentificador] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState(() => sessionStorage.getItem(CHAVE_AVISO) ?? '')
  const [enviando, setEnviando] = useState(false)

  // Já logado? Vai direto para o painel.
  if (user) return <Navigate to="/painel" replace />

  async function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await login(identificador, senha) // ao logar, o "if (user)" acima redireciona
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro inesperado.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#4dff00] p-4">
      <form onSubmit={aoEnviar} className="w-full max-w-sm space-y-4 rounded-lg bg-white p-6 text-black shadow-lg">
        <h1 className="text-center text-2xl font-semibold">BCO Viaturas</h1>

        <FormField
          id="identificador"
          label="Crachá ou usuário:"
          value={identificador}
          onChange={(e) => setIdentificador(e.target.value)}
          autoComplete="username"
          maxLength={5}
          required
        />
        <FormField
          id="senha"
          label="Senha:"
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          autoComplete="current-password"
          required
        />

        {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}

        <Button type="submit" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</Button>
      </form>
    </main>
  )
}