/*
 * paginas/materia.js — uma matéria: resumo do período, avaliações e
 * resumo do ano.
 *
 * Qual ano, matéria e período mostrar vem do endereço (URL):
 *   materia.html?ano=a_xxx&materia=m_yyy&periodo=p2
 * Assim dá para recarregar a página ou salvar nos favoritos e cair
 * no mesmo lugar.
 */

import { exigirPerfil } from '../perfis.js';
import { montarMenu } from '../menu.js';
import { mostrarMensagem, preencherEtiqueta, fraseSituacao } from '../ui.js';
import { carregarDados, avaliacoesDe } from '../anos.js';
import * as avaliacoes from '../avaliacoes.js';
import { resumoDoPeriodo, resumoDoAno, pontosDistribuidos, arredondar } from '../calculos.js';
import {
  lerNumero, formatarNumero, formatarNota, formatarPercentual, formatarData,
} from '../formato.js';
import { TIPOS_AVALIACAO } from '../padroes.js';

// Elementos da página
const erroPagina = document.getElementById('erro-pagina');
const conteudo = document.getElementById('conteudo-materia');
const abas = document.getElementById('abas');
const formulario = document.getElementById('form-avaliacao');
const tituloForm = document.getElementById('titulo-form');
const dicaCabem = document.getElementById('dica-cabem');
const mensagemAvaliacao = document.getElementById('mensagem-avaliacao');
const campos = {
  nome: document.getElementById('av-nome'),
  tipo: document.getElementById('av-tipo'),
  valor: document.getElementById('av-valor'),
  nota: document.getElementById('av-nota'),
  data: document.getElementById('av-data'),
  observacao: document.getElementById('av-observacao'),
};
const listaAvaliacoes = document.getElementById('lista-avaliacoes');
const semAvaliacoes = document.getElementById('sem-avaliacoes');

// Estado da página
let perfil = null;
let ano = null;
let materia = null;
let idPeriodo = null;
let idAvaliacaoEditando = null;

// Atalho: escreve um texto num elemento pelo id
function escrever(id, texto) {
  document.getElementById(id).textContent = texto;
}

// Os três ids que as funções do avaliacoes.js precisam
function onde() {
  return { idAno: ano.id, idPeriodo, idMateria: materia.id };
}

function periodoAtual() {
  return ano.regras.periodos.find((periodo) => periodo.id === idPeriodo);
}

/* ======================== Carregar dados ======================== */

function mostrarErroPagina(texto) {
  erroPagina.textContent = texto;
  erroPagina.classList.remove('oculto');
  conteudo.classList.add('oculto');
}

// Sem período no endereço: abre o último período que já tem
// avaliações (normalmente é o trimestre que está acontecendo)
function escolherPeriodoInicial(pedido) {
  const periodos = ano.regras.periodos;
  if (periodos.some((periodo) => periodo.id === pedido)) return pedido;
  const comAvaliacoes = periodos.filter(
    (periodo) => avaliacoesDe(ano, periodo.id, materia.id).length > 0
  );
  return (comAvaliacoes.at(-1) ?? periodos[0]).id;
}

async function recarregar() {
  const dados = await carregarDados(perfil.id);
  ano = dados.anos.find((item) => item.id === ano.id);
  materia = ano?.materias.find((item) => item.id === materia.id);
  if (!ano || !materia) {
    mostrarErroPagina('Esta matéria não existe mais. Volte para Matérias.');
    return;
  }
  desenhar();
}

/* ============================ Desenho ============================ */

function desenhar() {
  document.title = `Minhas Notas — ${materia.nome}`;
  document.getElementById('bolinha-materia').style.background = materia.cor;
  document.querySelector('.legenda-conquistado').style.background = materia.cor;
  escrever('nome-materia', materia.nome);
  escrever('info-materia', [materia.professor, `Ano letivo ${ano.ano}`].filter(Boolean).join(' · '));

  desenharAbas();
  desenharResumoPeriodo();
  desenharAvaliacoes();
  desenharResumoAno();
}

function desenharAbas() {
  abas.replaceChildren(...ano.regras.periodos.map((periodo) => {
    const aba = document.createElement('button');
    aba.type = 'button';
    aba.className = 'aba';
    aba.setAttribute('role', 'tab');
    aba.setAttribute('aria-selected', String(periodo.id === idPeriodo));
    aba.textContent = periodo.nome;
    aba.addEventListener('click', () => trocarPeriodo(periodo.id));
    return aba;
  }));
}

function trocarPeriodo(novoPeriodo) {
  idPeriodo = novoPeriodo;
  // Atualiza o endereço sem recarregar a página
  const endereco = new URL(window.location.href);
  endereco.searchParams.set('periodo', idPeriodo);
  history.replaceState(null, '', endereco);

  fecharFormulario();
  desenhar();
}

