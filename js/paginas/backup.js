/*
 * paginas/backup.js — baixar e restaurar backups.
 * As regras (formato, validação) ficam no backup.js; aqui só a tela.
 */

import { exigirPerfil } from '../perfis.js';
import { montarMenu } from '../menu.js';
import { mostrarMensagem, baixarJSON, lerArquivoEscolhido } from '../ui.js';
import * as backup from '../backup.js';

const mensagem = document.getElementById('mensagem');

let perfil = null;

// Roda uma ação e mostra o erro dela, se der erro
async function tentar(acao) {
  mostrarMensagem(mensagem, '');
  try {
    await acao();
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
  }
  // Rola até a mensagem para a pessoa ver o resultado
  mensagem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function exportarMeus() {
  const arquivo = await backup.gerarBackupPerfil(perfil.id);
  baixarJSON(arquivo, backup.nomeDoArquivo(arquivo));
  mostrarMensagem(mensagem, 'Backup baixado. Confira a pasta Downloads.', 'sucesso');
}

async function exportarTudo() {
  const arquivo = await backup.gerarBackupCompleto();
  baixarJSON(arquivo, backup.nomeDoArquivo(arquivo));
  mostrarMensagem(mensagem, `Backup completo baixado (${arquivo.perfis.length} perfil(is)).`, 'sucesso');
}

async function restaurarMeus() {
  const texto = await lerArquivoEscolhido(document.getElementById('arquivo-meus'));
  const lido = backup.lerBackup(texto); // confere tudo antes de perguntar

  const certeza = confirm(
    `Trocar TODAS as notas de "${perfil.nome}" pelas do arquivo?\n\n` +
    `No arquivo: ${backup.descreverBackup(lido)}.\n\nNão dá para desfazer.`
  );
  if (!certeza) return;

  await backup.restaurarNoPerfil(perfil.id, lido);
  mostrarMensagem(mensagem, 'Dados restaurados.', 'sucesso');
}

async function restaurarTudo() {
  const texto = await lerArquivoEscolhido(document.getElementById('arquivo-tudo'));
  const lido = backup.lerBackup(texto);

  const certeza = confirm(
    'APAGAR todos os perfis deste computador e colocar os do arquivo no lugar?\n\n' +
    `No arquivo: ${backup.descreverBackup(lido)}.\n\nNão dá para desfazer.`
  );
  if (!certeza) return;

  await backup.restaurarTudo(lido);
  // A sessão foi encerrada: volta para "Quem é você?"
  window.location.replace('index.html');
}

async function iniciar() {
  perfil = await exigirPerfil();
  if (!perfil) return;
  await montarMenu(perfil);

  document.getElementById('nome-perfil').textContent = perfil.nome;
  document.getElementById('exportar-meus').addEventListener('click', () => tentar(exportarMeus));
  document.getElementById('exportar-tudo').addEventListener('click', () => tentar(exportarTudo));
  document.getElementById('restaurar-meus').addEventListener('click', () => tentar(restaurarMeus));
  document.getElementById('restaurar-tudo').addEventListener('click', () => tentar(restaurarTudo));
}

iniciar();
