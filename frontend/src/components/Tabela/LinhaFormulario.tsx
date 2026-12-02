import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { Check, X } from 'lucide-react'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { CampoSugestao } from './CampoSugestao'
import type { Coluna, Valores } from './tipos'

interface Props {
  colunas: Coluna[]
  numero: number          // posição da linha na lista (1, 2, 3…)
  inicial: Valores
  exibir?: Valores        // texto das colunas "somenteNovo" quando está editando
  edicao?: boolean
  aoSalvar: (valores: Valores) => Promise<void>
  aoCancelar: () => void
}

// Celular/tablet: campo grande. Computador (lg:): campo compacto, com texto centralizado
const estiloCampo =
  'w-full rounded border border-gray-300 bg-white px-1.5 py-1 text-base font-semibold text-black focus:border-gray-500 focus:outline-none lg:py-0.5 lg:text-center lg:text-xs'

export function LinhaFormulario({ colunas, numero, inicial, exibir, edicao = false, aoSalvar, aoCancelar }: Props) {
  const desktop = useMediaQuery('(min-width: 1024px)')
  const linha = useRef<HTMLTableRowElement>(null)
  const [valores, setValores] = useState<Valores>(inicial)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  // No computador o cursor já cai no primeiro campo. No celular não abrimos o teclado sozinho.
  useEffect(() => {
    if (desktop) linha.current?.querySelector<HTMLElement>('input, select')?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // No celular o formulário ocupa a tela toda: trava a rolagem da página por trás
  useEffect(() => {
    if (desktop) return
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = antes }
  }, [desktop])

  const alterar = (chave: string, valor: string) => setValores((v) => ({ ...v, [chave]: valor }))

  async function salvar() {
    setErro('')
    setSalvando(true)
    try {
      await aoSalvar(valores) // em caso de sucesso, a tabela fecha este formulário
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro inesperado.')
      setSalvando(false)
    }
  }

  function aoTeclar(e: KeyboardEvent<HTMLElement>) {
    if ((e.target as HTMLElement).tagName === 'BUTTON') return
    if (e.key === 'Enter') { e.preventDefault(); void salvar() }
    if (e.key === 'Escape') aoCancelar()
  }

  function campo(c: Coluna) {
    if (edicao && c.somenteNovo) {
      return <span className="block truncate px-1.5 py-0.5 text-center font-semibold text-gray-600">{exibir?.[c.chave] || '—'}</span>
    }
    if (c.tipo === 'select') {
      return (
        <select aria-label={c.rotulo} className={estiloCampo} value={valores[c.chave] ?? ''} onChange={(e) => alterar(c.chave, e.target.value)}>
          <option value="">Selecione</option>
          {c.opcoes?.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
        </select>
      )
    }
    if (c.sugerir || c.fixas) {
      return (
        <CampoSugestao
          rotulo={c.rotulo}
          valor={valores[c.chave] ?? ''}
          aoMudar={(v) => alterar(c.chave, v)}
          sugerir={c.sugerir}
          fixas={c.fixas}
          decimal={c.decimal}
          abrirAoFocar={!!c.sugerir}
          classe={estiloCampo}
        />
      )
    }
    return (
      <input
        aria-label={c.rotulo}
        className={estiloCampo}
        type={c.tipo ?? 'text'}
        step={c.tipo === 'number' ? 'any' : undefined}
        min={c.tipo === 'number' ? 0 : undefined}
        maxLength={c.maxLength}
        value={valores[c.chave] ?? ''}
        onChange={(e) => alterar(c.chave, e.target.value)}
      />
    )
  }

  // ------------------------------------------------ celular e tablet: tela cheia, campos um abaixo do outro
  if (!desktop) {
    return createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-label={edicao ? 'Editar registro' : 'Novo registro'}
        onKeyDown={aoTeclar}
        className="fixed inset-0 z-40 flex flex-col bg-white text-black"
      >
        <div className="flex items-center justify-between bg-[#4dff00] px-4 py-3">
          <h2 className="text-lg font-semibold">{edicao ? 'Editar' : 'Novo'} registro {numero}</h2>
          <button type="button" aria-label="Cancelar" onClick={aoCancelar} className="rounded p-1 hover:bg-black/10">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="mx-auto max-w-xl space-y-3">
            {colunas.map((c) => (
              <label key={c.chave} className="block text-sm">
                <span className="mb-1 block font-medium">{c.rotulo}</span>
                {campo(c)}
              </label>
            ))}
            {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}
          </div>
        </div>

        <div className="border-t border-gray-300 bg-white p-3">
          <div className="mx-auto flex max-w-xl gap-2">
            <button type="button" onClick={salvar} disabled={salvando}
              className="flex flex-1 items-center justify-center gap-1.5 rounded bg-green-600 py-2.5 font-medium text-white hover:bg-green-700 disabled:opacity-50">
              <Check size={20} /> Salvar
            </button>
            <button type="button" onClick={aoCancelar}
              className="flex flex-1 items-center justify-center gap-1.5 rounded bg-red-600 py-2.5 font-medium text-white hover:bg-red-700">
              <X size={20} /> Cancelar
            </button>
          </div>
        </div>
      </div>,
      document.body,
    )
  }

  // ------------------------------------------------ computador: campos lado a lado, na própria linha
  return (
    <>
      <tr ref={linha} onKeyDown={aoTeclar} className="border-b border-gray-300 bg-gray-50 text-black">
        <td className="border-r border-gray-300 px-1 py-0.5 text-center align-middle font-semibold text-black">{numero}</td>
        {colunas.map((c) => (
          <td key={c.chave} className={`col-${c.chave} border-r border-gray-300 p-0.5 align-middle`}>{campo(c)}</td>
        ))}
        <td className="bg-white p-0.5 align-middle">
          <div className="flex justify-center gap-1">
            <button type="button" aria-label="Salvar" title="Salvar (Enter)" onClick={salvar} disabled={salvando}
              className="grid h-6 w-6 place-items-center rounded-sm bg-green-600 text-white hover:bg-green-700 disabled:opacity-50">
              <Check size={16} />
            </button>
            <button type="button" aria-label="Cancelar" title="Cancelar (Esc)" onClick={aoCancelar}
              className="grid h-6 w-6 place-items-center rounded-sm bg-red-600 text-white hover:bg-red-700">
              <X size={16} />
            </button>
          </div>
        </td>
      </tr>
      {erro && (
        <tr className="border-b border-gray-300">
          <td colSpan={colunas.length + 2} role="alert" className="px-2 py-1 text-xs text-red-700">{erro}</td>
        </tr>
      )}
    </>
  )
}