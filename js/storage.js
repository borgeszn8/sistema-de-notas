/*
 * storage.js
 * ------------------------------------------------------------------
 * ÚNICO arquivo do sistema que mexe com localStorage e sessionStorage.
 *
 * Nenhum outro arquivo deve chamar localStorage diretamente. Assim,
 * quando trocarmos por um back-end (Node.js + SQLite), só este
 * arquivo muda: em vez de localStorage, as funções farão fetch().
 *
 * Por isso todas as funções exportadas são "async": hoje elas
 * respondem na hora, mas o fetch() demora. Quem usa já escreve
 * "await listarPerfis()" e não vai precisar mudar nada depois.
 * ------------------------------------------------------------------
 */

const CHAVE_VERSAO = 'notas.versao';
const CHAVE_PERFIS = 'notas.perfis';
const CHAVE_SESSAO = 'notas.sessao';
const VERSAO_ATUAL = 1;

// Cada perfil tem a sua própria chave: notas.dados.u_abc123
function chaveDados(idPerfil) {
  return `notas.dados.${idPerfil}`;
}

// O localStorage só guarda TEXTO. Para guardar objetos, usamos
// JSON.stringify (objeto -> texto) e JSON.parse (texto -> objeto).
function lerJSON(armazenamento, chave, valorPadrao) {
  const texto = armazenamento.getItem(chave);
  if (texto === null) return valorPadrao; // a chave ainda não existe

  try {
    return JSON.parse(texto);
  } catch (erro) {
    // Alguém editou o texto à mão e quebrou o JSON
    console.error(`Dado corrompido na chave "${chave}"`, erro);
    return valorPadrao;
  }
}

function gravarJSON(armazenamento, chave, valor) {
  armazenamento.setItem(chave, JSON.stringify(valor));
}

// Guarda a versão do formato dos dados. Se um dia mudarmos o formato,
// saberemos quais dados são antigos e precisam ser convertidos.
function garantirVersao() {
  if (localStorage.getItem(CHAVE_VERSAO) === null) {
    gravarJSON(localStorage, CHAVE_VERSAO, VERSAO_ATUAL);
  }
}

/* ============================ Perfis ============================ */

export async function listarPerfis() {
  garantirVersao();
  return lerJSON(localStorage, CHAVE_PERFIS, []);
}

export async function buscarPerfil(idPerfil) {
  const perfis = await listarPerfis();
  return perfis.find((perfil) => perfil.id === idPerfil) ?? null;
}

// Cria o perfil e, junto, os dados iniciais dele (configurações etc.)
export async function inserirPerfil(perfil, dadosIniciais) {
  const perfis = await listarPerfis();
  perfis.push(perfil);
  gravarJSON(localStorage, CHAVE_PERFIS, perfis);
  gravarJSON(localStorage, chaveDados(perfil.id), dadosIniciais);
  return perfil;
}

export async function alterarPerfil(idPerfil, mudancas) {
  const perfis = await listarPerfis();
  const posicao = perfis.findIndex((perfil) => perfil.id === idPerfil);
  if (posicao === -1) throw new Error('Perfil não encontrado.');

  // "..." (spread) copia os campos antigos e depois sobrescreve com os novos.
  // Repetimos o id no fim para ninguém conseguir trocá-lo sem querer.
  perfis[posicao] = { ...perfis[posicao], ...mudancas, id: idPerfil };
  gravarJSON(localStorage, CHAVE_PERFIS, perfis);
  return perfis[posicao];
}

export async function removerPerfil(idPerfil) {
  const perfis = await listarPerfis();
  const restantes = perfis.filter((perfil) => perfil.id !== idPerfil);
  gravarJSON(localStorage, CHAVE_PERFIS, restantes);
  localStorage.removeItem(chaveDados(idPerfil));
}

/* ===================== Dados de cada perfil ===================== */

export async function lerDados(idPerfil) {
  return lerJSON(localStorage, chaveDados(idPerfil), null);
}

export async function salvarDados(idPerfil, dados) {
  gravarJSON(localStorage, chaveDados(idPerfil), dados);
}

/* ===================== Backup completo (etapa 6) ===================== */

// Troca TODOS os perfis e dados pelos da lista [{ perfil, dados }].
// Usado para restaurar um backup completo.
export async function substituirTudo(itens) {
  const atuais = await listarPerfis();
  for (const perfil of atuais) localStorage.removeItem(chaveDados(perfil.id));

  gravarJSON(localStorage, CHAVE_PERFIS, itens.map((item) => item.perfil));
  for (const item of itens) gravarJSON(localStorage, chaveDados(item.perfil.id), item.dados);
  await apagarSessao();
}

/* ============================ Sessão ============================ */
// sessionStorage: apagado quando o navegador fecha.
// localStorage:   continua lá ("lembrar de mim neste computador").

export async function lerSessao() {
  return (
    lerJSON(sessionStorage, CHAVE_SESSAO, null) ??
    lerJSON(localStorage, CHAVE_SESSAO, null)
  );
}

export async function salvarSessao(sessao) {
  await apagarSessao(); // evita ter uma sessão em cada lugar
  const destino = sessao.lembrar ? localStorage : sessionStorage;
  gravarJSON(destino, CHAVE_SESSAO, sessao);
}

export async function apagarSessao() {
  sessionStorage.removeItem(CHAVE_SESSAO);
  localStorage.removeItem(CHAVE_SESSAO);
}
