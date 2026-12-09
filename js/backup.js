/*
 * backup.js — exportar e restaurar backups (.json).
 * ------------------------------------------------------------------
 * Os dados ficam só no navegador. Se alguém limpar o histórico ou
 * trocar de computador, tudo some. O backup é a cópia de segurança.
 *
 * Formato do arquivo (os dois tipos usam a mesma estrutura):
 * {
 *   "formato": "minhas-notas-backup",
 *   "versao": 1,
 *   "tipo": "perfil" | "completo",
 *   "exportadoEm": "2026-12-08T20:00:00.000Z",
 *   "perfis": [ { "perfil": {...}, "dados": {...} } ]
 * }
 *
 * REGRA DE OURO: um arquivo que vem de fora não é confiável. Pode
 * estar quebrado, ser de outro programa ou ter sido editado à mão.
 * Por isso conferimos TUDO antes de gravar (validarItem).
 * ------------------------------------------------------------------
 */

import * as storage from './storage.js';
import { gerarId, limparTexto, mesmoTexto } from './util.js';
import { ehNumero, validarRegras } from './calculos.js';
import { CORES_PERFIL, TIPOS_PERIODO } from './padroes.js';

const FORMATO = 'minhas-notas-backup';
const VERSAO_BACKUP = 1;

/* ============================== Exportar ============================== */

function montarBackup(tipo, itens) {
  return {
    formato: FORMATO,
    versao: VERSAO_BACKUP,
    tipo,
    exportadoEm: new Date().toISOString(),
    perfis: itens,
  };
}

export async function gerarBackupPerfil(idPerfil) {
  const perfil = await storage.buscarPerfil(idPerfil);
  const dados = await storage.lerDados(idPerfil);
  return montarBackup('perfil', [{ perfil, dados }]);
}

export async function gerarBackupCompleto() {
  const itens = [];
  for (const perfil of await storage.listarPerfis()) {
    itens.push({ perfil, dados: await storage.lerDados(perfil.id) });
  }
  return montarBackup('completo', itens);
}

