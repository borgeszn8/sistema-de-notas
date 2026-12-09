/*
 * formato.js — converte números entre "jeito do usuário" e "jeito do JavaScript".
 *
 * O JavaScript só entende ponto como separador decimal: 10.5
 * No Brasil escrevemos com vírgula: 10,5
 *
 * Regra do sistema:
 *   - na TELA, aceitamos os dois jeitos e mostramos sempre com vírgula;
 *   - nos DADOS salvos, é sempre um número de verdade (10.5).
 */

// Lê o que a pessoa digitou. Devolve:
//   um número  -> se estiver certo ("10,5" -> 10.5, "10.5" -> 10.5)
//   null       -> se estiver vazio (ex.: nota que ainda não saiu)
//   NaN        -> se não for número ("dez", "10,5,3")
export function lerNumero(texto) {
  const limpo = String(texto ?? '').trim().replace(/\s/g, '');
  if (limpo === '') return null;

  let normalizado = limpo;
  if (limpo.includes(',')) {
    // Tem vírgula: é o jeito brasileiro. "1.234,5" -> "1234.5"
    normalizado = limpo.replace(/\./g, '').replace(',', '.');
  }

  // Expressão regular: opcionalmente "-", dígitos, e opcionalmente ".dígitos"
  if (!/^-?\d+(\.\d+)?$/.test(normalizado)) return NaN;
  return Number(normalizado);
}

// Intl.NumberFormat é o formatador que já vem no navegador.
// Criamos uma vez só e reutilizamos (é mais rápido).
const formatadorNumero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const formatadorNota = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const formatadorPercentual = new Intl.NumberFormat('pt-BR', {
  style: 'percent',
  maximumFractionDigits: 1,
});

function ehNumeroValido(valor) {
  return typeof valor === 'number' && Number.isFinite(valor);
}

// 30 -> "30"   |   8.5 -> "8,5"   (bom para totais e médias)
export function formatarNumero(valor) {
  return ehNumeroValido(valor) ? formatadorNumero.format(valor) : '–';
}

// 8.5 -> "8,50"   (bom para notas)
export function formatarNota(valor) {
  return ehNumeroValido(valor) ? formatadorNota.format(valor) : '–';
}

// 0.725 -> "72,5%"   (recebe uma fração: 1 = 100%)
export function formatarPercentual(fracao) {
  return ehNumeroValido(fracao) ? formatadorPercentual.format(fracao) : '–';
}

// "2026-03-15" -> "15/03/2026". (Sem usar new Date(), que pode mudar
// o dia por causa do fuso horário.)
export function formatarData(textoISO) {
  if (!textoISO) return '';
  const [ano, mes, dia] = textoISO.split('-');
  return `${dia}/${mes}/${ano}`;
}