function desenharResumoPeriodo() {
  const periodo = periodoAtual();
  const r = resumoDoPeriodo(ano, idPeriodo, materia.id);
  const n = formatarNumero;

  escrever('titulo-periodo', `${periodo.nome} · média ${n(r.media)} de ${n(r.total)}`);
  preencherEtiqueta(document.getElementById('etiqueta-periodo'), r.situacao, ano.regras.tipoPeriodo);

  let frase = fraseSituacao(r);
  if (r.situacao === 'naoAlcanca') frase += ' Veja abaixo quanto falta no ano.';
  escrever('frase-periodo', frase);

  // Os 4 números
  escrever('r-distribuidos', `${n(r.distribuidos)} de ${n(r.total)}`);
  escrever('r-distribuidos-aviso', r.naoDistribuidos > 0
    ? `Faltam ${n(r.naoDistribuidos)} pontos para serem distribuídos`
    : 'Todos os pontos foram distribuídos');

  escrever('r-conquistados', formatarNota(r.conquistados));
  escrever('r-aproveitamento', r.aproveitamento === null
    ? 'Nenhuma nota ainda'
    : `Aproveitamento de ${formatarPercentual(r.aproveitamento)} do que foi corrigido`);

  escrever('r-aberto', n(r.emAberto));
  const aguardando = arredondar(r.distribuidos - r.corrigidos);
  escrever('r-aberto-detalhe', `${n(aguardando)} aguardando nota + ${n(r.naoDistribuidos)} não distribuídos`);

  escrever('r-falta', formatarNota(r.faltaParaMedia));
  escrever('r-falta-detalhe', r.faltaParaMedia === 0
    ? 'Já passou da média'
    : r.percentualNecessario === null
      ? 'Não há pontos suficientes em aberto'
      : `${formatarPercentual(r.percentualNecessario)} do que está em aberto`);

  desenharBarra(r);
}

// A barra mostra o total do período dividido em pedaços:
// conquistado | perdido | aguardando nota | (vazio = não distribuído)
function desenharBarra(r) {
  const barra = document.getElementById('barra-pontos');
  const porcento = (valor) => `${(valor / r.total) * 100}%`;

  const pedacos = [
    ['conquistado', r.conquistados],
    // Math.max: com pontos extras, o conquistado pode passar do corrigido
    ['perdido', Math.max(0, arredondar(r.corrigidos - r.conquistados))],
    ['aguardando', arredondar(r.distribuidos - r.corrigidos)],
  ];

  barra.replaceChildren(...pedacos.map(([tipo, valor]) => {
    const pedaco = document.createElement('span');
    pedaco.className = `barra-${tipo}`;
    pedaco.style.width = porcento(valor);
    if (tipo === 'conquistado') pedaco.style.background = materia.cor;
    return pedaco;
  }));

  const marcaMedia = document.createElement('span');
  marcaMedia.className = 'barra-marca-media';
  marcaMedia.style.left = porcento(r.media);
  barra.append(marcaMedia);
}

function desenharAvaliacoes() {
  const lista = avaliacoesDe(ano, idPeriodo, materia.id);
  listaAvaliacoes.replaceChildren(...lista.map(criarItemAvaliacao));
  semAvaliacoes.classList.toggle('oculto', lista.length > 0);
}

