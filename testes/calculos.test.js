/*
 * testes/calculos.test.js — testes automáticos dos cálculos.
 *
 * Um teste é: montar uma situação, rodar a função e CONFERIR se o
 * resultado é o esperado. Se alguém mudar o calculos.js e quebrar
 * uma conta, esta página fica vermelha na hora.
 */

import {
  resumirAvaliacoes, resumoDoAno, validarAvaliacao, totalDoAno, ordenarPorCriticidade,
} from '../js/calculos.js';
import { lerBackup } from '../js/backup.js';

const resultados = document.getElementById('resultados');
const placar = document.getElementById('placar');
let passaram = 0;
let falharam = 0;

// Confere se dois valores são iguais (com folga para decimais)
function igual(obtido, esperado, descricao) {
  const ok = typeof esperado === 'number'
    ? Math.abs(obtido - esperado) < 0.001
    : obtido === esperado;
  if (!ok) throw new Error(`${descricao}: esperado ${esperado}, veio ${obtido}`);
}

function testar(nome, funcao) {
  const linha = document.createElement('div');
  linha.className = 'teste';
  try {
    funcao();
    linha.innerHTML = '<span class="passou">✔</span> ';
    passaram++;
  } catch (erro) {
    linha.innerHTML = '<span class="falhou">✘</span> ';
    const detalhe = document.createElement('span');
    detalhe.className = 'detalhe';
    detalhe.textContent = erro.message;
    linha.append(detalhe);
    falharam++;
  }
  linha.prepend(nome); // prepend coloca antes; o ícone fica depois do nome
  resultados.append(linha);
}

// Atalho para criar avaliações: av(10, 8) = vale 10, tirou 8
const av = (valorMaximo, nota = null) => ({ valorMaximo, nota });

/* ------------------------- Exemplos do chat ------------------------- */

const TRI_1 = { nome: '1º trimestre', total: 30, media: 18 };
const TRI_2 = { nome: '2º trimestre', total: 30, media: 18 };
const TRI_3 = { nome: '3º trimestre', total: 40, media: 24 };

testar('Exemplo 1 — Matemática, 1º tri: Atenção (36,7%)', () => {
  const r = resumirAvaliacoes([av(10, 8), av(5, 4.5), av(10)], TRI_1);
  igual(r.distribuidos, 25, 'distribuídos');
  igual(r.naoDistribuidos, 5, 'não distribuídos');
  igual(r.conquistados, 12.5, 'conquistados');
  igual(r.corrigidos, 15, 'corrigidos');
  igual(r.emAberto, 15, 'em aberto');
  igual(r.faltaParaMedia, 5.5, 'falta para a média');
  igual(r.percentualNecessario, 0.3667, '% necessário');
  igual(r.aproveitamento, 0.8333, 'aproveitamento');
  igual(r.situacao, 'atencao', 'situação');
});

testar('Exemplo 2 — Física, 3º tri: Em risco (86,7%)', () => {
  const r = resumirAvaliacoes([av(15, 6), av(10, 5), av(15)], TRI_3);
  igual(r.naoDistribuidos, 0, 'não distribuídos');
  igual(r.conquistados, 11, 'conquistados');
  igual(r.emAberto, 15, 'em aberto');
  igual(r.faltaParaMedia, 13, 'falta');
  igual(r.percentualNecessario, 0.8667, '% necessário');
  igual(r.situacao, 'risco', 'situação');
});

// Um "ano" de mentira só com o que a função resumoDoAno precisa
function montarAno(avaliacoesPorPeriodo) {
  const periodos = [TRI_1, TRI_2, TRI_3].map((p, i) => ({ ...p, id: `p${i + 1}` }));
  const lancamentos = {};
  avaliacoesPorPeriodo.forEach((avaliacoes, i) => {
    lancamentos[`p${i + 1}`] = { m1: { avaliacoes } };
  });
  return { regras: { periodos, mediaAno: 60 }, lancamentos };
}

testar('Exemplo 2 — Física no ano: 17 + 19 + 11 = 47, faltam 13 de 15', () => {
  const ano = montarAno([[av(30, 17)], [av(30, 19)], [av(15, 6), av(10, 5), av(15)]]);
  const r = resumoDoAno(ano, 'm1');
  igual(r.conquistados, 47, 'conquistados');
  igual(r.emAberto, 15, 'em aberto');
  igual(r.faltaParaMedia, 13, 'falta');
  igual(r.situacao, 'risco', 'situação');
});

