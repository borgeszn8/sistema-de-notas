/*
 * paginas/materias.js — anos letivos e cadastro de matérias.
 *
 * Padrão desta página: guardamos os dados numa variável ("dados") e
 * temos UMA função que desenha a tela inteira a partir deles
 * (desenhar). Depois de qualquer mudança: salva, recarrega, desenha.
 * Assim a tela nunca fica diferente do que está salvo.
 */

import { exigirPerfil } from '../perfis.js';
import { montarMenu } from '../menu.js';
import { mostrarMensagem, criarEtiqueta } from '../ui.js';
import { resumoDoAno } from '../calculos.js';
import { formatarNumero } from '../formato.js';
import * as anos from '../anos.js';

// Cabeçalho
const acoesAno = document.getElementById('acoes-ano');
const seletorAno = document.getElementById('seletor-ano');
const botaoNovoAno = document.getElementById('botao-novo-ano');
// Novo ano
const areaSemAno = document.getElementById('area-sem-ano');
const formNovoAno = document.getElementById('form-novo-ano');
const mensagemAno = document.getElementById('mensagem-ano');
const campoNumeroAno = document.getElementById('novo-ano-numero');
const campoCopiar = document.getElementById('campo-copiar');
const seletorCopiar = document.getElementById('novo-ano-copiar');
const botaoCancelarAno = document.getElementById('cancelar-novo-ano');
// Matérias
const areaAno = document.getElementById('area-ano');
const anoTitulo = document.getElementById('ano-titulo');
const botaoAdicionar = document.getElementById('botao-adicionar-materia');
const formMateria = document.getElementById('form-materia');
const tituloFormMateria = document.getElementById('titulo-form-materia');
const mensagemMateria = document.getElementById('mensagem-materia');
const campoNome = document.getElementById('materia-nome');
const campoProfessor = document.getElementById('materia-professor');
const campoCor = document.getElementById('materia-cor');
const botaoCancelarMateria = document.getElementById('cancelar-materia');
const listaMaterias = document.getElementById('lista-materias');
const semMaterias = document.getElementById('sem-materias');
// Excluir ano
const anoParaExcluir = document.getElementById('ano-para-excluir');
const botaoExcluirAno = document.getElementById('botao-excluir-ano');

let perfil = null;
let dados = null;
let idMateriaEditando = null; // null = criando uma matéria nova

async function recarregar() {
  dados = await anos.carregarDados(perfil.id);
  desenhar();
}

/* ============================ Desenho ============================ */

function desenhar() {
  const ano = anos.anoSelecionado(dados);
  const temAno = ano !== null;

  areaSemAno.classList.toggle('oculto', temAno);
  areaAno.classList.toggle('oculto', !temAno);
  acoesAno.classList.toggle('oculto', !temAno);

  if (!temAno) {
    abrirFormNovoAno();
    return;
  }

  seletorAno.replaceChildren(
    ...anos.anosOrdenados(dados).map((item) => new Option(item.ano, item.id))
  );
  seletorAno.value = ano.id;
  anoTitulo.textContent = ano.ano;
  anoParaExcluir.textContent = ano.ano;
  desenharMaterias(ano);
}

function desenharMaterias(ano) {
  // localeCompare ordena em ordem alfabética respeitando acentos
  const materias = [...ano.materias].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  listaMaterias.replaceChildren(...materias.map((materia) => criarItemMateria(materia, ano)));
  semMaterias.classList.toggle('oculto', materias.length > 0);
}

function criarItemMateria(materia, ano) {
  const item = document.createElement('li');
  item.className = 'item-materia';

  const bolinha = document.createElement('span');
  bolinha.className = 'bolinha-cor';
  bolinha.style.background = materia.cor;

  const textos = document.createElement('div');
  textos.className = 'item-materia-textos';

  // O nome é um link para a tela da matéria (avaliações e notas)
  const nome = document.createElement('a');
  nome.className = 'link-materia';
  nome.href = `materia.html?${new URLSearchParams({ ano: ano.id, materia: materia.id })}`;
  nome.textContent = materia.nome;
  textos.append(nome);
  if (materia.professor) {
    const professor = document.createElement('span');
    professor.className = 'texto-suave';
    professor.textContent = materia.professor;
    textos.append(professor);
  }

  const acoes = document.createElement('div');
  acoes.className = 'linha-botoes';
  acoes.append(
    criarBotao('Editar', 'botao botao-secundario botao-pequeno', () => abrirFormMateria(materia)),
    criarBotao('Excluir', 'botao botao-secundario botao-pequeno texto-perigo', () => excluirMateria(materia, ano))
  );

  // Resumo do ano: "71,4 / 100" e a situação
  const resumo = resumoDoAno(ano, materia.id);
  const resumoAno = document.createElement('div');
  resumoAno.className = 'resumo-materia';
  const pontos = document.createElement('span');
  pontos.className = 'nota-avaliacao';
  pontos.textContent = `${formatarNumero(resumo.conquistados)} / ${formatarNumero(resumo.total)}`;
  resumoAno.append(pontos, criarEtiqueta(resumo.situacao, 'ano'));

  item.append(bolinha, textos, resumoAno, acoes);
  return item;
}

function criarBotao(texto, classes, aoClicar) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = classes;
  botao.textContent = texto;
  botao.addEventListener('click', aoClicar);
  return botao;
}

