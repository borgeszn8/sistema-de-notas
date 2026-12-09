/*
 * util.js — pequenas ferramentas usadas por vários arquivos.
 */

// Gera um id único, por exemplo gerarId('m_') -> "m_lq3k9x4f2ab".
// Date.now() muda a cada milissegundo, e o Math.random() garante que
// dois itens criados no mesmo instante não fiquem com o mesmo id.
export function gerarId(prefixo) {
  return prefixo + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// "  Lorenzo   Borges " -> "Lorenzo Borges"
export function limparTexto(texto) {
  return String(texto ?? '').trim().replace(/\s+/g, ' ');
}

// Compara ignorando maiúsculas/minúsculas: "Matemática" == "matemática"
export function mesmoTexto(a, b) {
  return a.toLocaleLowerCase('pt-BR') === b.toLocaleLowerCase('pt-BR');
}