testar('Exemplo 3 — Ano: 15 + 16 = 31, faltam 29 de 40 (72,5%) Em risco', () => {
  const ano = montarAno([[av(30, 15)], [av(30, 16)], []]);
  const r = resumoDoAno(ano, 'm1');
  igual(totalDoAno(ano.regras), 100, 'total do ano');
  igual(r.conquistados, 31, 'conquistados');
  igual(r.emAberto, 40, 'em aberto');
  igual(r.faltaParaMedia, 29, 'falta');
  igual(r.percentualNecessario, 0.725, '% necessário');
  igual(r.situacao, 'risco', 'situação');
});

testar('Exemplo 4 — Química, 2º tri: Não alcança mais; no ano faltam 34 de 40 (85%)', () => {
  const r = resumirAvaliacoes([av(10, 3), av(10, 2), av(10, 1)], TRI_2);
  igual(r.emAberto, 0, 'em aberto');
  igual(r.faltaParaMedia, 12, 'falta');
  igual(r.percentualNecessario, null, '% necessário');
  igual(r.situacao, 'naoAlcanca', 'situação');

  const ano = montarAno([[av(30, 20)], [av(10, 3), av(10, 2), av(10, 1)], []]);
  const rAno = resumoDoAno(ano, 'm1');
  igual(rAno.faltaParaMedia, 34, 'falta no ano');
  igual(rAno.emAberto, 40, 'em aberto no ano');
  igual(rAno.percentualNecessario, 0.85, '% no ano');
});

testar('Exemplo 5 — Português, 1º tri: Média garantida (21 ≥ 18)', () => {
  const r = resumirAvaliacoes([av(15, 12), av(10, 9)], TRI_1);
  igual(r.conquistados, 21, 'conquistados');
  igual(r.faltaParaMedia, 0, 'falta');
  igual(r.situacao, 'garantida', 'situação');
});

/* --------------------------- Casos de borda --------------------------- */

testar('Sem nenhuma nota: "Sem notas ainda" (e não Atenção)', () => {
  igual(resumirAvaliacoes([], TRI_1).situacao, 'semNotas', 'sem avaliações');
  igual(resumirAvaliacoes([av(10)], TRI_1).situacao, 'semNotas', 'avaliação sem nota');
});

testar('Exatamente 60% necessário ainda é Atenção', () => {
  // conquistou 9 de 15 corrigidos; falta 9 dos 15 em aberto = 60%
  const r = resumirAvaliacoes([av(15, 9)], TRI_1);
  igual(r.percentualNecessario, 0.6, '% necessário');
  igual(r.situacao, 'atencao', 'situação');
});

testar('Limite do amarelo acompanha a média (média 15 de 30 = 50%)', () => {
  // falta 15 - 4 = 11 de 20 em aberto = 55% -> acima de 50% = risco
  const r = resumirAvaliacoes([av(10, 4)], { total: 30, media: 15 });
  igual(r.situacao, 'risco', 'situação');
});

testar('Decimais: 0,1 + 0,2 dá 0,3 certinho', () => {
  const r = resumirAvaliacoes([av(1, 0.1), av(1, 0.2)], TRI_1);
  igual(r.conquistados === 0.3, true, 'conquistados exatamente 0.3');
});

testar('Validação: não deixa passar do total do trimestre', () => {
  const erros = validarAvaliacao({ nome: 'Prova 3', valorMaximo: 10, nota: null }, TRI_1, [av(10), av(5), av(10)]);
  igual(erros[0], 'Só cabem mais 5 pontos no 1º trimestre.', 'mensagem');
});

testar('Validação: nota maior que o valor máximo', () => {
  const erros = validarAvaliacao({ nome: 'Prova', valorMaximo: 10, nota: 11 }, TRI_1, []);
  igual(erros.length, 1, 'quantidade de erros');
});

testar('Validação: avaliação certa não tem erros', () => {
  const erros = validarAvaliacao({ nome: 'Prova', valorMaximo: 5, nota: 4.5 }, TRI_1, [av(10), av(10)]);
  igual(erros.length, 0, 'quantidade de erros');
});

/* ------------------------ Etapa 4: ordenação ------------------------ */

testar('Ordem de "Onde preciso de atenção"', () => {
  const item = (nome, avaliacoes) => ({ materia: { nome }, resumo: resumirAvaliacoes(avaliacoes, TRI_1) });
  const ordem = ordenarPorCriticidade([
    item('Verde', [av(30, 20)]),          // 20 >= 18
    item('Sem notas', []),
    item('Amarelo 60%', [av(10, 6)]),     // falta 12 de 20 = 60%
    item('Vermelho 90%', [av(20, 9)]),    // falta 9 de 10 = 90%
    item('Vermelho 70%', [av(10, 4)]),    // falta 14 de 20 = 70%
    item('Cinza longe', [av(30, 5)]),     // falta 13, nada em aberto
    item('Cinza perto', [av(30, 15)]),    // falta 3, nada em aberto
  ]).map((x) => x.materia.nome);
  igual(ordem.join(' > '),
    'Cinza longe > Cinza perto > Vermelho 90% > Vermelho 70% > Amarelo 60% > Sem notas > Verde',
    'ordem');
});



