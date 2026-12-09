/*
 * paginas/painel.js — página inicial: gráfico, "Onde preciso de
 * atenção" e tabela, para um período ou para o ano inteiro.
 *
 * Todas as contas vêm prontas do calculos.js. Esta página só
 * escolhe O QUE mostrar e COMO desenhar.
 */

import { exigirPerfil } from '../perfis.js';
import { montarMenu } from '../menu.js';
import { criarEtiqueta, fraseSituacao } from '../ui.js';
import { desenharGraficoNotas } from '../grafico.js';
import * as anos from '../anos.js';
import {
  resumoNoEscopo, resumoDoAno, periodoAtual, ordenarPorCriticidade,
  rotuloSituacao, SITUACOES, ESCOPO_ANO,
} from '../calculos.js';
import { formatarNumero, formatarNota, formatarPercentual } from '../formato.js';

const filtros = document.getElementById('filtros');
const seletorAno = document.getElementById('seletor-ano');
const seletorPeriodo = document.getElementById('seletor-periodo');
const conteudo = document.getElementById('conteudo-painel');

let perfil = null;
let dados = null;
let escopo = null; // "p1", "p2"... ou "ano"

function anoAtual() {
  return anos.anoSelecionado(dados);
}

function mostrar(id, visivel) {
  document.getElementById(id).classList.toggle('oculto', !visivel);
}

// Nome do escopo para frases e etiquetas: "trimestre" ou "ano"
function nomeDoEscopo(ano) {
  return escopo === ESCOPO_ANO ? 'ano' : ano.regras.tipoPeriodo;
}

function tituloDoEscopo(ano) {
  if (escopo === ESCOPO_ANO) return `Ano inteiro ${ano.ano}`;
  return ano.regras.periodos.find((periodo) => periodo.id === escopo).nome;
}

function linkDaMateria(ano, materia) {
  const parametros = new URLSearchParams({ ano: ano.id, materia: materia.id });
  if (escopo !== ESCOPO_ANO) parametros.set('periodo', escopo);
  return `materia.html?${parametros}`;
}

/* ============================ Seletores ============================ */

function preencherSeletores(ano) {
  seletorAno.replaceChildren(
    ...anos.anosOrdenados(dados).map((item) => new Option(item.ano, item.id))
  );
  seletorAno.value = ano.id;

  seletorPeriodo.replaceChildren(
    ...ano.regras.periodos.map((periodo) => new Option(periodo.nome, periodo.id)),
    new Option('Ano inteiro', ESCOPO_ANO)
  );
  seletorPeriodo.value = escopo;
}

// Guarda o período escolhido no endereço (?periodo=p2)
function salvarEscopoNoEndereco() {
  const endereco = new URL(window.location.href);
  endereco.searchParams.set('periodo', escopo);
  history.replaceState(null, '', endereco);
}

async function aoTrocarAno() {
  await anos.selecionarAno(perfil.id, seletorAno.value);
  dados = await anos.carregarDados(perfil.id);
  escopo = periodoAtual(anoAtual()); // cada ano tem os seus períodos
  salvarEscopoNoEndereco();
  desenhar();
}

function aoTrocarPeriodo() {
  escopo = seletorPeriodo.value;
  salvarEscopoNoEndereco();
  desenhar();
}

/* ============================== Desenho ============================== */

function desenhar() {
  const ano = anoAtual();
  const temAno = ano !== null;
  const temMaterias = temAno && ano.materias.length > 0;

  mostrar('aviso-sem-ano', !temAno);
  mostrar('aviso-sem-materias', temAno && !temMaterias);
  filtros.classList.toggle('oculto', !temAno);
  conteudo.classList.toggle('oculto', !temMaterias);
  if (!temAno) return;

  preencherSeletores(ano);
  if (!temMaterias) return;

  // Calcula o resumo de cada matéria UMA vez e reaproveita em tudo
  const itens = ano.materias.map((materia) => ({
    materia,
    resumo: resumoNoEscopo(ano, materia.id, escopo),
  }));

  desenharContadores(itens, ano);
  desenharGrafico(itens, ano);
  desenharAtencao(itens, ano);
  desenharTabela(itens, ano);
}

function desenharContadores(itens, ano) {
  const contadores = document.getElementById('contadores');
  // Ordena as situações pela "ordem" (mais crítica primeiro)
  const situacoes = Object.keys(SITUACOES).sort((a, b) => SITUACOES[a].ordem - SITUACOES[b].ordem);

  contadores.replaceChildren(...situacoes.flatMap((situacao) => {
    const quantidade = itens.filter((item) => item.resumo.situacao === situacao).length;
    if (quantidade === 0) return []; // flatMap com [] = não coloca nada
    const etiqueta = criarEtiqueta(situacao, nomeDoEscopo(ano));
    etiqueta.textContent = `${quantidade} · ${etiqueta.textContent}`;
    return [etiqueta];
  }));
}

function desenharGrafico(itens, ano) {
  const emOrdem = [...itens].sort((a, b) => a.materia.nome.localeCompare(b.materia.nome, 'pt-BR'));
  const { total, media } = emOrdem[0].resumo; // iguais para todas as matérias

  document.getElementById('titulo-grafico').textContent =
    `Pontos por matéria — ${tituloDoEscopo(ano)} (média ${formatarNumero(media)} de ${formatarNumero(total)})`;

  desenharGraficoNotas(document.getElementById('grafico'), {
    rotulos: emOrdem.map((item) => item.materia.nome),
    valores: emOrdem.map((item) => item.resumo.conquistados),
    cores: emOrdem.map((item) => item.materia.cor),
    media,
    maximo: total,
  });
}

