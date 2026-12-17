import type { Campo, Pergunta, Secretaria } from './tipos'

/** Transcrição de "CIM · Levantamento de dados da Secretaria de Esportes", de 30/11/2026. */

const CAMPOS_SEM_DADO: readonly Campo[] = [
  { id: 'sistema', rotulo: 'Onde está? (nome do sistema, arquivo ou planilha)', tipo: 'texto' },
  { id: 'setor', rotulo: 'Qual setor cuida disso?', tipo: 'texto' },
  { id: 'contato', rotulo: 'Com quem a gente fala? (nome, e-mail, telefone)', tipo: 'texto' },
  {
    id: 'periodicidade',
    rotulo: 'De quanto em quanto tempo é atualizado?',
    tipo: 'lista',
    opcoes: ['Diária', 'Semanal', 'Mensal', 'Trimestral', 'Semestral', 'Anual', 'Eventual', 'Não sei'],
  },
  { id: 'desde', rotulo: 'Existe desde que ano?', tipo: 'texto' },
  { id: 'sensivel', rotulo: 'Tem dado pessoal sensível?', tipo: 'lista', opcoes: ['Sim', 'Não', 'Não sei'] },
  { id: 'observacoes', rotulo: 'Quer contar mais alguma coisa? Tem algum problema?', tipo: 'texto-longo' },
]

function semDado(id: string, tema: string, dado: string, detalhe: string): Pergunta {
  return {
    id,
    tema,
    dado,
    pergunta: 'A Secretaria de Esportes tem esse dado?',
    contexto: detalhe,
    opcoes: ['Sim', 'Parcial', 'Não', 'Não sei'],
    campos: CAMPOS_SEM_DADO,
    detalharSe: ['Sim', 'Parcial'],
  }
}

const FONTE = ['Sim, está correta', 'Não, a fonte certa é outra', 'Há fonte mais atualizada', 'Não sei'] as const

export const ESPORTES: Secretaria = {
  slug: 'esportes',
  nome: 'Secretaria de Esportes',
  perguntas: [
    semDado('ES-01', 'Resultados', 'Medalhistas e premiações em competições oficiais',
      'A Secretaria registra as medalhas e premiações de atletas do município? Onde?'),
    semDado('ES-02', 'Série histórica', 'Atendimentos e turmas de exercícios anteriores',
      'Existem os números de atendidos e de turmas de 2023 a 2025? Em qual arquivo?'),
    semDado('ES-03', 'Atendimento', 'Pessoas atendidas pelo programa (o cadastro de participantes do sistema está vazio)',
      'O cadastro de participantes é feito em outro lugar? Pode ser lançado no sistema do programa?'),
    semDado('ES-04', 'Oferta', 'Turmas em funcionamento por núcleo e modalidade, com horário',
      'Há grade de turmas por núcleo? Quem mantém?'),
    semDado('ES-05', 'Frequência', 'Frequência e evasão de alunos (presenças não lançadas)',
      'A presença é registrada? Em papel, planilha ou sistema?'),
    semDado('ES-06', 'Competições', 'Competições, inscrições e resultados',
      'O calendário de competições e os resultados são registrados? Onde?'),
    semDado('ES-07', 'Custo', 'Custo do programa e execução do planejamento orçamentário',
      'Qual o custo anual do programa e onde está o planejamento? Ele pode ser separado no orçamento?'),
    {
      id: 'I-01',
      tema: 'Indicador que já está no CIM',
      dado: 'Rede do Viva o Esporte',
      pergunta: 'A fonte desse número está correta?',
      contexto:
        'Hoje mostramos que o Viva o Esporte tem 8 núcleos e oferece 17 esportes. Ainda não temos o número de pessoas atendidas. Esses números vêm do sistema do Viva o Esporte.',
      opcoes: FONTE,
      detalharSe: FONTE,
      campos: [
        { id: 'mais-atualizado', rotulo: 'Existe dado mais atualizado? Onde?', tipo: 'texto' },
        { id: 'setor', rotulo: 'Qual setor cuida disso?', tipo: 'texto' },
        { id: 'contato', rotulo: 'Com quem a gente fala? (nome, e-mail, telefone)', tipo: 'texto' },
        { id: 'observacoes', rotulo: 'Quer contar mais alguma coisa?', tipo: 'texto-longo' },
      ],
    },
  ],
}
