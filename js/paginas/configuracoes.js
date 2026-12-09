/*
 * paginas/configuracoes.js — editar as regras de nota.
 *
 * Dá para editar duas coisas com o MESMO formulário:
 *   - o "modelo para anos novos" (dados.configuracoes)
 *   - as regras de um ano que já existe (ano.regras)
 */

import { exigirPerfil } from '../perfis.js';
import { montarMenu } from '../menu.js';
import { mostrarMensagem } from '../ui.js';
import { lerNumero, formatarNumero, formatarPercentual } from '../formato.js';
import { somar, ehNumero } from '../calculos.js';
import { TIPOS_PERIODO, criarPeriodosPadrao, criarConfiguracoesPadrao } from '../padroes.js';
import * as anos from '../anos.js';

const VALOR_MODELO = 'modelo';

const formulario = document.getElementById('form-regras');
const seletorAlvo = document.getElementById('alvo');
const dicaAlvo = document.getElementById('dica-alvo');
const seletorTipo = document.getElementById('tipo-periodo');
const dicaTipo = document.getElementById('dica-tipo');
const linhasPeriodos = document.getElementById('linhas-periodos');
const campoMediaAno = document.getElementById('media-ano');
const resumoAno = document.getElementById('resumo-ano');
const mensagem = document.getElementById('mensagem-regras');
const botaoRestaurar = document.getElementById('restaurar');

let perfil = null;
let dados = null;

function editandoModelo() {
  return seletorAlvo.value === VALOR_MODELO;
}

function anoEditado() {
  return editandoModelo() ? null : anos.buscarAno(dados, seletorAlvo.value);
}

/* --------------------------- Seletores --------------------------- */

function preencherSeletorTipo() {
  // Object.entries transforma { trimestre: {...} } em [['trimestre', {...}], ...]
  for (const [valor, tipo] of Object.entries(TIPOS_PERIODO)) {
    seletorTipo.append(new Option(tipo.rotulo, valor));
  }
}

function preencherSeletorAlvo(valorEscolhido) {
  seletorAlvo.replaceChildren(new Option('Modelo para anos novos', VALOR_MODELO));
  for (const ano of anos.anosOrdenados(dados)) {
    seletorAlvo.append(new Option(`Ano letivo ${ano.ano}`, ano.id));
  }
  seletorAlvo.value = valorEscolhido;
}

/* ------------------- Linhas dos períodos ------------------- */

function criarCampo(campo, valor, rotulo) {
  const entrada = document.createElement('input');
  entrada.dataset.campo = campo; // vira o atributo data-campo="..."
  entrada.value = valor;
  entrada.autocomplete = 'off';
  entrada.setAttribute('aria-label', rotulo);
  if (campo !== 'nome') entrada.inputMode = 'decimal'; // teclado numérico no celular
  return entrada;
}

function criarLinhaPeriodo(periodo) {
  const linha = document.createElement('div');
  linha.className = 'linha-periodo';
  linha.append(
    criarCampo('nome', periodo.nome, 'Nome do período'),
    criarCampo('total', formatarNumero(periodo.total), `Total de pontos do ${periodo.nome}`),
    criarCampo('media', formatarNumero(periodo.media), `Média mínima do ${periodo.nome}`)
  );
  return linha;
}

function desenharPeriodos(periodos) {
  linhasPeriodos.replaceChildren(...periodos.map(criarLinhaPeriodo));
}

/* --------------------- Formulário <-> regras --------------------- */

function preencherFormulario(regras) {
  seletorTipo.value = regras.tipoPeriodo;
  desenharPeriodos(regras.periodos);
  campoMediaAno.value = formatarNumero(regras.mediaAno);
  atualizarResumo();
}

// Lê a tela e monta um objeto de regras (os números podem vir
// null ou NaN se a pessoa digitou errado; a validação avisa)
function lerFormulario() {
  const linhas = [...linhasPeriodos.children];
  return {
    tipoPeriodo: seletorTipo.value,
    mediaAno: lerNumero(campoMediaAno.value),
    periodos: linhas.map((linha) => ({
      nome: linha.querySelector('[data-campo="nome"]').value,
      total: lerNumero(linha.querySelector('[data-campo="total"]').value),
      media: lerNumero(linha.querySelector('[data-campo="media"]').value),
    })),
  };
}

// Mostra "Total do ano: 100 pontos · média 60 (60%)" enquanto digita
function atualizarResumo() {
  const regras = lerFormulario();
  const totais = regras.periodos.map((periodo) => periodo.total);

  if (!totais.every(ehNumero)) {
    resumoAno.textContent = 'Total do ano: confira os totais dos períodos.';
    return;
  }

  const total = somar(totais);
  let texto = `Total do ano: ${formatarNumero(total)} pontos`;
  if (ehNumero(regras.mediaAno) && total > 0) {
    texto += ` · média ${formatarNumero(regras.mediaAno)} (${formatarPercentual(regras.mediaAno / total)})`;
  }
  resumoAno.textContent = texto;
}

function mostrarAlvo() {
  mostrarMensagem(mensagem, '');
  const ano = anoEditado();

  if (ano) {
    dicaAlvo.textContent = `As mudanças valem só para ${ano.ano}.`;
    const temAvaliacoes = anos.contarAvaliacoesDoAno(ano) > 0;
    seletorTipo.disabled = temAvaliacoes;
    dicaTipo.classList.toggle('oculto', !temAvaliacoes);
    preencherFormulario(ano.regras);
  } else {
    dicaAlvo.textContent =
      'Usado quando você cria um ano letivo novo. Não muda os anos que já existem.';
    seletorTipo.disabled = false;
    dicaTipo.classList.add('oculto');
    preencherFormulario(dados.configuracoes);
  }
}

/* ---------------------------- Eventos ---------------------------- */

// Trocou trimestre/bimestre: coloca os valores sugeridos do novo tipo
function aoTrocarTipo() {
  desenharPeriodos(criarPeriodosPadrao(seletorTipo.value));
  atualizarResumo();
}

function aoRestaurar() {
  preencherFormulario(criarConfiguracoesPadrao());
  mostrarMensagem(mensagem, 'Valores padrão colocados. Clique em Salvar para confirmar.', 'sucesso');
}

async function aoSalvar(evento) {
  evento.preventDefault();
  const regras = lerFormulario();

  try {
    if (editandoModelo()) {
      await anos.salvarModelo(perfil.id, regras);
    } else {
      await anos.salvarRegrasDoAno(perfil.id, seletorAlvo.value, regras);
    }
    dados = await anos.carregarDados(perfil.id);
    mostrarMensagem(mensagem, 'Regras salvas.', 'sucesso');
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
  }
}

async function iniciar() {
  perfil = await exigirPerfil();
  if (!perfil) return;
  await montarMenu(perfil);

  dados = await anos.carregarDados(perfil.id);
  preencherSeletorTipo();

  // Começa editando o ano selecionado; sem anos, o modelo
  const ano = anos.anoSelecionado(dados);
  preencherSeletorAlvo(ano ? ano.id : VALOR_MODELO);
  mostrarAlvo();

  seletorAlvo.addEventListener('change', mostrarAlvo);
  seletorTipo.addEventListener('change', aoTrocarTipo);
  // "input" dispara a cada tecla. Um ouvinte só no formulário pega
  // todos os campos, até os que são criados depois (event delegation).
  formulario.addEventListener('input', atualizarResumo);
  formulario.addEventListener('submit', aoSalvar);
  botaoRestaurar.addEventListener('click', aoRestaurar);
}

iniciar();