function desenharAtencao(itens, ano) {
  const ordenados = ordenarPorCriticidade(itens);
  const precisam = ordenados.filter((item) => item.resumo.situacao !== 'garantida');
  const garantidas = ordenados.filter((item) => item.resumo.situacao === 'garantida');

  document.getElementById('lista-atencao').replaceChildren(
    ...precisam.map((item) => criarItemAtencao(item, ano))
  );
  mostrar('tudo-certo', precisam.length === 0);

  // As garantidas aparecem numa linha só, no fim
  const linhaGarantidas = document.getElementById('garantidas');
  linhaGarantidas.textContent = garantidas.length > 0
    ? `${rotuloSituacao('garantida')}: ${garantidas.map((item) => item.materia.nome).join(', ')}.`
    : '';
  mostrar('garantidas', garantidas.length > 0);
}

function criarItemAtencao({ materia, resumo }, ano) {
  const item = document.createElement('li');
  item.className = `item-atencao borda-${SITUACOES[resumo.situacao].cor}`;

  // Linha de cima: nome (link) + etiqueta
  const topo = document.createElement('div');
  topo.className = 'item-atencao-topo';
  const nome = document.createElement('a');
  nome.className = 'link-materia';
  nome.href = linkDaMateria(ano, materia);
  nome.textContent = materia.nome;
  topo.append(nome, criarEtiqueta(resumo.situacao, nomeDoEscopo(ano)));

  // Os três números
  const numeros = document.createElement('dl');
  numeros.className = 'numeros-atencao';
  const adicionar = (rotulo, valor) => {
    const grupo = document.createElement('div');
    const termo = document.createElement('dt');
    termo.textContent = rotulo;
    const definicao = document.createElement('dd');
    definicao.textContent = valor;
    grupo.append(termo, definicao);
    numeros.append(grupo);
  };
  adicionar('Falta para a média', formatarNota(resumo.faltaParaMedia));
  adicionar('Pontos em aberto', formatarNumero(resumo.emAberto));
  adicionar('Precisa de', resumo.percentualNecessario === null
    ? 'mais do que resta'
    : formatarPercentual(resumo.percentualNecessario));

  const frase = document.createElement('p');
  frase.className = 'texto-suave frase-atencao';
  frase.textContent = fraseSituacao(resumo);

  item.append(topo, numeros, frase);

  // Não alcança mais no período: mostra quanto recuperar no ano
  if (resumo.situacao === 'naoAlcanca' && escopo !== ESCOPO_ANO) {
    const noAno = resumoDoAno(ano, materia.id);
    const recuperar = document.createElement('p');
    recuperar.className = 'recuperar-ano';
    recuperar.textContent = noAno.situacao === 'garantida'
      ? `No ano você já tem ${formatarNumero(noAno.conquistados)} de ${formatarNumero(noAno.media)}: média do ano garantida.`
      : noAno.situacao === 'naoAlcanca'
        ? 'No ano também não dá mais para alcançar a média.'
        : `Para passar no ano: faltam ${formatarNumero(noAno.faltaParaMedia)} dos ` +
          `${formatarNumero(noAno.emAberto)} pontos em aberto (${formatarPercentual(noAno.percentualNecessario)}).`;
    item.append(recuperar);
  }

  return item;
}

function desenharTabela(itens, ano) {
  const emOrdem = [...itens].sort((a, b) => a.materia.nome.localeCompare(b.materia.nome, 'pt-BR'));

  document.getElementById('corpo-tabela').replaceChildren(...emOrdem.map(({ materia, resumo }) => {
    const linha = document.createElement('tr');

    const celulaNome = document.createElement('td');
    const bolinha = document.createElement('span');
    bolinha.className = 'bolinha-cor';
    bolinha.style.background = materia.cor;
    const link = document.createElement('a');
    link.className = 'link-materia';
    link.href = linkDaMateria(ano, materia);
    link.textContent = materia.nome;
    celulaNome.className = 'celula-materia';
    celulaNome.append(bolinha, link);

    const numerica = (texto) => {
      const celula = document.createElement('td');
      celula.className = 'numerica';
      celula.textContent = texto;
      return celula;
    };

    const celulaSituacao = document.createElement('td');
    celulaSituacao.append(criarEtiqueta(resumo.situacao, nomeDoEscopo(ano)));

    linha.append(
      celulaNome,
      numerica(formatarNota(resumo.conquistados)),
      numerica(`${formatarNumero(resumo.distribuidos)} de ${formatarNumero(resumo.total)}`),
      numerica(formatarPercentual(resumo.aproveitamento)),
      celulaSituacao
    );
    return linha;
  }));
}

/* ============================== Início ============================== */

async function iniciar() {
  perfil = await exigirPerfil();
  if (!perfil) return;
  await montarMenu(perfil);

  document.getElementById('saudacao').textContent = `Olá, ${perfil.nome}!`;
  document.getElementById('escola').textContent = perfil.escola;

  dados = await anos.carregarDados(perfil.id);
  const ano = anoAtual();
  if (ano) {
    // Período vindo do endereço, se for válido; senão o período atual
    const pedido = new URLSearchParams(window.location.search).get('periodo');
    const valido = pedido === ESCOPO_ANO || ano.regras.periodos.some((periodo) => periodo.id === pedido);
    escopo = valido ? pedido : periodoAtual(ano);
  }

  seletorAno.addEventListener('change', aoTrocarAno);
  seletorPeriodo.addEventListener('change', aoTrocarPeriodo);
  // O menu avisa quando o tema muda; o gráfico precisa ser redesenhado
  // com as cores novas (ele não usa CSS, pinta direto no <canvas>)
  document.addEventListener('tema-alterado', desenhar);

  desenhar();
}

iniciar();
