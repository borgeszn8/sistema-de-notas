/*
 * tema.js — modo claro/escuro, salvo por perfil.
 *
 * O tema é só um atributo no <html>: <html data-tema="escuro">.
 * O CSS (base.css) troca as variáveis de cor quando ele existe.
 */

import { lerDados, salvarDados } from './storage.js';

// tema: 'claro', 'escuro' ou null (segue o computador)
export function aplicarTema(tema) {
  if (tema === 'claro' || tema === 'escuro') {
    document.documentElement.dataset.tema = tema;
  } else {
    delete document.documentElement.dataset.tema;
  }
}

// Qual tema está aparecendo agora na tela?
export function temaVisivel() {
  const escolhido = document.documentElement.dataset.tema;
  if (escolhido) return escolhido;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
}

export async function carregarTema(idPerfil) {
  const dados = await lerDados(idPerfil);
  aplicarTema(dados?.preferencias?.tema ?? null);
}

export async function alternarTema(idPerfil) {
  const novoTema = temaVisivel() === 'escuro' ? 'claro' : 'escuro';
  aplicarTema(novoTema);

  const dados = await lerDados(idPerfil);
  if (dados) {
    dados.preferencias = { ...dados.preferencias, tema: novoTema };
    await salvarDados(idPerfil, dados);
  }
  return novoTema;
}
