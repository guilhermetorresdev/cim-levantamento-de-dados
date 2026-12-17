import { COOKIE } from '@/lib/painel'

export function POST() {
  return new Response(null, {
    status: 303,
    headers: { Location: '/painel', 'Set-Cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict` },
  })
}
