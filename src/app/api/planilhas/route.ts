import { estaLogado } from '@/lib/painel'
import { PlanilhaInvalida, TAMANHO_MAXIMO, salvarPlanilha, validarNome, validarPerguntas } from '@/lib/planilhas'

const erro = (mensagem: string, status: number) => Response.json({ erro: mensagem }, { status })

export async function POST(request: Request) {
  if (request.headers.get('Sec-Fetch-Site') === 'cross-site') return erro('Adicione a planilha pelo portal.', 403)
  if (!(await estaLogado())) return erro('Entre no painel para adicionar uma planilha.', 401)
  if (Number(request.headers.get('content-length') ?? 0) > TAMANHO_MAXIMO * 2) {
    return erro('Essa planilha é grande demais. Anexe uma menor.', 413)
  }
  try {
    const form = await request.formData().catch(() => null)
    const arquivo = form?.get('arquivo')
    if (!form || !(arquivo instanceof File)) return erro('Anexe a planilha.', 400)

    let bruto: unknown
    try {
      bruto = JSON.parse(String(form.get('perguntas')))
    } catch {
      return erro('As perguntas dessa planilha são inválidas.', 400)
    }
    const slug = await salvarPlanilha(validarNome(form.get('nome')), validarPerguntas(bruto), arquivo)
    return Response.json({ slug }, { status: 201 })
  } catch (e) {
    if (e instanceof PlanilhaInvalida) return erro(e.message, 400)
    console.error('não foi possível salvar a planilha', e)
    return erro('Não consegui salvar a planilha agora. Tente de novo.', 500)
  }
}
