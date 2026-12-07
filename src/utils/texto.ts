export const NAO_INFORMADO = 'Não informado.'

export const semAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')

// Aceita "Não informado", "nao informado.", etc.
export const ehNaoInformado = (s: string) =>
  semAcento(s).trim().replace(/\.$/, '').toLowerCase() === 'nao informado'