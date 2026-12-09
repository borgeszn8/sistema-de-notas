/*
 * paginas/conta.js — "Meu perfil": editar nome/escola e excluir perfil.
 */

import { exigirPerfil, editarPerfil, excluirPerfil, confirmacaoConfere } from '../perfis.js';
import { montarMenu } from '../menu.js';
import { mostrarMensagem } from '../ui.js';

const formPerfil = document.getElementById('form-perfil');
const mensagemPerfil = document.getElementById('mensagem-perfil');
const campoNome = document.getElementById('perfil-nome');
const campoEscola = document.getElementById('perfil-escola');

const formExcluir = document.getElementById('form-excluir');
const nomeParaConfirmar = document.getElementById('nome-para-confirmar');
const campoConfirmar = document.getElementById('confirmar-nome');
const botaoExcluir = document.getElementById('botao-excluir');

// "let" porque o perfil muda quando você salva um nome novo
let perfil = null;

function preencherFormulario() {
  campoNome.value = perfil.nome;
  campoEscola.value = perfil.escola;
  nomeParaConfirmar.textContent = perfil.nome;
}

async function aoSalvar(evento) {
  evento.preventDefault();
  try {
    perfil = await editarPerfil(perfil.id, {
      nome: campoNome.value,
      escola: campoEscola.value,
    });
    preencherFormulario();
    await montarMenu(perfil); // atualiza nome e iniciais no topo
    mostrarMensagem(mensagemPerfil, 'Dados salvos.', 'sucesso');
  } catch (erro) {
    mostrarMensagem(mensagemPerfil, erro.message, 'erro');
  }
}

// O botão só fica ativo quando o nome digitado confere
function aoDigitarConfirmacao() {
  botaoExcluir.disabled = !confirmacaoConfere(perfil, campoConfirmar.value);
}

async function aoExcluir(evento) {
  evento.preventDefault();
  if (!confirmacaoConfere(perfil, campoConfirmar.value)) return;

  // confirm() mostra uma caixa com OK/Cancelar. É a segunda confirmação.
  const certeza = confirm(`Excluir o perfil "${perfil.nome}" e todas as notas? Não dá para desfazer.`);
  if (!certeza) return;

  await excluirPerfil(perfil.id);
  window.location.replace('index.html');
}

async function iniciar() {
  perfil = await exigirPerfil();
  if (!perfil) return;

  await montarMenu(perfil);
  preencherFormulario();

  formPerfil.addEventListener('submit', aoSalvar);
  campoConfirmar.addEventListener('input', aoDigitarConfirmacao);
  formExcluir.addEventListener('submit', aoExcluir);
}

iniciar();
