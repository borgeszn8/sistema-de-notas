/*
 * menu.js — monta o topo (menu) igual em todas as páginas.
 *
 * Em vez de copiar o HTML do menu em cada página, cada página tem só
 * um <header id="topo"></header> vazio, e esta função o preenche.
 * Para adicionar uma página nova ao menu, basta mexer na lista PAGINAS.
 */

import { sair } from './perfis.js';
import { carregarTema, alternarTema, temaVisivel } from './tema.js';
import { criarAvatar } from './ui.js';

// As outras páginas (Matérias, Boletim...) entram aqui nas próximas etapas
const PAGINAS = [
  { arquivo: 'painel.html', titulo: 'Painel' },
  { arquivo: 'materias.html', titulo: 'Matérias' },
  { arquivo: 'boletim.html', titulo: 'Boletim' },
  { arquivo: 'historico.html', titulo: 'Histórico' },
  { arquivo: 'configuracoes.html', titulo: 'Configurações' },
  { arquivo: 'backup.html', titulo: 'Backup' },
  { arquivo: 'conta.html', titulo: 'Meu perfil' },
];

function iconeTema() {
  return temaVisivel() === 'escuro' ? '☀️' : '🌙';
}

export async function montarMenu(perfil) {
  await carregarTema(perfil.id);

  const topo = document.getElementById('topo');
  topo.className = 'topo';

  // O innerHTML aqui só tem texto FIXO, escrito por nós. Os dados do
  // perfil (nome, cor) entram depois, via textContent/createElement.
  topo.innerHTML = `
    <div class="topo-conteudo">
      <a class="marca" href="painel.html">📘 Minhas Notas</a>
      <nav class="navegacao" aria-label="Menu principal"></nav>
      <div class="topo-acoes">
        <a class="perfil-topo" href="conta.html" title="Meu perfil"></a>
        <span class="nome-topo"></span>
        <button type="button" class="botao-icone" data-acao="tema"></button>
        <button type="button" class="botao botao-secundario" data-acao="trocar">Trocar de perfil</button>
      </div>
    </div>
  `;

  // Links do menu
  const paginaAtual = window.location.pathname.split('/').pop() || 'index.html';
  const navegacao = topo.querySelector('.navegacao');
  for (const pagina of PAGINAS) {
    const link = document.createElement('a');
    link.href = pagina.arquivo;
    link.textContent = pagina.titulo;
    if (pagina.arquivo === paginaAtual) link.setAttribute('aria-current', 'page');
    navegacao.append(link);
  }

  // Avatar e nome
  topo.querySelector('.perfil-topo').append(criarAvatar(perfil, true));
  topo.querySelector('.nome-topo').textContent = perfil.nome;

  // Botão de tema
  const botaoTema = topo.querySelector('[data-acao="tema"]');
  botaoTema.textContent = iconeTema();
  botaoTema.setAttribute('aria-label', 'Alternar tema claro/escuro');
  botaoTema.addEventListener('click', async () => {
    await alternarTema(perfil.id);
    botaoTema.textContent = iconeTema();
    // Avisa a página (quem quiser escuta). O painel usa isso para
    // redesenhar o gráfico com as cores do tema novo.
    document.dispatchEvent(new CustomEvent('tema-alterado'));
  });

  // Trocar de perfil = encerrar a sessão e voltar para "Quem é você?"
  topo.querySelector('[data-acao="trocar"]').addEventListener('click', async () => {
    await sair();
    window.location.href = 'index.html';
  });
}
