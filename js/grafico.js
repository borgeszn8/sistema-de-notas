/*
 * grafico.js — o gráfico de barras do painel, usando Chart.js.
 *
 * O Chart.js é carregado no painel.html por um <script> comum (não
 * é módulo), e ele cria uma variável global: window.Chart.
 *
 * Toda a "conversa" com o Chart.js fica aqui. Se um dia trocarmos de
 * biblioteca de gráficos, só este arquivo muda.
 */

import { formatarNumero } from './formato.js';

let graficoAtual = null;

// Lê uma variável do CSS (ex.: --texto-suave) para o gráfico usar as
// mesmas cores do tema claro/escuro
function corDoTema(variavel) {
  return getComputedStyle(document.documentElement).getPropertyValue(variavel).trim();
}

/*
 * dados = {
 *   rotulos: ['Matemática', 'Física', ...],
 *   valores: [24.3, 18.7, ...],     // pontos conquistados
 *   cores:   ['#3b82f6', ...],      // cor de cada matéria
 *   media: 24,                      // onde fica a linha
 *   maximo: 40,                     // topo do eixo
 * }
 */
export function desenharGraficoNotas(canvas, dados) {
  if (!window.Chart) {
    canvas.replaceWith('Não foi possível carregar o gráfico (sem internet?).');
    return;
  }

  // Um canvas só pode ter um gráfico: apaga o anterior antes de desenhar
  graficoAtual?.destroy();

  const corTexto = corDoTema('--texto-suave');
  const corGrade = corDoTema('--borda');
  const corLinha = corDoTema('--texto');

  graficoAtual = new window.Chart(canvas, {
    data: {
      labels: dados.rotulos,
      datasets: [
        {
          type: 'bar',
          label: 'Pontos conquistados',
          data: dados.valores,
          backgroundColor: dados.cores,
          borderRadius: 6,
          maxBarThickness: 48,
          order: 2, // desenhado embaixo da linha
        },
        {
          // A linha da média é um segundo conjunto de dados, do tipo
          // "line", com o mesmo valor em todas as matérias
          type: 'line',
          label: `Média (${formatarNumero(dados.media)})`,
          data: dados.rotulos.map(() => dados.media),
          borderColor: corLinha,
          borderWidth: 2,
          borderDash: [6, 4],
          pointRadius: 0,
          order: 1,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false, // a altura vem do CSS
      scales: {
        y: {
          beginAtZero: true,
          max: dados.maximo,
          ticks: { color: corTexto, callback: (valor) => formatarNumero(valor) },
          grid: { color: corGrade },
        },
        x: {
          ticks: {
            color: corTexto,
            // Nomes grandes viram "Arquitetura e Org…" no eixo
            callback(indice) {
              const nome = dados.rotulos[indice];
              return nome.length > 14 ? `${nome.slice(0, 13)}…` : nome;
            },
          },
          grid: { display: false },
        },
      },
      plugins: {
        // Na legenda só a linha da média: cada barra tem uma cor
        // diferente, então um quadradinho de "Pontos" confundiria
        legend: { labels: { color: corTexto, filter: (item) => item.datasetIndex === 1 } },
        tooltip: {
          callbacks: {
            // O balão mostra o nome completo e o número com vírgula
            title: (itens) => dados.rotulos[itens[0].dataIndex],
            label: (item) => `${item.dataset.label}: ${formatarNumero(item.parsed.y)}`,
          },
        },
      },
    },
  });
}