function criarItemAvaliacao(avaliacao) {
  const item = document.createElement('li');
  item.className = 'item-materia item-avaliacao';

  const textos = document.createElement('div');
  textos.className = 'item-materia-textos';
  const nome = document.createElement('strong');
  nome.textContent = avaliacao.nome;
  const detalhes = document.createElement('span');
  detalhes.className = 'texto-suave';
  detalhes.textContent = [
    TIPOS_AVALIACAO[avaliacao.tipo],
    formatarData(avaliacao.data),
    avaliacao.observacao,
  ].filter(Boolean).join(' · ');
  textos.append(nome, detalhes);

  const nota = document.createElement('span');
  nota.className = 'nota-avaliacao';
  nota.textContent = avaliacao.nota === null
    ? `— / ${formatarNumero(avaliacao.valorMaximo)}`
    : `${formatarNota(avaliacao.nota)} / ${formatarNumero(avaliacao.valorMaximo)}`;
  if (avaliacao.nota === null) nota.title = 'Ainda sem nota';

  const acoes = document.createElement('div');
  acoes.className = 'linha-botoes';
  acoes.append(
    criarBotao('Editar', 'botao botao-secundario botao-pequeno', () => abrirFormulario(avaliacao)),
    criarBotao('Excluir', 'botao botao-secundario botao-pequeno texto-perigo', () => excluir(avaliacao))
  );

  item.append(textos, nota, acoes);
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

function desenharResumoAno() {
  const r = resumoDoAno(ano, materia.id);
  const n = formatarNumero;

  preencherEtiqueta(document.getElementById('etiqueta-ano'), r.situacao, 'ano');
  escrever('frase-ano', fraseSituacao(r));
  escrever('detalhe-ano',
    `${formatarNota(r.conquistados)} de ${n(r.total)} pontos conquistados · ` +
    `${n(r.emAberto)} em aberto · média do ano ${n(r.media)}`);
}

/* ========================== Formulário ========================== */

function preencherTipos() {
  for (const [valor, rotulo] of Object.entries(TIPOS_AVALIACAO)) {
    campos.tipo.append(new Option(rotulo, valor));
  }
}

// Quanto ainda cabe neste período (sem contar a avaliação editada)
function pontosQueCabem(avaliacaoEditada) {
  const outras = avaliacoesDe(ano, idPeriodo, materia.id)
    .filter((item) => item.id !== avaliacaoEditada?.id);
  return arredondar(periodoAtual().total - pontosDistribuidos(outras));
}

// Sem argumento: nova avaliação. Com avaliação: editar.
function abrirFormulario(avaliacao = null) {
  idAvaliacaoEditando = avaliacao ? avaliacao.id : null;
  const cabem = pontosQueCabem(avaliacao);

  tituloForm.textContent = avaliacao ? `Editar ${avaliacao.nome}` : 'Nova avaliação';
  dicaCabem.textContent = cabem > 0
    ? `Cabem até ${formatarNumero(cabem)} pontos nesta avaliação (pontos extras não contam no limite).`
    : `Todos os pontos do ${periodoAtual().nome} já foram distribuídos. Só dá para lançar "Pontos extras".`;

  campos.nome.value = avaliacao?.nome ?? '';
  campos.tipo.value = avaliacao?.tipo ?? 'prova';
  campos.valor.value = avaliacao ? formatarNumero(avaliacao.valorMaximo) : '';
  campos.nota.value = avaliacao?.nota != null ? formatarNumero(avaliacao.nota) : '';
  campos.data.value = avaliacao?.data ?? '';
  campos.observacao.value = avaliacao?.observacao ?? '';

  mostrarMensagem(mensagemAvaliacao, '');
  formulario.classList.remove('oculto');
  campos.nome.focus();
}

function fecharFormulario() {
  idAvaliacaoEditando = null;
  formulario.classList.add('oculto');
}

async function aoSalvar(evento) {
  evento.preventDefault();

  const valores = {
    nome: campos.nome.value,
    tipo: campos.tipo.value,
    valorMaximo: lerNumero(campos.valor.value),
    nota: lerNumero(campos.nota.value),
    data: campos.data.value,
    observacao: campos.observacao.value,
  };

  try {
    if (idAvaliacaoEditando) {
      await avaliacoes.editarAvaliacao(perfil.id, onde(), idAvaliacaoEditando, valores);
    } else {
      await avaliacoes.adicionarAvaliacao(perfil.id, onde(), valores);
    }
    fecharFormulario();
    await recarregar();
  } catch (erro) {
    mostrarMensagem(mensagemAvaliacao, erro.message);
  }
}

async function excluir(avaliacao) {
  if (!confirm(`Excluir a avaliação "${avaliacao.nome}"?`)) return;
  await avaliacoes.excluirAvaliacao(perfil.id, onde(), avaliacao.id);
  if (idAvaliacaoEditando === avaliacao.id) fecharFormulario();
  await recarregar();
}

/* ============================ Início ============================ */

async function iniciar() {
  perfil = await exigirPerfil();
  if (!perfil) return;
  await montarMenu(perfil);

  // URLSearchParams lê o "?ano=...&materia=..." do endereço
  const parametros = new URLSearchParams(window.location.search);
  const dados = await carregarDados(perfil.id);
  ano = dados.anos.find((item) => item.id === parametros.get('ano'));
  materia = ano?.materias.find((item) => item.id === parametros.get('materia'));

  if (!ano || !materia) {
    mostrarErroPagina('Matéria não encontrada. Volte para Matérias e escolha uma.');
    return;
  }

  idPeriodo = escolherPeriodoInicial(parametros.get('periodo'));
  conteudo.classList.remove('oculto');

  preencherTipos();
  document.getElementById('botao-adicionar').addEventListener('click', () => abrirFormulario());
  document.getElementById('cancelar-avaliacao').addEventListener('click', fecharFormulario);
  formulario.addEventListener('submit', aoSalvar);

  desenhar();
}

iniciar();
