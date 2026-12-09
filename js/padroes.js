/*
 * padroes.js
 * ------------------------------------------------------------------
 * Valores iniciais. É o ÚNICO lugar do código onde aparecem números
 * como 30, 18, 40, 24 e 60.
 *
 * Eles são só o ponto de partida: cada perfil recebe uma CÓPIA e
 * pode mudar a sua na tela de configurações. Os cálculos sempre leem
 * da configuração do perfil (ou do ano), nunca daqui.
 * ------------------------------------------------------------------
 */

// Sugestões que aparecem ao escolher o tipo de período.
// Depois de escolher, a pessoa pode mudar cada valor.
export const TIPOS_PERIODO = {
  trimestre: { rotulo: 'Trimestres (3)', nome: 'trimestre', totais: [30, 30, 40], medias: [18, 18, 24] },
  bimestre: { rotulo: 'Bimestres (4)', nome: 'bimestre', totais: [25, 25, 25, 25], medias: [15, 15, 15, 15] },
  semestre: { rotulo: 'Semestres (2)', nome: 'semestre', totais: [50, 50], medias: [30, 30] },
};

export const MEDIA_ANO_PADRAO = 60;

// "trimestre" -> [{ nome: '1º trimestre', total: 30, media: 18 }, ...]
export function criarPeriodosPadrao(tipo) {
  const modelo = TIPOS_PERIODO[tipo];
  return modelo.totais.map((total, posicao) => ({
    nome: `${posicao + 1}º ${modelo.nome}`,
    total,
    media: modelo.medias[posicao],
  }));
}

// É uma função (e não uma constante) para devolver um objeto NOVO
// a cada chamada. Se fosse um objeto compartilhado, mudar a
// configuração de um perfil mudaria a de todos.
export function criarConfiguracoesPadrao() {
  return {
    tipoPeriodo: 'trimestre',
    periodos: criarPeriodosPadrao('trimestre'),
    mediaAno: MEDIA_ANO_PADRAO,
  };
}

// Cores dos avatares dos perfis (escuras o bastante para letra branca)
export const CORES_PERFIL = [
  '#3056d3', '#c2410c', '#15803d', '#7c3aed',
  '#be185d', '#0e7490', '#a16207', '#4b5563',
];

// Cores sugeridas para matérias novas (dá para trocar no formulário)
export const CORES_MATERIA = [
  '#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#a855f7', '#06b6d4',
  '#ec4899', '#84cc16', '#f97316', '#14b8a6', '#6366f1', '#78716c',
];

// Tipos de avaliação: o valor salvo (à esquerda) e o que aparece na tela
export const TIPOS_AVALIACAO = {
  prova: 'Prova',
  trabalho: 'Trabalho',
  seminario: 'Seminário',
  lista: 'Lista de exercícios',
  participacao: 'Participação',
  outro: 'Outro',
  extra: 'Pontos extras (não contam no limite)',
};
