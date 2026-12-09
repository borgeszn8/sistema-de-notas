/*
 * avaliacoes.js — adicionar, editar e excluir avaliações.
 *
 * Mesmo padrão do anos.js: carregar -> conferir -> alterar -> salvar.
 * As contas e as validações de números ficam no calculos.js.
 */

import { salvarDados } from './storage.js';
import { carregarDados, buscarAno, avaliacoesDe } from './anos.js';
import { validarAvaliacao } from './calculos.js';
import { gerarId, limparTexto } from './util.js';
import { TIPOS_AVALIACAO } from './padroes.js';

const TAMANHO_MAXIMO_NOME = 60;
const TAMANHO_MAXIMO_OBSERVACAO = 300;

function buscarPeriodo(ano, idPeriodo) {
  const periodo = ano.regras.periodos.find((item) => item.id === idPeriodo);
  if (!periodo) throw new Error('Período não encontrado.');
  return periodo;
}

function conferirMateria(ano, idMateria) {
  if (!ano.materias.some((materia) => materia.id === idMateria)) {
    throw new Error('Matéria não encontrada.');
  }
}

// Devolve a lista de avaliações daquela matéria no período, criando
// os objetos que faltarem no caminho (lancamentos -> período -> matéria)
function listaDoLancamento(ano, idPeriodo, idMateria) {
  ano.lancamentos[idPeriodo] ??= {};
  ano.lancamentos[idPeriodo][idMateria] ??= { avaliacoes: [] };
  return ano.lancamentos[idPeriodo][idMateria].avaliacoes;
}

// Limpa os campos e confere tudo. Se tiver erro, "throw".
function prepararAvaliacao(campos, periodo, outras) {
  const avaliacao = {
    nome: limparTexto(campos.nome).slice(0, TAMANHO_MAXIMO_NOME),
    tipo: TIPOS_AVALIACAO[campos.tipo] ? campos.tipo : 'outro',
    valorMaximo: campos.valorMaximo,
    nota: campos.nota,
    // A data vem do <input type="date"> no formato "2026-03-15" (ou vazia)
    data: /^\d{4}-\d{2}-\d{2}$/.test(campos.data ?? '') ? campos.data : null,
    observacao: String(campos.observacao ?? '').trim().slice(0, TAMANHO_MAXIMO_OBSERVACAO),
  };

  const erros = validarAvaliacao(avaliacao, periodo, outras);
  if (erros.length > 0) throw new Error(erros.join('\n'));
  return avaliacao;
}

export async function adicionarAvaliacao(idPerfil, { idAno, idPeriodo, idMateria }, campos) {
  const dados = await carregarDados(idPerfil);
  const ano = buscarAno(dados, idAno);
  const periodo = buscarPeriodo(ano, idPeriodo);
  conferirMateria(ano, idMateria);

  const outras = avaliacoesDe(ano, idPeriodo, idMateria);
  const avaliacao = { id: gerarId('av_'), ...prepararAvaliacao(campos, periodo, outras) };

  listaDoLancamento(ano, idPeriodo, idMateria).push(avaliacao);
  await salvarDados(idPerfil, dados);
  return avaliacao;
}

export async function editarAvaliacao(idPerfil, { idAno, idPeriodo, idMateria }, idAvaliacao, campos) {
  const dados = await carregarDados(idPerfil);
  const ano = buscarAno(dados, idAno);
  const periodo = buscarPeriodo(ano, idPeriodo);

  const lista = listaDoLancamento(ano, idPeriodo, idMateria);
  const posicao = lista.findIndex((item) => item.id === idAvaliacao);
  if (posicao === -1) throw new Error('Avaliação não encontrada.');

  // Na conta do "cabe ou não cabe", a própria avaliação não entra
  const outras = lista.filter((item) => item.id !== idAvaliacao);
  lista[posicao] = { id: idAvaliacao, ...prepararAvaliacao(campos, periodo, outras) };

  await salvarDados(idPerfil, dados);
  return lista[posicao];
}

export async function excluirAvaliacao(idPerfil, { idAno, idPeriodo, idMateria }, idAvaliacao) {
  const dados = await carregarDados(idPerfil);
  const ano = buscarAno(dados, idAno);

  const lancamento = ano.lancamentos[idPeriodo]?.[idMateria];
  if (!lancamento) return;
  lancamento.avaliacoes = lancamento.avaliacoes.filter((item) => item.id !== idAvaliacao);

  await salvarDados(idPerfil, dados);
}
