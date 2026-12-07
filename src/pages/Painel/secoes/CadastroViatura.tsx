import { TabelaCadastro } from '../../../components/Tabela/TabelaCadastro'
import type { Coluna, Valores } from '../../../components/Tabela/tipos'
import { atualizarViatura, criarViatura, desativarViatura, listarViaturasCadastro } from '../../../services/cadastros.service'

const colunas: Coluna[] = [
  { chave: 'prefixo', rotulo: 'Prefixo', maxLength: 5 },
  { chave: 'modelo', rotulo: 'Modelo' },
  { chave: 'km', rotulo: 'KM próxima revisão', tipo: 'number' },
]

function converter(v: Valores) {
  if (!/^\d{5}$/.test(v.prefixo.trim())) throw new Error('O prefixo deve ter exatamente 5 dígitos.')
  if (!v.modelo.trim()) throw new Error('Informe o modelo.')
  return {
    prefixo: v.prefixo.trim(),
    modelo: v.modelo.trim(),
    km_proxima_revisao: v.km === '' ? null : Number(v.km),
  }
}

export function CadastroViatura() {
  return (
    <TabelaCadastro
      titulo="Cadastrar viatura"
      entidade="viatura"
      colunas={colunas}
      carregar={async () => ({ linhas: await listarViaturasCadastro() })}
      criar={(v) => criarViatura(converter(v))}
      atualizar={(id, v) => atualizarViatura(id, converter(v))}
      excluir={(id) => desativarViatura(id)}
      descreverLinha={(l) => `a viatura ${l.valores.prefixo}`}
    />
  )
}