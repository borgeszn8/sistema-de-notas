/*
 * paginas/boletim.js — boletim de um ano: uma linha por matéria e uma
 * coluna por período, mais o total do ano e a situação.
 *
 *   Matéria | 1º tri (/30) | 2º tri (/30) | 3º tri (/40) | Total (/100) | Situação
 */

import { exigirPerfil } from '../perfis.js';
import { montarMenu } from '../menu.js';
import { criarEtiqueta } from '../ui.js';
import * as anos from '../anos.js';
import {
  resumoDoPeriodo, resumoDoAno, totalDoAno, mediaSimples, temNotas,
} from '../calculos.js';
import { formatarNumero, formatarNota } from '../formato.js';

const seletorAno = document.getElementById('seletor-ano');

let perfil = null;
let dados = null;
let ano = null;

/* ----------------------------- Ajudantes ----------------------------- */

function criarCelula(tag, texto, classe = '') {
  const celula = document.createElement(tag);
  celula.textContent = texto;
  if (classe) celula.className = classe;
  return celula;
}

// Cabeçalho em duas linhas: "1º trimestre" e, menor, "/30"
function criarTitulo(nome, total) {
  const th = criarCelula('th', nome, 'numerica');
  th.scope = 'col';
  const limite = document.createElement('small');
  limite.className = 'limite-coluna';
  limite.textContent = `/${formatarNumero(total)}`;
  th.append(limite);
  return th;
}

// A nota de uma célula, com cor conforme a situação:
//   garantida  -> verde
//   naoAlcanca -> vermelha (não dá mais para chegar na média)
//   o resto    -> sem cor (ainda em andamento)
function criarCelulaNota(resumo) {
  if (!temNotas(resumo)) return criarCelula('td', '–', 'numerica');
  const classes = {
    garantida: 'nota-ok',
    naoAlcanca: 'nota-baixa',
  };
  const celula = criarCelula('td', formatarNota(resumo.conquistados), `numerica ${classes[resumo.situacao] ?? ''}`);
  celula.title = `Média ${formatarNumero(resumo.media)} de ${formatarNumero(resumo.total)}`;
  return celula;
}

/* ------------------------------- Desenho ------------------------------- */

function desenhar() {
  const temMaterias = ano !== null && ano.materias.length > 0;
  document.getElementById('aviso-vazio').classList.toggle('oculto', temMaterias);
  document.getElementById('area-boletim').classList.toggle('oculto', !temMaterias);
  document.getElementById('acoes-boletim').classList.toggle('oculto', ano === null);
  if (!ano) return;

  seletorAno.replaceChildren(
    ...anos.anosOrdenados(dados).map((item) => new Option(item.ano, item.id))
  );
  seletorAno.value = ano.id;

  document.getElementById('titulo-boletim').textContent = `Boletim ${ano.ano}`;
  document.title = `Boletim ${ano.ano} — ${perfil.nome}`; // nome do PDF ao imprimir
  if (!temMaterias) return;

  const periodos = ano.regras.periodos;

  // Cabeçalho
  const thMateria = criarCelula('th', 'Matéria');
  thMateria.scope = 'col';
  document.getElementById('cabecalho-tabela').replaceChildren(
    thMateria,
    ...periodos.map((periodo) => criarTitulo(periodo.nome, periodo.total)),
    criarTitulo('Total', totalDoAno(ano.regras)),
    criarCelula('th', 'Situação')
  );

  // Uma linha por matéria (em ordem alfabética)
  const materias = [...ano.materias].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const colunas = periodos.map(() => []); // notas de cada período, para a média do rodapé
  const totais = [];

  const linhas = materias.map((materia) => {
    const linha = document.createElement('tr');
    linha.append(criarCelula('td', materia.nome, 'celula-nome-boletim'));

    periodos.forEach((periodo, posicao) => {
      const resumo = resumoDoPeriodo(ano, periodo.id, materia.id);
      linha.append(criarCelulaNota(resumo));
      if (temNotas(resumo)) colunas[posicao].push(resumo.conquistados);
    });

    const resumoAno = resumoDoAno(ano, materia.id);
    const celulaTotal = criarCelulaNota(resumoAno);
    celulaTotal.classList.add('celula-total');
    linha.append(celulaTotal);
    if (temNotas(resumoAno)) totais.push(resumoAno.conquistados);

    const celulaSituacao = document.createElement('td');
    celulaSituacao.append(criarEtiqueta(resumoAno.situacao, 'ano'));
    linha.append(celulaSituacao);
    return linha;
  });
  document.getElementById('corpo-tabela').replaceChildren(...linhas);

  // Rodapé: média de cada coluna
  const media = (valores) => {
    const resultado = mediaSimples(valores);
    return resultado === null ? '–' : formatarNota(resultado);
  };
  document.getElementById('rodape-tabela').replaceChildren(
    criarCelula('th', 'Média das matérias'),
    ...colunas.map((valores) => criarCelula('td', media(valores), 'numerica')),
    criarCelula('td', media(totais), 'numerica celula-total'),
    criarCelula('td', '')
  );
}

/* ------------------------------- Início ------------------------------- */

async function iniciar() {
  perfil = await exigirPerfil();
  if (!perfil) return;
  await montarMenu(perfil);

  document.getElementById('dono-boletim').textContent =
    [perfil.nome, perfil.escola].filter(Boolean).join(' · ');

  dados = await anos.carregarDados(perfil.id);
  // ?ano=... no endereço (vindo do Histórico) ou o ano selecionado
  const pedido = new URLSearchParams(window.location.search).get('ano');
  ano = dados.anos.find((item) => item.id === pedido) ?? anos.anoSelecionado(dados);

  seletorAno.addEventListener('change', async () => {
    await anos.selecionarAno(perfil.id, seletorAno.value);
    dados = await anos.carregarDados(perfil.id);
    ano = anos.buscarAno(dados, seletorAno.value);
    history.replaceState(null, '', `boletim.html?ano=${ano.id}`);
    desenhar();
  });
  // window.print() abre a janela de impressão do navegador
  // (dá para escolher "Salvar como PDF")
  document.getElementById('botao-imprimir').addEventListener('click', () => window.print());

  desenhar();
}

iniciar();
