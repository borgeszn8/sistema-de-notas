/*
 * calculos.js — as regras de nota.
 * ------------------------------------------------------------------
 * Só funções "puras": recebem valores e devolvem valores. Não leem o
 * localStorage e não mexem na tela. Isso deixa as regras fáceis de
 * testar e de levar para o back-end depois.
 *
 * Nesta etapa estão só as funções das configurações. Os cálculos de
 * avaliações (conquistado, em aberto, situação) chegam na etapa 3.
 * ------------------------------------------------------------------
 */

import { formatarNumero } from './formato.js';

// Por que arredondar? Teste no console do navegador:
//   0.1 + 0.2   ->   0.30000000000000004
// O computador guarda números em binário, e alguns decimais não têm
// representação exata. Arredondando para 2 casas, 8.5 + 7.25 dá
// sempre 15.75, sem "sujeira" no fim.
export function arredondar(valor) {
  return Math.round(valor * 100) / 100;
}

export function somar(valores) {
  return arredondar(valores.reduce((soma, valor) => soma + valor, 0));
}

export function ehNumero(valor) {
  return typeof valor === 'number' && Number.isFinite(valor);
}

// Total do ano = soma dos totais dos períodos (30 + 30 + 40 = 100)
export function totalDoAno(regras) {
  return somar(regras.periodos.map((periodo) => periodo.total));
}

// Pontos extras (tipo 'extra'): bônus que a escola dá além do total,
// como "Pontos Extras Gincana". Eles NÃO contam no limite do período
// (não ocupam espaço dos 30/40), mas a nota deles soma no conquistado.
export function ehExtra(avaliacao) {
  return avaliacao.tipo === 'extra';
}

// Soma dos valores máximos: Prova 1 (10) + Trabalho (5) = 15
// (pontos extras ficam de fora)
export function pontosDistribuidos(avaliacoes) {
  return somar(avaliacoes.filter((av) => !ehExtra(av)).map((av) => av.valorMaximo));
}

// Confere se as regras fazem sentido. Devolve uma LISTA de erros
// (vazia = tudo certo), para mostrar todos os problemas de uma vez.
export function validarRegras(regras) {
  const erros = [];

  if (regras.periodos.length === 0) {
    erros.push('É preciso ter pelo menos um período.');
  }

  regras.periodos.forEach((periodo, posicao) => {
    const rotulo = periodo.nome || `${posicao + 1}º período`;

    if (!periodo.nome) erros.push(`O ${posicao + 1}º período está sem nome.`);

    if (!ehNumero(periodo.total) || periodo.total <= 0) {
      erros.push(`${rotulo}: o total precisa ser um número maior que zero.`);
    }

    if (!ehNumero(periodo.media) || periodo.media < 0) {
      erros.push(`${rotulo}: a média precisa ser um número (zero ou mais).`);
    } else if (ehNumero(periodo.total) && periodo.media > periodo.total) {
      erros.push(
        `${rotulo}: a média (${formatarNumero(periodo.media)}) não pode ser maior ` +
        `que o total (${formatarNumero(periodo.total)}).`
      );
    }
  });

  const totais = regras.periodos.map((periodo) => periodo.total);
  if (!ehNumero(regras.mediaAno) || regras.mediaAno < 0) {
    erros.push('A média do ano precisa ser um número (zero ou mais).');
  } else if (totais.every(ehNumero) && regras.mediaAno > somar(totais)) {
    erros.push(
      `A média do ano (${formatarNumero(regras.mediaAno)}) não pode ser maior ` +
      `que o total do ano (${formatarNumero(somar(totais))}).`
    );
  }

  return erros;
}

/* ==================================================================
 * ETAPA 3 — Resumo de uma matéria (no período e no ano)
 * ==================================================================
 *
 * Exemplo (Matemática, 1º trimestre, total 30, média 18):
 *   Prova 1  vale 10, nota 8
 *   Trabalho vale  5, nota 4,5
 *   Prova 2  vale 10, sem nota
 *
 *   distribuidos    = 10 + 5 + 10        = 25
 *   naoDistribuidos = 30 - 25            = 5
 *   conquistados    = 8 + 4,5            = 12,5
 *   corrigidos      = 10 + 5             = 15  (só as que têm nota)
 *   emAberto        = 30 - 15            = 15
 *   faltaParaMedia  = 18 - 12,5          = 5,5
 *   percentual      = 5,5 / 15           = 36,7%  -> "Atenção"
 */

