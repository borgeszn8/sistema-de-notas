/*
 * anos.js
 * ------------------------------------------------------------------
 * Regras dos dados de um perfil: anos letivos, matérias e as regras
 * de nota (o modelo e as de cada ano).
 *
 * Padrão de todas as funções que alteram algo:
 *   1. carregar os dados do perfil (storage.js)
 *   2. conferir se a mudança é permitida (se não for, "throw")
 *   3. alterar o objeto
 *   4. salvar de volta (storage.js)
 * ------------------------------------------------------------------
 */

import { lerDados, salvarDados } from './storage.js';
import { gerarId, limparTexto, mesmoTexto } from './util.js';
import { validarRegras, pontosDistribuidos, arredondar, ehNumero } from './calculos.js';
import { formatarNumero } from './formato.js';
import { TIPOS_PERIODO, CORES_MATERIA } from './padroes.js';

// 60 porque existem nomes longos, como
// "Arquitetura e Organização de Computadores" (41 letras)
const TAMANHO_MAXIMO_MATERIA = 60;

/* ====================== Leitura dos dados ====================== */

export async function carregarDados(idPerfil) {
  const dados = await lerDados(idPerfil);
  if (!dados) throw new Error('Os dados deste perfil não foram encontrados.');
  return dados;
}

// Do mais novo para o mais antigo. O [...lista] faz uma cópia, porque
// o sort() muda a lista original e não queremos mexer nos dados.
export function anosOrdenados(dados) {
  return [...dados.anos].sort((a, b) => b.ano - a.ano);
}

export function buscarAno(dados, idAno) {
  const ano = dados.anos.find((item) => item.id === idAno);
  if (!ano) throw new Error('Ano letivo não encontrado.');
  return ano;
}

// O ano escolhido no seletor. Se não houver escolha, o mais recente.
export function anoSelecionado(dados) {
  const escolhido = dados.anos.find((ano) => ano.id === dados.preferencias.anoSelecionado);
  return escolhido ?? anosOrdenados(dados)[0] ?? null;
}

export async function selecionarAno(idPerfil, idAno) {
  const dados = await carregarDados(idPerfil);
  buscarAno(dados, idAno); // confere se existe
  dados.preferencias.anoSelecionado = idAno;
  await salvarDados(idPerfil, dados);
}

// Avaliações de uma matéria em um período (lista vazia se não tiver)
export function avaliacoesDe(ano, idPeriodo, idMateria) {
  return ano.lancamentos[idPeriodo]?.[idMateria]?.avaliacoes ?? [];
}

export function contarAvaliacoesDaMateria(ano, idMateria) {
  return ano.regras.periodos.reduce(
    (soma, periodo) => soma + avaliacoesDe(ano, periodo.id, idMateria).length,
    0
  );
}

export function contarAvaliacoesDoAno(ano) {
  return ano.materias.reduce(
    (soma, materia) => soma + contarAvaliacoesDaMateria(ano, materia.id),
    0
  );
}

/* ========================= Anos letivos ========================= */

// Copia as regras do modelo para dentro do ano, dando um id a cada
// período (p1, p2, p3...). É esse id que as avaliações vão usar.
function copiarRegras(configuracoes) {
  return {
    tipoPeriodo: configuracoes.tipoPeriodo,
    mediaAno: configuracoes.mediaAno,
    periodos: configuracoes.periodos.map((periodo, posicao) => ({
      id: `p${posicao + 1}`,
      nome: periodo.nome,
      total: periodo.total,
      media: periodo.media,
    })),
  };
}

export async function criarAno(idPerfil, { ano, idAnoParaCopiar }) {
  const dados = await carregarDados(idPerfil);

  if (!Number.isInteger(ano) || ano < 1900 || ano > 2200) {
    throw new Error('Digite um ano válido, por exemplo 2026.');
  }
  if (dados.anos.some((item) => item.ano === ano)) {
    throw new Error(`O ano ${ano} já existe.`);
  }

  // Copiar matérias: só nome, cor e professor, com ids novos. As notas ficam.
  const origem = dados.anos.find((item) => item.id === idAnoParaCopiar);
  const materias = origem
    ? origem.materias.map((materia) => ({ ...materia, id: gerarId('m_') }))
    : [];

  const novoAno = {
    id: gerarId('a_'),
    ano,
    regras: copiarRegras(dados.configuracoes),
    materias,
    lancamentos: {},
  };

  dados.anos.push(novoAno);
  dados.preferencias.anoSelecionado = novoAno.id;
  await salvarDados(idPerfil, dados);
  return novoAno;
}

export async function excluirAno(idPerfil, idAno) {
  const dados = await carregarDados(idPerfil);
  dados.anos = dados.anos.filter((ano) => ano.id !== idAno);
  if (dados.preferencias.anoSelecionado === idAno) {
    dados.preferencias.anoSelecionado = null;
  }
  await salvarDados(idPerfil, dados);
}

/* =========================== Matérias =========================== */

function limparCor(cor) {
  return /^#[0-9a-f]{6}$/i.test(cor) ? cor.toLowerCase() : CORES_MATERIA[0];
}

