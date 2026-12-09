# Minhas Notas

Sistema para registrar e acompanhar notas escolares, feito com HTML, CSS e JavaScript puro.
Os dados ficam no navegador (localStorage), separados por perfil.

## Como abrir

1. Abra esta pasta no VS Code.
2. Instale a extensão **Live Server** (autor: Ritwick Dey).
3. Clique com o botão direito em `index.html` → **Open with Live Server**.

Não funciona abrindo o arquivo com duplo clique: os módulos JavaScript (`import`/`export`)
precisam de um servidor. O gráfico do painel precisa de internet (Chart.js vem de um CDN).

## Páginas

| Página | Para quê |
|---|---|
| `index.html` | "Quem é você?": escolher, criar ou restaurar um perfil |
| `painel.html` | Gráfico, "Onde preciso de atenção" e tabela do período ou do ano |
| `materias.html` | Anos letivos e matérias (dá para copiar de um ano para outro) |
| `materia.html` | Avaliações de uma matéria, com o resumo do período e do ano |
| `boletim.html` | Boletim do ano (dá para imprimir ou salvar em PDF) |
| `historico.html` | Todos os anos e a evolução de cada matéria |
| `configuracoes.html` | Trimestres/bimestres/semestres, totais e médias |
| `backup.html` | Baixar e restaurar backups (.json) |
| `conta.html` | Editar ou excluir o perfil |
| `testes/calculos.html` | Testes automáticos dos cálculos |

## Arquivos JavaScript

| Arquivo | Responsabilidade |
|---|---|
| `js/storage.js` | **Único** arquivo que acessa o localStorage. Para usar um back-end (Node.js + SQLite), troque só ele. |
| `js/perfis.js` | Perfis e sessão |
| `js/anos.js` | Anos letivos, matérias e regras de nota |
| `js/avaliacoes.js` | Adicionar, editar e excluir avaliações |
| `js/calculos.js` | Todas as contas (funções puras, sem tela e sem armazenamento) |
| `js/backup.js` | Formato, validação e restauração de backups |
| `js/formato.js` | Números com vírgula, percentuais e datas |
| `js/padroes.js` | Valores iniciais (30/18, 30/18, 40/24, média 60) |
| `js/ui.js`, `js/menu.js`, `js/tema.js`, `js/grafico.js` | Peças de tela reaproveitadas |
| `js/paginas/*.js` | O código de cada página |

## Regras de cálculo

- **Em aberto** = total do período − valor máximo das avaliações que já têm nota
- **Falta para a média** = média − pontos conquistados
- **% necessário** = falta ÷ em aberto
- Situações: 🟢 Média garantida · 🟡 Atenção (até média ÷ total, 60% no padrão) · 🔴 Em risco · ⚪ Não alcança mais · Sem notas ainda
- O ano usa a mesma conta, somando todos os períodos (total 100, média 60 no padrão).
- **Pontos extras** (tipo "Pontos extras"): não ocupam espaço no total do período, mas a nota
  soma. O conquistado nunca passa do total (32,5 num trimestre de 30 vira 30).
- **Recuperação**: lance a maior nota entre a avaliação e a recuperação (é como a escola calcula).

## Limitações

- Os dados ficam só neste navegador. **Faça backup** de vez em quando (página Backup).
- Não há senhas: qualquer pessoa que usa o computador pode abrir qualquer perfil, e quem
  souber usar o F12 pode editar os dados. Com um back-end isso mudaria: os dados ficariam
  num servidor e cada pessoa precisaria entrar com senha.
# sistema-de-notas