// As situações possíveis. "ordem" diz quem é mais crítico (0 = mais).
export const SITUACOES = {
  naoAlcanca: { cor: 'cinza', ordem: 0 },
  risco: { rotulo: 'Em risco', cor: 'vermelho', ordem: 1 },
  atencao: { rotulo: 'Atenção', cor: 'amarelo', ordem: 2 },
  semNotas: { rotulo: 'Sem notas ainda', cor: 'neutro', ordem: 3 },
  garantida: { rotulo: 'Média garantida', cor: 'verde', ordem: 4 },
};

// escopo: 'trimestre', 'bimestre', 'semestre' ou 'ano'
export function rotuloSituacao(situacao, escopo) {
  if (situacao === 'naoAlcanca') return `Não alcança mais no ${escopo}`;
  return SITUACOES[situacao].rotulo;
}

function temNota(avaliacao) {
  return avaliacao.nota !== null && avaliacao.nota !== undefined;
}

// Decide a situação. A ORDEM dos "if" importa: cada um só é testado
// se os de cima não deram certo.
export function calcularSituacao({ total, media, conquistados, corrigidos, emAberto, faltaParaMedia }) {
  if (conquistados >= media) return 'garantida';
  if (corrigidos === 0) return 'semNotas';
  if (faltaParaMedia > emAberto) return 'naoAlcanca';

  // O limite do amarelo acompanha a regra: média ÷ total.
  // Com 18 de 30, 24 de 40 ou 60 de 100, o limite é 60%.
  const limiteAtencao = media / total;
  const percentual = faltaParaMedia / emAberto;
  // 0.000001 de folga por causa dos decimais do computador (0.1 + 0.2...)
  return percentual <= limiteAtencao + 0.000001 ? 'atencao' : 'risco';
}

// O coração do sistema: recebe as avaliações e as regras (total e
// média) e devolve todos os números que a tela precisa.
export function resumirAvaliacoes(avaliacoes, { total, media }) {
  const normais = avaliacoes.filter((av) => !ehExtra(av));
  const comNota = normais.filter(temNota);
  const extrasComNota = avaliacoes.filter((av) => ehExtra(av) && temNota(av));

  const somaDasNotas = somar([...comNota, ...extrasComNota].map((av) => av.nota));

  return completarResumo({
    total,
    media,
    distribuidos: pontosDistribuidos(avaliacoes),
    // Com pontos extras, a soma pode passar do total, mas a escola
    // limita: 32,5 num trimestre de 30 vira 30.
    conquistados: Math.min(total, somaDasNotas),
    corrigidos: somar(comNota.map((av) => av.valorMaximo)),
  });
}

// A partir de 5 números básicos, calcula o resto e a situação
function completarResumo({ total, media, distribuidos, conquistados, corrigidos }) {
  const naoDistribuidos = arredondar(total - distribuidos);
  const emAberto = arredondar(total - corrigidos);
  // Math.max(0, ...) para não mostrar "falta -3" quando já passou
  const faltaParaMedia = Math.max(0, arredondar(media - conquistados));

  let percentualNecessario = 0;
  if (faltaParaMedia > 0) {
    // emAberto 0 com falta > 0 = impossível alcançar (null)
    percentualNecessario = emAberto > 0 ? faltaParaMedia / emAberto : null;
  }

  // Aproveitamento: quanto você acertou do que já foi corrigido
  const aproveitamento = corrigidos > 0 ? conquistados / corrigidos : null;

  const numeros = {
    total, media, distribuidos, naoDistribuidos, conquistados,
    corrigidos, emAberto, faltaParaMedia, percentualNecessario, aproveitamento,
  };
  return { ...numeros, situacao: calcularSituacao(numeros) };
}

// Resumo de uma matéria em UM período
export function resumoDoPeriodo(ano, idPeriodo, idMateria) {
  const periodo = ano.regras.periodos.find((item) => item.id === idPeriodo);
  const avaliacoes = ano.lancamentos[idPeriodo]?.[idMateria]?.avaliacoes ?? [];
  return resumirAvaliacoes(avaliacoes, periodo);
}

// Resumo de uma matéria no ANO inteiro. A conta é a mesma, só que
// somando os números de cada período, com o total e a média do ano.
// Exemplo: 1º tri 15 + 2º tri 16 = 31 conquistados, 60 corrigidos
// -> em aberto 100 - 60 = 40, falta 29 -> 72,5%.
// (Somamos período por período para respeitar o limite de cada um:
// 32,5 num trimestre de 30 entra no ano como 30.)
export function resumoDoAno(ano, idMateria) {
  const periodos = ano.regras.periodos.map((periodo) => resumoDoPeriodo(ano, periodo.id, idMateria));
  const somarCampo = (campo) => somar(periodos.map((resumo) => resumo[campo]));

  return completarResumo({
    total: totalDoAno(ano.regras),
    media: ano.regras.mediaAno,
    distribuidos: somarCampo('distribuidos'),
    conquistados: somarCampo('conquistados'),
    corrigidos: somarCampo('corrigidos'),
  });
}

