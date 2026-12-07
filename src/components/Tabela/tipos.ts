export interface Coluna {
  chave: string
  rotulo: string
  tipo?: 'text' | 'number' | 'date' | 'time' | 'select'
  opcoes?: { valor: string; rotulo: string }[]
  sugerir?: (termo: string) => Promise<string[]> // busca no banco, com atraso após parar de digitar
  fixas?: string[]                                // opções sempre oferecidas, ex.: "Não informado."
  decimal?: boolean                               // teclado numérico no celular (campo de texto)
  largura?: string
  maxLength?: number
  inicial?: string
  somenteNovo?: boolean // só preenche ao criar; depois de salvo, não edita
}

export type Valores = Record<string, string>
export type Status = 'COMPLETO' | 'PENDENTE'
export type Entidade = 'usuario' | 'viatura' | 'local' | 'deslocamento'

export interface Linha {
  id: string
  valores: Valores   // valores brutos, usados para preencher os campos na edição
  exibir: Valores    // texto mostrado na tabela
  protegida?: boolean // sem lápis nem exclusão (ex.: o admin)
  status?: Status     // define a cor da linha (verde = completo, vermelho = pendente)
}

export interface Dados {
  linhas: Linha[]
  colunas?: Coluna[] // opcional: colunas com listas atualizadas (ex.: viaturas)
}