/*
 * paginas/inicio.js — tela "Quem é você?" (index.html)
 */

import { listarPerfis, criarPerfil, entrar, perfilAtual } from '../perfis.js';
import { criarAvatar, mostrarMensagem, lerArquivoEscolhido } from '../ui.js';
import * as backup from '../backup.js';

// Pegamos os elementos da página uma vez só, no começo
const listaPerfis = document.getElementById('lista-perfis');
const semPerfis = document.getElementById('sem-perfis');
const caixaLembrar = document.getElementById('lembrar');
const formulario = document.getElementById('form-novo-perfil');
const mensagem = document.getElementById('mensagem-novo');
const campoNome = document.getElementById('novo-nome');
const botaoCancelar = document.getElementById('cancelar-novo');

async function entrarComo(perfil) {
  await entrar(perfil.id, caixaLembrar.checked);
  window.location.href = 'painel.html';
}

function criarCartaoPerfil(perfil) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'cartao-perfil';

  const nome = document.createElement('span');
  nome.className = 'cartao-perfil-nome';
  nome.textContent = perfil.nome;

  botao.append(criarAvatar(perfil), nome);

  if (perfil.escola) {
    const escola = document.createElement('span');
    escola.className = 'cartao-perfil-escola';
    escola.textContent = perfil.escola;
    botao.append(escola);
  }

  botao.addEventListener('click', () => entrarComo(perfil));
  return botao;
}

function criarCartaoNovoPerfil() {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'cartao-perfil cartao-novo-perfil';

  const icone = document.createElement('span');
  icone.className = 'avatar';
  icone.textContent = '+';

  const texto = document.createElement('span');
  texto.className = 'cartao-perfil-nome';
  texto.textContent = 'Novo perfil';

  botao.append(icone, texto);
  botao.addEventListener('click', abrirFormulario);
  return botao;
}

async function mostrarPerfis() {
  const perfis = await listarPerfis();

  listaPerfis.replaceChildren(); // limpa a lista antes de desenhar
  for (const perfil of perfis) {
    listaPerfis.append(criarCartaoPerfil(perfil));
  }
  listaPerfis.append(criarCartaoNovoPerfil());

  semPerfis.classList.toggle('oculto', perfis.length > 0);
  if (perfis.length === 0) abrirFormulario();
}

function abrirFormulario() {
  formulario.classList.remove('oculto');
  mostrarMensagem(mensagem, '');
  campoNome.focus();
}

function fecharFormulario() {
  formulario.reset();
  formulario.classList.add('oculto');
}

async function aoEnviarFormulario(evento) {
  // Sem isso, o navegador recarregaria a página ao enviar o formulário
  evento.preventDefault();

  // FormData lê todos os campos do formulário pelo atributo "name"
  const campos = new FormData(formulario);

  try {
    const perfil = await criarPerfil({
      nome: campos.get('nome'),
      escola: campos.get('escola'),
    });
    await entrarComo(perfil);
  } catch (erro) {
    // criarPerfil usa "throw new Error('...')" quando algo está errado
    mostrarMensagem(mensagem, erro.message);
    campoNome.focus();
  }
}

// Restaurar backup na tela inicial (ex.: computador novo, sem perfis)
async function aoRestaurar() {
  const mensagemRestaurar = document.getElementById('mensagem-restaurar');
  try {
    const texto = await lerArquivoEscolhido(document.getElementById('arquivo-backup'));
    const lido = backup.lerBackup(texto);

    if (lido.tipo === 'perfil') {
      const perfil = await backup.restaurarComoNovoPerfil(lido);
      await entrarComo(perfil);
      return;
    }

    const certeza = confirm(
      'APAGAR todos os perfis deste computador e colocar os do arquivo no lugar?\n\n' +
      `No arquivo: ${backup.descreverBackup(lido)}.`
    );
    if (!certeza) return;
    await backup.restaurarTudo(lido);
    window.location.reload();
  } catch (erro) {
    mostrarMensagem(mensagemRestaurar, erro.message);
  }
}

async function iniciar() {
  // Se já tem alguém conectado (lembrar de mim), vai direto ao painel
  if (await perfilAtual()) {
    window.location.replace('painel.html');
    return;
  }

  formulario.addEventListener('submit', aoEnviarFormulario);
  botaoCancelar.addEventListener('click', fecharFormulario);
  document.getElementById('botao-restaurar').addEventListener('click', aoRestaurar);
  await mostrarPerfis();
}

iniciar();