/* ------------------------ Etapa 6: backup ------------------------ */

function backupDeExemplo() {
  const periodos = [TRI_1, TRI_2, TRI_3].map((p, i) => ({ ...p, id: `p${i + 1}` }));
  return {
    formato: 'minhas-notas-backup', versao: 1, tipo: 'perfil', exportadoEm: '2026-12-08T00:00:00.000Z',
    perfis: [{
      perfil: { id: 'u_1', nome: 'Teste', escola: '', cor: '#3056d3' },
      dados: {
        preferencias: { tema: null },
        configuracoes: { tipoPeriodo: 'trimestre', mediaAno: 60, periodos: [TRI_1, TRI_2, TRI_3] },
        anos: [{
          id: 'a_1', ano: 2026, regras: { tipoPeriodo: 'trimestre', mediaAno: 60, periodos },
          materias: [{ id: 'm_1', nome: 'Matemática', cor: '#3b82f6', professor: '' }],
          lancamentos: { p1: { m_1: { avaliacoes: [{ id: 'av_1', nome: 'Prova', valorMaximo: 10, nota: 8 }] } } },
        }],
      },
    }],
  };
}

const lancaErro = (funcao) => {
  try { funcao(); } catch (erro) { return erro.message; }
  return null;
};

testar('Backup: arquivo certo é aceito', () => {
  const lido = lerBackup(JSON.stringify(backupDeExemplo()));
  igual(lido.perfis.length, 1, 'perfis');
});

testar('Backup: texto que não é JSON é recusado', () => {
  igual(lancaErro(() => lerBackup('isso não é json')), 'Este arquivo não é um JSON válido.', 'mensagem');
});

testar('Backup: JSON de outro programa é recusado', () => {
  igual(lancaErro(() => lerBackup('{"nome": "planilha"}')), 'Este arquivo não é um backup do Minhas Notas.', 'mensagem');
});

testar('Backup: nota maior que o valor máximo é recusada', () => {
  const ruim = backupDeExemplo();
  ruim.perfis[0].dados.anos[0].lancamentos.p1.m_1.avaliacoes[0].nota = 50;
  igual(lancaErro(() => lerBackup(JSON.stringify(ruim))) !== null, true, 'deu erro');
});

/* ---------------------------- Pontos extras ---------------------------- */

testar('Pontos extras não ocupam espaço e a nota soma (História 3º tri: 23 de 40)', () => {
  const extra = { valorMaximo: 3, nota: 1.5, tipo: 'extra' };
  const r = resumirAvaliacoes([av(10, 6), av(12, 8.3), av(6, 1.7), av(12, 5.5), extra], TRI_3);
  igual(r.distribuidos, 40, 'distribuídos (sem o extra)');
  igual(r.conquistados, 23, 'conquistados (com o extra)');
  igual(validarAvaliacao({ nome: 'Extra', tipo: 'extra', valorMaximo: 3, nota: 1 }, TRI_3, [av(40)]).length, 0, 'extra cabe mesmo com tudo distribuído');
});

testar('Conquistado não passa do total (Sistemas Lógicos 2º tri: 32,5 vira 30)', () => {
  const r = resumirAvaliacoes([av(10, 10), av(5, 5), av(15, 15), { valorMaximo: 2.5, nota: 2.5, tipo: 'extra' }], TRI_2);
  igual(r.conquistados, 30, 'conquistados');
  igual(r.situacao, 'garantida', 'situação');
});

testar('No ano, cada período entra com o limite dele', () => {
  const ano = montarAno([[av(30, 20)], [av(30, 30), { valorMaximo: 5, nota: 5, tipo: 'extra' }], []]);
  igual(resumoDoAno(ano, 'm1').conquistados, 50, 'conquistados no ano (20 + 30, não 55)');
});

/* ------------------------------- Placar ------------------------------- */
// Fica no FIM do arquivo, depois de todos os testes rodarem.

placar.textContent = falharam === 0
  ? `Todos os ${passaram} testes passaram.`
  : `${falharam} teste(s) falharam, ${passaram} passaram.`;
placar.classList.add(falharam === 0 ? 'mensagem-sucesso' : 'mensagem-erro');