// "Lorenzo Borges" -> "lorenzo-borges" (sem acento, sem espaço)
function paraNomeDeArquivo(texto) {
  return texto
    .normalize('NFD').replace(/[̀-ͯ]/g, '') // tira os acentos
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function nomeDoArquivo(backup) {
  const data = backup.exportadoEm.slice(0, 10); // "2026-12-08"
  const quem = backup.tipo === 'completo' ? 'todos' : paraNomeDeArquivo(backup.perfis[0].perfil.nome);
  return `minhas-notas-${quem}-${data}.json`;
}

/* ============================== Conferir ============================== */

const ehTexto = (valor) => typeof valor === 'string';
const ehObjeto = (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

function validarRegrasDoBackup(regras, onde) {
  if (!ehObjeto(regras) || !Array.isArray(regras.periodos)) return [`${onde}: regras ausentes.`];
  const erros = validarRegras(regras).map((erro) => `${onde}: ${erro}`);
  if (!TIPOS_PERIODO[regras.tipoPeriodo]) erros.push(`${onde}: tipo de período desconhecido.`);
  return erros;
}

function validarAno(ano) {
  if (!ehObjeto(ano) || !ehTexto(ano.id) || !Number.isInteger(ano.ano)) return ['um ano letivo está incompleto.'];
  const onde = `ano ${ano.ano}`;
  const erros = validarRegrasDoBackup(ano.regras, onde);
  if (erros.length > 0) return erros;

  if (!ano.regras.periodos.every((periodo) => ehTexto(periodo.id))) erros.push(`${onde}: período sem id.`);
  if (!Array.isArray(ano.materias)) return [...erros, `${onde}: lista de matérias ausente.`];
  for (const materia of ano.materias) {
    if (!ehObjeto(materia) || !ehTexto(materia.id) || !ehTexto(materia.nome) || !ehTexto(materia.cor)) {
      erros.push(`${onde}: uma matéria está incompleta.`);
    }
  }

  if (!ehObjeto(ano.lancamentos)) return [...erros, `${onde}: lançamentos ausentes.`];
  for (const porMateria of Object.values(ano.lancamentos)) {
    if (!ehObjeto(porMateria)) { erros.push(`${onde}: lançamentos com formato errado.`); continue; }
    for (const lancamento of Object.values(porMateria)) {
      if (!ehObjeto(lancamento) || !Array.isArray(lancamento.avaliacoes)) {
        erros.push(`${onde}: avaliações com formato errado.`);
        continue;
      }
      for (const av of lancamento.avaliacoes) {
        const valido = ehObjeto(av) && ehTexto(av.id) && ehTexto(av.nome) &&
          ehNumero(av.valorMaximo) && av.valorMaximo > 0 &&
          (av.nota === null || (ehNumero(av.nota) && av.nota >= 0 && av.nota <= av.valorMaximo));
        if (!valido) erros.push(`${onde}: avaliação "${av?.nome ?? '?'}" com valores errados.`);
      }
    }
  }
  return erros;
}

function validarItem(item) {
  if (!ehObjeto(item) || !ehObjeto(item.perfil) || !ehObjeto(item.dados)) return ['perfil incompleto.'];
  const { perfil, dados } = item;
  const erros = [];
  if (!ehTexto(perfil.id) || !ehTexto(perfil.nome) || limparTexto(perfil.nome) === '') erros.push('perfil sem nome.');
  erros.push(...validarRegrasDoBackup(dados.configuracoes, 'configurações'));
  if (!Array.isArray(dados.anos)) erros.push('lista de anos ausente.');
  else dados.anos.forEach((ano) => erros.push(...validarAno(ano)));
  return erros;
}

// Recebe o TEXTO do arquivo. Devolve o backup conferido ou "throw".
export function lerBackup(texto) {
  let backup;
  try {
    backup = JSON.parse(texto);
  } catch {
    throw new Error('Este arquivo não é um JSON válido.');
  }

  if (!ehObjeto(backup) || backup.formato !== FORMATO) {
    throw new Error('Este arquivo não é um backup do Minhas Notas.');
  }
  if (backup.versao > VERSAO_BACKUP) {
    throw new Error('Este backup foi feito por uma versão mais nova do sistema.');
  }
  if (!['perfil', 'completo'].includes(backup.tipo) || !Array.isArray(backup.perfis) || backup.perfis.length === 0) {
    throw new Error('O backup está vazio ou incompleto.');
  }

  const erros = backup.perfis.flatMap((item, posicao) => {
    const quem = ehTexto(item?.perfil?.nome) ? item.perfil.nome : `Perfil ${posicao + 1}`;
    return validarItem(item).map((erro) => `${quem}: ${erro}`);
  });
  if (erros.length > 0) {
    // Mostra no máximo 6 problemas para não virar um textão
    throw new Error(`O backup tem problemas:\n${erros.slice(0, 6).join('\n')}`);
  }

  const ids = backup.perfis.map((item) => item.perfil.id);
  if (new Set(ids).size !== ids.length) throw new Error('O backup tem perfis repetidos.');

  return backup;
}

// Garante os campos que versões antigas podem não ter
function completarDados(dados) {
  return {
    ...dados,
    preferencias: { tema: null, anoSelecionado: null, ...(ehObjeto(dados.preferencias) ? dados.preferencias : {}) },
  };
}

/* ============================== Restaurar ============================== */

// Troca os dados do perfil ATUAL pelos do backup (o nome continua o mesmo)
export async function restaurarNoPerfil(idPerfil, backup) {
  if (backup.tipo !== 'perfil') {
    throw new Error('Este é um backup completo (de todos os perfis). Use "Restaurar tudo".');
  }
  await storage.salvarDados(idPerfil, completarDados(backup.perfis[0].dados));
}

// Cria um perfil novo com os dados do backup (ex.: num computador novo)
export async function restaurarComoNovoPerfil(backup) {
  if (backup.tipo !== 'perfil') throw new Error('Este é um backup completo. Use "Restaurar tudo".');

  const { perfil, dados } = backup.perfis[0];
  const nome = limparTexto(perfil.nome);
  const existentes = await storage.listarPerfis();
  if (existentes.some((item) => mesmoTexto(item.nome, nome))) {
    throw new Error(
      `Já existe um perfil chamado "${nome}". Para trocar os dados dele, entre nele e use ` +
      'a página Backup → "Restaurar meus dados".'
    );
  }

  const novo = {
    id: gerarId('u_'),
    nome,
    escola: ehTexto(perfil.escola) ? limparTexto(perfil.escola) : '',
    cor: ehTexto(perfil.cor) ? perfil.cor : CORES_PERFIL[existentes.length % CORES_PERFIL.length],
    criadoEm: new Date().toISOString(),
  };
  return storage.inserirPerfil(novo, completarDados(dados));
}

// Troca TUDO (todos os perfis) pelo backup completo
export async function restaurarTudo(backup) {
  if (backup.tipo !== 'completo') {
    throw new Error('Este é o backup de um perfil só. Use "Restaurar meus dados".');
  }
  await storage.substituirTudo(
    backup.perfis.map(({ perfil, dados }) => ({ perfil, dados: completarDados(dados) }))
  );
}

// Um resumo para mostrar antes de confirmar: "Lorenzo (1 ano, 13 matérias)"
export function descreverBackup(backup) {
  return backup.perfis.map(({ perfil, dados }) => {
    const materias = dados.anos.reduce((soma, ano) => soma + ano.materias.length, 0);
    return `${perfil.nome} (${dados.anos.length} ano(s), ${materias} matéria(s))`;
  }).join(', ');
}