/* ------------------- Validação de uma avaliação ------------------- */

// outras: as OUTRAS avaliações da matéria no período (sem a que está
// sendo editada). Devolve a lista de erros (vazia = pode salvar).
export function validarAvaliacao(avaliacao, periodo, outras) {
  const erros = [];

  if (!avaliacao.nome) erros.push('Dê um nome para a avaliação (ex.: Prova 1).');

  const valor = avaliacao.valorMaximo;
  if (!ehNumero(valor) || valor <= 0) {
    erros.push('O valor máximo precisa ser um número maior que zero.');
  } else if (!ehExtra(avaliacao)) { // pontos extras não ocupam espaço no total
    const cabem = arredondar(periodo.total - pontosDistribuidos(outras));
    if (valor > cabem) {
      erros.push(
        cabem > 0
          ? `Só cabem mais ${formatarNumero(cabem)} pontos no ${periodo.nome}.`
          : `Todos os ${formatarNumero(periodo.total)} pontos do ${periodo.nome} já foram distribuídos.`
      );
    }
  }

  const nota = avaliacao.nota;
  if (nota !== null) {
    if (!ehNumero(nota) || nota < 0) {
      erros.push('A nota precisa ser um número (ou fique vazia se ainda não saiu).');
    } else if (ehNumero(valor) && nota > valor) {
      erros.push(`A nota (${formatarNumero(nota)}) não pode ser maior que o valor máximo (${formatarNumero(valor)}).`);
    }
  }

  return erros;
}

/* ==================================================================
 * ETAPA 4 — Painel
 * ================================================================== */

export const ESCOPO_ANO = 'ano';

// escopo: o id de um período ("p1", "p2"...) ou 'ano'
export function resumoNoEscopo(ano, idMateria, escopo) {
  return escopo === ESCOPO_ANO
    ? resumoDoAno(ano, idMateria)
    : resumoDoPeriodo(ano, escopo, idMateria);
}

// O período "de agora": o último que já tem alguma avaliação lançada.
// Se nenhum tiver, o primeiro.
export function periodoAtual(ano) {
  const comAvaliacoes = ano.regras.periodos.filter((periodo) =>
    Object.values(ano.lancamentos[periodo.id] ?? {}).some(
      (lancamento) => lancamento.avaliacoes.length > 0
    )
  );
  return (comAvaliacoes.at(-1) ?? ano.regras.periodos[0]).id;
}

// Quão longe está da média, para desempatar dentro da mesma situação
function gravidade(resumo) {
  if (resumo.situacao === 'naoAlcanca') return resumo.faltaParaMedia - resumo.emAberto;
  return resumo.percentualNecessario ?? 0;
}

// Ordena da mais crítica para a menos crítica:
//   1º "Não alcança mais" (quem está mais longe primeiro)
//   2º "Em risco" e 3º "Atenção" (maior % necessário primeiro)
//   4º "Sem notas ainda" e 5º "Média garantida" (ordem alfabética)
// itens: [{ materia, resumo }, ...]
export function ordenarPorCriticidade(itens) {
  return [...itens].sort((a, b) => {
    const porSituacao = SITUACOES[a.resumo.situacao].ordem - SITUACOES[b.resumo.situacao].ordem;
    if (porSituacao !== 0) return porSituacao;

    const porGravidade = gravidade(b.resumo) - gravidade(a.resumo);
    if (porGravidade !== 0) return porGravidade;

    return a.materia.nome.localeCompare(b.materia.nome, 'pt-BR');
  });
}

/* ==================================================================
 * ETAPA 5 — Boletim e histórico
 * ================================================================== */

// Média de uma lista, ignorando os que não são número. [] -> null
export function mediaSimples(valores) {
  const numeros = valores.filter(ehNumero);
  if (numeros.length === 0) return null;
  return arredondar(numeros.reduce((soma, valor) => soma + valor, 0) / numeros.length);
}

// Tem alguma nota lançada? (para mostrar "–" em vez de "0,00")
export function temNotas(resumo) {
  return resumo.corrigidos > 0;
}