/* =========================== Novo ano =========================== */

function abrirFormNovoAno() {
  const existentes = anos.anosOrdenados(dados);
  const maisRecente = existentes[0];

  // Sugestão: o ano seguinte ao mais recente, ou o ano atual
  campoNumeroAno.value = maisRecente ? maisRecente.ano + 1 : new Date().getFullYear();

  seletorCopiar.replaceChildren(
    new Option('Não copiar (começar vazio)', ''),
    ...existentes.map((item) => new Option(`Ano ${item.ano}`, item.id))
  );
  seletorCopiar.value = maisRecente ? maisRecente.id : '';
  campoCopiar.classList.toggle('oculto', existentes.length === 0);

  // Sem nenhum ano, não faz sentido "Cancelar"
  botaoCancelarAno.classList.toggle('oculto', existentes.length === 0);

  mostrarMensagem(mensagemAno, '');
  formNovoAno.classList.remove('oculto');
  campoNumeroAno.focus();
}

function fecharFormNovoAno() {
  formNovoAno.classList.add('oculto');
}

async function aoCriarAno(evento) {
  evento.preventDefault();
  try {
    await anos.criarAno(perfil.id, {
      ano: Number(campoNumeroAno.value),
      idAnoParaCopiar: seletorCopiar.value || null,
    });
    fecharFormNovoAno();
    fecharFormMateria();
    await recarregar();
  } catch (erro) {
    mostrarMensagem(mensagemAno, erro.message);
  }
}

async function aoTrocarAno() {
  await anos.selecionarAno(perfil.id, seletorAno.value);
  fecharFormMateria();
  await recarregar();
}

async function aoExcluirAno() {
  const ano = anos.anoSelecionado(dados);
  const quantidade = anos.contarAvaliacoesDoAno(ano);
  const detalhe = quantidade > 0 ? ` e ${quantidade} avaliação(ões)` : '';

  const certeza = confirm(
    `Excluir o ano ${ano.ano}, com ${ano.materias.length} matéria(s)${detalhe}?\n\nNão dá para desfazer.`
  );
  if (!certeza) return;

  await anos.excluirAno(perfil.id, ano.id);
  await recarregar();
}

/* =========================== Matérias =========================== */

// Sem argumento: matéria nova. Com uma matéria: editar.
function abrirFormMateria(materia = null) {
  const ano = anos.anoSelecionado(dados);
  idMateriaEditando = materia ? materia.id : null;

  tituloFormMateria.textContent = materia ? `Editar ${materia.nome}` : 'Nova matéria';
  campoNome.value = materia ? materia.nome : '';
  campoProfessor.value = materia ? materia.professor : '';
  campoCor.value = materia ? materia.cor : anos.sugerirCor(ano);

  mostrarMensagem(mensagemMateria, '');
  formMateria.classList.remove('oculto');
  campoNome.focus();
}

function fecharFormMateria() {
  idMateriaEditando = null;
  formMateria.classList.add('oculto');
}

async function aoSalvarMateria(evento) {
  evento.preventDefault();
  const ano = anos.anoSelecionado(dados);
  const campos = {
    nome: campoNome.value,
    professor: campoProfessor.value,
    cor: campoCor.value,
  };

  try {
    if (idMateriaEditando) {
      await anos.editarMateria(perfil.id, ano.id, idMateriaEditando, campos);
      fecharFormMateria();
    } else {
      await anos.adicionarMateria(perfil.id, ano.id, campos);
      // Deixa o formulário aberto e limpo para cadastrar a próxima
      campoNome.value = '';
      campoProfessor.value = '';
      campoNome.focus();
    }
    await recarregar();
    if (!formMateria.classList.contains('oculto')) {
      campoCor.value = anos.sugerirCor(anos.anoSelecionado(dados));
      mostrarMensagem(mensagemMateria, `"${campos.nome.trim()}" adicionada.`, 'sucesso');
    }
  } catch (erro) {
    mostrarMensagem(mensagemMateria, erro.message);
  }
}

async function excluirMateria(materia, ano) {
  const quantidade = anos.contarAvaliacoesDaMateria(ano, materia.id);
  const aviso = quantidade > 0
    ? `\n\nEla tem ${quantidade} avaliação(ões) lançada(s), que também serão apagadas.`
    : '';

  if (!confirm(`Excluir a matéria "${materia.nome}"?${aviso}`)) return;

  await anos.excluirMateria(perfil.id, ano.id, materia.id);
  if (idMateriaEditando === materia.id) fecharFormMateria();
  await recarregar();
}

/* ============================ Início ============================ */

async function iniciar() {
  perfil = await exigirPerfil();
  if (!perfil) return;
  await montarMenu(perfil);

  formNovoAno.addEventListener('submit', aoCriarAno);
  botaoNovoAno.addEventListener('click', abrirFormNovoAno);
  botaoCancelarAno.addEventListener('click', fecharFormNovoAno);
  seletorAno.addEventListener('change', aoTrocarAno);
  botaoExcluirAno.addEventListener('click', aoExcluirAno);

  botaoAdicionar.addEventListener('click', () => abrirFormMateria());
  formMateria.addEventListener('submit', aoSalvarMateria);
  botaoCancelarMateria.addEventListener('click', fecharFormMateria);

  await recarregar();
}

iniciar();
