/*
 * paginas/historico.js — resumo de todos os anos letivos.
 *
 * 1. Um cartão por ano: média geral, quantas matérias com média
 *    garantida, em andamento e que não alcançam mais.
 * 2. Uma tabela "matéria x ano" para comparar a evolução.
 */

import { exigirPerfil } from '../perfis.js';
import { montarMenu } from '../menu.js';
import * as anos from '../anos.js';
import { resumoDoAno, totalDoAno, mediaSimples, temNotas } from '../calculos.js';
import { formatarNumero, formatarNota } from '../formato.js';

/* ----------------------------- Um ano ----------------------------- */

// Junta os números de um ano inteiro
function resumirAno(ano) {
  const resumos = ano.materias.map((materia) => ({ materia, resumo: resumoDoAno(ano, materia.id) }));
  const comNotas = resumos.filter((item) => temNotas(item.resumo));
  const contar = (situacao) => resumos.filter((item) => item.resumo.situacao === situacao).length;

  // Melhor e pior matéria (só entre as que têm notas)
  const ordenadas = [...comNotas].sort((a, b) => b.resumo.conquistados - a.resumo.conquistados);

  return {
    quantidade: ano.materias.length,
    mediaGeral: mediaSimples(comNotas.map((item) => item.resumo.conquistados)),
    garantidas: contar('garantida'),
    naoAlcancam: contar('naoAlcanca'),
    emAndamento: resumos.length - contar('garantida') - contar('naoAlcanca'),
    melhor: ordenadas[0] ?? null,
    pior: ordenadas.length > 1 ? ordenadas.at(-1) : null,
  };
}

function criarLinhaInfo(rotulo, valor) {
  const grupo = document.createElement('div');
  const termo = document.createElement('dt');
  termo.textContent = rotulo;
  const definicao = document.createElement('dd');
  definicao.textContent = valor;
  grupo.append(termo, definicao);
  return grupo;
}

function criarCartaoAno(ano) {
  const r = resumirAno(ano);
  const total = formatarNumero(totalDoAno(ano.regras));

  const cartao = document.createElement('section');
  cartao.className = 'cartao cartao-ano';

  const titulo = document.createElement('h2');
  titulo.textContent = ano.ano;

  const numeros = document.createElement('dl');
  numeros.className = 'numeros-atencao';
  numeros.append(
    criarLinhaInfo('Média geral', r.mediaGeral === null ? '–' : `${formatarNota(r.mediaGeral)} / ${total}`),
    criarLinhaInfo('Matérias', String(r.quantidade))
  );

  const situacoes = document.createElement('p');
  situacoes.className = 'texto-suave';
  situacoes.textContent =
    `${r.garantidas} com média garantida · ${r.emAndamento} em andamento · ${r.naoAlcancam} não alcançam mais`;

  cartao.append(titulo, numeros, situacoes);

  if (r.melhor) {
    const destaques = document.createElement('p');
    destaques.className = 'texto-suave';
    destaques.textContent = `Melhor: ${r.melhor.materia.nome} (${formatarNota(r.melhor.resumo.conquistados)})` +
      (r.pior ? ` · Mais baixa: ${r.pior.materia.nome} (${formatarNota(r.pior.resumo.conquistados)})` : '');
    cartao.append(destaques);
  }

  const link = document.createElement('a');
  link.className = 'botao botao-secundario botao-pequeno';
  link.href = `boletim.html?ano=${ano.id}`;
  link.textContent = 'Ver boletim';
  cartao.append(link);
  return cartao;
}

/* ------------------------ Tabela matéria x ano ------------------------ */

// Chave para juntar "Matemática" de 2026 com "matemática" de 2027
function chaveDoNome(nome) {
  return nome.trim().toLocaleLowerCase('pt-BR');
}

function desenharComparacao(listaDeAnos) {
  // Do mais antigo para o mais novo, como uma linha do tempo
  const crescente = [...listaDeAnos].sort((a, b) => a.ano - b.ano);

  // Map: chave do nome -> { nome, porAno: Map(idAno -> resumo) }
  const linhas = new Map();
  for (const ano of crescente) {
    for (const materia of ano.materias) {
      const chave = chaveDoNome(materia.nome);
      if (!linhas.has(chave)) linhas.set(chave, { nome: materia.nome, porAno: new Map() });
      linhas.get(chave).porAno.set(ano.id, resumoDoAno(ano, materia.id));
    }
  }

  const cabecalho = [document.createElement('th')];
  cabecalho[0].textContent = 'Matéria';
  for (const ano of crescente) {
    const th = document.createElement('th');
    th.className = 'numerica';
    th.textContent = ano.ano;
    cabecalho.push(th);
  }
  document.getElementById('cabecalho-comparacao').replaceChildren(...cabecalho);

  const ordenadas = [...linhas.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  document.getElementById('corpo-comparacao').replaceChildren(...ordenadas.map((linha) => {
    const tr = document.createElement('tr');
    const nome = document.createElement('td');
    nome.textContent = linha.nome;
    tr.append(nome);

    for (const ano of crescente) {
      const td = document.createElement('td');
      td.className = 'numerica';
      const resumo = linha.porAno.get(ano.id);
      if (!resumo) {
        td.textContent = ''; // a matéria não existia nesse ano
      } else if (!temNotas(resumo)) {
        td.textContent = '–';
      } else {
        td.textContent = formatarNota(resumo.conquistados);
        if (resumo.situacao === 'garantida') td.classList.add('nota-ok');
        if (resumo.situacao === 'naoAlcanca') td.classList.add('nota-baixa');
      }
      tr.append(td);
    }
    return tr;
  }));
}

/* ------------------------------- Início ------------------------------- */

async function iniciar() {
  const perfil = await exigirPerfil();
  if (!perfil) return;
  await montarMenu(perfil);

  const dados = await anos.carregarDados(perfil.id);
  const lista = anos.anosOrdenados(dados);

  document.getElementById('aviso-vazio').classList.toggle('oculto', lista.length > 0);
  document.getElementById('lista-anos').replaceChildren(...lista.map(criarCartaoAno));

  const temMaterias = lista.some((ano) => ano.materias.length > 0);
  document.getElementById('area-comparacao').classList.toggle('oculto', !temMaterias);
  if (temMaterias) desenharComparacao(lista);
}

iniciar();
