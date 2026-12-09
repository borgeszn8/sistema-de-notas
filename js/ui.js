/*
 * ui.js — pequenas funções de tela usadas por várias páginas.
 *
 * Regra de segurança importante: texto digitado pelo usuário vai em
 * .textContent, NUNCA em .innerHTML. Se alguém se chamasse
 * "<img src=x onerror=alert(1)>", o innerHTML executaria isso como
 * código. O textContent só mostra o texto, sem interpretar.
 */

import { SITUACOES, rotuloSituacao, arredondar } from './calculos.js';
import { formatarNumero, formatarPercentual } from './formato.js';

// "Lorenzo Borges" -> "LB"; "Ana" -> "A"
export function iniciais(nome) {
  return nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toLocaleUpperCase('pt-BR'))
    .join('');
}

export function criarAvatar(perfil, pequeno = false) {
  const avatar = document.createElement('span');
  avatar.className = pequeno ? 'avatar avatar-pequeno' : 'avatar';
  avatar.style.background = perfil.cor;
  avatar.textContent = iniciais(perfil.nome);
  avatar.setAttribute('aria-hidden', 'true'); // o nome já aparece ao lado
  return avatar;
}

// tipo: 'erro' ou 'sucesso'. Texto vazio esconde a mensagem.
export function mostrarMensagem(elemento, texto, tipo = 'erro') {
  elemento.textContent = texto;
  elemento.className = `mensagem mensagem-${tipo}`;
  elemento.classList.toggle('oculto', !texto);
}

/* ------------- Situação (usado na matéria e, depois, no painel) ------------- */

// Etiqueta colorida: <span class="etiqueta situacao-amarelo">Atenção</span>
export function preencherEtiqueta(elemento, situacao, escopo) {
  elemento.className = `etiqueta situacao-${SITUACOES[situacao].cor}`;
  elemento.textContent = rotuloSituacao(situacao, escopo);
}

export function criarEtiqueta(situacao, escopo) {
  const etiqueta = document.createElement('span');
  preencherEtiqueta(etiqueta, situacao, escopo);
  return etiqueta;
}

// Uma frase explicando o resumo, em português "de gente"
export function fraseSituacao(resumo) {
  const n = formatarNumero;
  switch (resumo.situacao) {
    case 'garantida':
      return `Você já tem ${n(resumo.conquistados)} pontos e a média é ${n(resumo.media)}. Média garantida!`;
    case 'semNotas':
      return `Nenhuma nota lançada ainda. Para a média, você precisa de ${n(resumo.media)} ` +
        `dos ${n(resumo.total)} pontos (${formatarPercentual(resumo.media / resumo.total)}).`;
    case 'naoAlcanca': {
      const faltariam = arredondar(resumo.faltaParaMedia - resumo.emAberto);
      // "1 ponto", mas "2 pontos" e "0,5 ponto"? Em português, só passa de 2 é plural de verdade
      const palavra = faltariam < 2 ? 'ponto' : 'pontos';
      return 'Mesmo tirando a nota máxima em tudo que falta, ficariam faltando ' +
        `${n(faltariam)} ${palavra} para a média.`;
    }
    default: // 'atencao' ou 'risco'
      return `Você precisa de ${n(resumo.faltaParaMedia)} dos ${n(resumo.emAberto)} pontos ` +
        `em aberto (${formatarPercentual(resumo.percentualNecessario)}).`;
  }
}

/* ------------------------- Arquivos (etapa 6) ------------------------- */

// Faz o navegador baixar um objeto como arquivo .json.
// Truque: cria um link invisível apontando para o conteúdo e "clica" nele.
export function baixarJSON(objeto, nomeDoArquivo) {
  const texto = JSON.stringify(objeto, null, 2); // 2 = com espaços, fácil de ler
  const arquivo = new Blob([texto], { type: 'application/json' });
  const endereco = URL.createObjectURL(arquivo);

  const link = document.createElement('a');
  link.href = endereco;
  link.download = nomeDoArquivo;
  link.click();

  // Libera a memória um pouco depois (se for na hora, alguns
  // navegadores cancelam o download)
  setTimeout(() => URL.revokeObjectURL(endereco), 1000);
}

// Lê o arquivo escolhido num <input type="file"> como texto
export async function lerArquivoEscolhido(campoArquivo) {
  const arquivo = campoArquivo.files[0];
  if (!arquivo) throw new Error('Escolha um arquivo primeiro.');
  return arquivo.text();
}