function validarMateria(ano, nome, idIgnorado = null) {
  if (nome === '') throw new Error('Digite o nome da matéria.');
  if (nome.length > TAMANHO_MAXIMO_MATERIA) {
    throw new Error(`O nome pode ter no máximo ${TAMANHO_MAXIMO_MATERIA} letras.`);
  }
  const repetida = ano.materias.some(
    (materia) => materia.id !== idIgnorado && mesmoTexto(materia.nome, nome)
  );
  if (repetida) throw new Error(`Já existe a matéria "${nome}" neste ano.`);
}

// Sugere uma cor que ainda não foi usada no ano
export function sugerirCor(ano) {
  const usadas = ano.materias.map((materia) => materia.cor);
  return CORES_MATERIA.find((cor) => !usadas.includes(cor))
    ?? CORES_MATERIA[ano.materias.length % CORES_MATERIA.length];
}

export async function adicionarMateria(idPerfil, idAno, { nome, professor, cor }) {
  const dados = await carregarDados(idPerfil);
  const ano = buscarAno(dados, idAno);

  nome = limparTexto(nome);
  validarMateria(ano, nome);

  const materia = {
    id: gerarId('m_'),
    nome,
    cor: limparCor(cor),
    professor: limparTexto(professor),
  };
  ano.materias.push(materia);
  await salvarDados(idPerfil, dados);
  return materia;
}

export async function editarMateria(idPerfil, idAno, idMateria, { nome, professor, cor }) {
  const dados = await carregarDados(idPerfil);
  const ano = buscarAno(dados, idAno);
  const materia = ano.materias.find((item) => item.id === idMateria);
  if (!materia) throw new Error('Matéria não encontrada.');

  nome = limparTexto(nome);
  validarMateria(ano, nome, idMateria);

  materia.nome = nome;
  materia.professor = limparTexto(professor);
  materia.cor = limparCor(cor);
  await salvarDados(idPerfil, dados);
  return materia;
}

// Apaga a matéria E as avaliações dela em todos os períodos
export async function excluirMateria(idPerfil, idAno, idMateria) {
  const dados = await carregarDados(idPerfil);
  const ano = buscarAno(dados, idAno);

  ano.materias = ano.materias.filter((materia) => materia.id !== idMateria);
  for (const idPeriodo of Object.keys(ano.lancamentos)) {
    delete ano.lancamentos[idPeriodo][idMateria];
  }
  await salvarDados(idPerfil, dados);
}

/* ======================== Regras de nota ======================== */

function conferirRegras(regras) {
  const erros = validarRegras(regras);
  if (!TIPOS_PERIODO[regras.tipoPeriodo]) erros.unshift('Escolha o tipo de período.');
  // Junta os erros em várias linhas; a tela mostra com quebra de linha.
  if (erros.length > 0) throw new Error(erros.join('\n'));
}

// Cuidado: arredondar(null) daria 0 (null * 100 = 0 no JavaScript).
// Um campo vazio viraria zero sem ninguém perceber! Então só
// arredondamos números de verdade; o resto vai para a validação.
function arredondarSeNumero(valor) {
  return ehNumero(valor) ? arredondar(valor) : valor;
}

function limparRegras(regras) {
  return {
    tipoPeriodo: regras.tipoPeriodo,
    mediaAno: arredondarSeNumero(regras.mediaAno),
    periodos: regras.periodos.map((periodo) => ({
      nome: limparTexto(periodo.nome),
      total: arredondarSeNumero(periodo.total),
      media: arredondarSeNumero(periodo.media),
    })),
  };
}

// Modelo: usado quando um ano novo é criado. Não muda anos existentes.
export async function salvarModelo(idPerfil, regras) {
  const limpas = limparRegras(regras);
  conferirRegras(limpas);

  const dados = await carregarDados(idPerfil);
  dados.configuracoes = limpas;
  await salvarDados(idPerfil, dados);
}

// Regras de um ano que já existe. Além de validar, confere se a
// mudança não quebra as avaliações que já foram lançadas.
export async function salvarRegrasDoAno(idPerfil, idAno, regras) {
  const limpas = limparRegras(regras);
  conferirRegras(limpas);

  const dados = await carregarDados(idPerfil);
  const ano = buscarAno(dados, idAno);

  const trocouTipo = limpas.tipoPeriodo !== ano.regras.tipoPeriodo;
  if (trocouTipo && contarAvaliacoesDoAno(ano) > 0) {
    throw new Error(
      'Este ano já tem avaliações lançadas, então não dá para trocar o tipo de período.'
    );
  }

  // Os períodos mantêm os mesmos ids (p1, p2...) na mesma posição
  limpas.periodos = limpas.periodos.map((periodo, posicao) => ({
    id: `p${posicao + 1}`,
    ...periodo,
  }));

  // Nenhum total pode ficar menor que os pontos já distribuídos
  const erros = [];
  for (const periodo of limpas.periodos) {
    for (const materia of ano.materias) {
      const distribuidos = pontosDistribuidos(avaliacoesDe(ano, periodo.id, materia.id));
      if (distribuidos > periodo.total) {
        erros.push(
          `${materia.nome} já tem ${formatarNumero(distribuidos)} pontos distribuídos no ` +
          `${periodo.nome}. O total não pode ficar menor que isso.`
        );
      }
    }
  }
  if (erros.length > 0) throw new Error(erros.join('\n'));

  ano.regras = limpas;
  await salvarDados(idPerfil, dados);
}
