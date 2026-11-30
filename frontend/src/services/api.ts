import { supabase } from './supabase'

export async function chamarApi<T = unknown>(caminho: string, corpo: unknown): Promise<T> {
  const { data } = await supabase.auth.getSession()
  const resposta = await fetch(caminho, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.session?.access_token ?? ''}`,
    },
    body: JSON.stringify(corpo),
  })
  const json = (await resposta.json().catch(() => null)) as { erro?: string } | null
  if (!resposta.ok) throw new Error(json?.erro ?? 'Erro no servidor. O backend está rodando?')
  return json as T
}