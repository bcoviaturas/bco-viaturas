// Data de hoje no fuso de Brasília, no formato do input type="date" (AAAA-MM-DD)
export const hoje = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })

// AAAA-MM-DD -> DD/MM/AAAA
export const formatarData = (d: string) => d.split('-').reverse().join('/')

// Data e hora completas de Brasília: DD/MM/AAAA HH:MM:SS
export const formatarDataHora = (iso: string) =>
  new Date(iso)
    .toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hourCycle: 'h23',
    })
    .replace(',', '')