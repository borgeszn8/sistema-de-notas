/*
 * perfis.js
 * ------------------------------------------------------------------
 * Regras dos perfis: criar, entrar, trocar, editar e excluir.
 *
 * Este arquivo NÃO mexe na tela (não usa document) e NÃO mexe no
 * localStorage. Ele decide o que pode e o que não pode, e pede para o
 * storage.js guardar.
 * ------------------------------------------------------------------
 */

import * as storage from './storage.js';
import { criarConfiguracoesPadrao, CORES_PERFIL } from './padroes.js';
import { gerarId, limparTexto, mesmoTexto as mesmoNome } from './util.js';

export const TAMANHO_MAXIMO_NOME = 40;

// Devolve uma mensagem de erro, ou null se o nome estiver ok.
// idIgnorado: ao editar, o próprio perfil não conta como repetido.
function validarNome(nome, perfis, idIgnorado = null) {
  if (nome === '') return 'Digite um nome.';
  if (nome.length > TAMANHO_MAXIMO_NOME) {
    return `O nome pode ter no máximo ${TAMANHO_MAXIMO_NOME} letras.`;
  }
  const repetido = perfis.some(
    (perfil) => perfil.id !== idIgnorado && mesmoNome(perfil.nome, nome)
  );
  if (repetido) return 'Já existe um perfil com esse nome.';
  return null;
}

export async function listarPerfis() {
  return storage.listarPerfis();
}

export async function criarPerfil({ nome, escola }) {
  nome = limparTexto(nome);
  escola = limparTexto(escola);

  const perfis = await storage.listarPerfis();
  const erro = validarNome(nome, perfis);
  if (erro) throw new Error(erro);

  const perfil = {
    id: gerarId('u_'),
    nome,
    escola,
    cor: CORES_PERFIL[perfis.length % CORES_PERFIL.length],
    criadoEm: new Date().toISOString(),
  };

  const dadosIniciais = {
    preferencias: { tema: null, anoSelecionado: null }, // tema null = segue o computador
    configuracoes: criarConfiguracoesPadrao(),
    anos: [],
  };

  return storage.inserirPerfil(perfil, dadosIniciais);
}

export async function entrar(idPerfil, lembrar) {
  const perfil = await storage.buscarPerfil(idPerfil);
  if (!perfil) throw new Error('Perfil não encontrado.');

  await storage.salvarSessao({
    idPerfil,
    inicio: new Date().toISOString(),
    lembrar: Boolean(lembrar),
  });
}

export async function sair() {
  await storage.apagarSessao();
}

// Quem está usando agora? Devolve o perfil ou null.
export async function perfilAtual() {
  const sessao = await storage.lerSessao();
  if (!sessao) return null;

  const perfil = await storage.buscarPerfil(sessao.idPerfil);
  if (!perfil) {
    // A sessão aponta para um perfil que foi excluído: limpamos.
    await storage.apagarSessao();
    return null;
  }
  return perfil;
}

// Usado no começo de toda página que precisa de alguém escolhido.
// Sem perfil, volta para a tela "Quem é você?".
export async function exigirPerfil() {
  const perfil = await perfilAtual();
  if (!perfil) window.location.replace('index.html');
  return perfil;
}

export async function editarPerfil(idPerfil, { nome, escola }) {
  nome = limparTexto(nome);
  escola = limparTexto(escola);

  const perfis = await storage.listarPerfis();
  const erro = validarNome(nome, perfis, idPerfil);
  if (erro) throw new Error(erro);

  return storage.alterarPerfil(idPerfil, { nome, escola });
}

export async function excluirPerfil(idPerfil) {
  await storage.removerPerfil(idPerfil);

  const sessao = await storage.lerSessao();
  if (sessao?.idPerfil === idPerfil) await storage.apagarSessao();
}

// A confirmação de exclusão pede para digitar o nome do perfil
export function confirmacaoConfere(perfil, textoDigitado) {
  return mesmoNome(limparTexto(textoDigitado), perfil.nome);
}
