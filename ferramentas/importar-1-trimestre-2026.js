/*
 * ferramentas/importar-1-trimestre-2026.js
 * ------------------------------------------------------------------
 * Troca a nota única do 1º trimestre de 2026 ("Nota do 1º trimestre")
 * pelas avaliações detalhadas, lidas dos prints do sistema da escola.
 *
 * Como usar (igual ao script anterior):
 *   1. Abra o sistema pelo Live Server, aperte F12 e vá em Console.
 *   2. Copie TODO este arquivo, cole no console e aperte Enter.
 *   3. Leia o resultado e recarregue a página (F5).
 *
 * Segurança do script:
 *   - Só mexe numa matéria se o 1º trimestre dela estiver VAZIO ou
 *     tiver SÓ a nota importada antes. Se você já lançou algo à mão
 *     lá, ele pula a matéria e avisa.
 *   - Confere se a soma das notas bate com o "Aproveitamento" do
 *     print antes de gravar.
 *   - Pode rodar de novo: o que já foi importado é pulado.
 *
 * Recuperação: o sistema da escola fica com a MAIOR nota entre a
 * avaliação e a recuperação. Aqui a nota lançada já é a final, e a
 * observação conta o que aconteceu.
 * ------------------------------------------------------------------
 */

(async () => {
  const { listarPerfis } = await import('./js/perfis.js');
  const anos = await import('./js/anos.js');
  const { salvarDados } = await import('./js/storage.js');
  const { gerarId, mesmoTexto } = await import('./js/util.js');
  const { validarAvaliacao, somar } = await import('./js/calculos.js');

  const NOME_DO_PERFIL = 'lorenzo';
  const ANO_LETIVO = 2026;
  const POSICAO_DO_PERIODO = 0; // 0 = 1º trimestre
  const MARCA = 'Importada dos prints da escola';

  // [nome, tipo, valor máximo, nota final, observação]
  const DO_PRINT = {
    'Arquitetura e Organização de Computadores': {
      aproveitamento: 28.2,
      avaliacoes: [
        ['Nota do 1º trimestre', 'prova', 30, 28.2, 'Sem professor no período: pontos lançados como uma prova só'],
      ],
    },
    'Biologia': {
      aproveitamento: 24,
      avaliacoes: [
        ['Prova - Classificação Biológica', 'prova', 10, 9, 'Recuperação: 5,00'],
        ['Prova da área', 'prova', 10, 5, 'Nota 4,60; recuperação 5,00 (vale a maior)'],
        ['Portfólio', 'trabalho', 10, 10, 'Recuperação: 5,00'],
      ],
    },
    'Educação Física': {
      aproveitamento: 25,
      avaliacoes: [
        ['Prova prática de Educação Física', 'prova', 10, 7],
        ['Trabalho sobre Sistemas do Corpo Humano', 'trabalho', 8, 8],
        ['Aula prática de Educação Física', 'participacao', 12, 10],
      ],
    },
    'Filosofia': {
      aproveitamento: 29,
      avaliacoes: [
        ['Trabalho - Política, identidade/alteridade, dogmatismo', 'trabalho', 6, 6],
        ['Trabalho - Cultura e fontes culturais', 'trabalho', 8, 7],
        ['Participação - frequência, seminários e atividades', 'participacao', 2, 2],
        ['Prova - Alteridade, cultura, Max Weber, dominação', 'prova', 14, 14],
      ],
    },
    'Física': {
      aproveitamento: 23.9,
      avaliacoes: [
        ['Avaliação individual sobre Termologia', 'prova', 10, 10],
        ['Avaliação individual da Área das Ciências da Natureza', 'prova', 10, 4.6],
        ['Atividade avaliativa em grupo - Portfólio', 'trabalho', 10, 9.3],
      ],
    },
    'Geografia': {
      aproveitamento: 28.5,
      avaliacoes: [
        ['Trabalho: mapas do Brasil', 'trabalho', 10, 10],
        ['Prova: população brasileira', 'prova', 12, 10.5],
        ['Avaliação do caderno', 'outro', 8, 8],
      ],
    },
    'História': {
      aproveitamento: 24.5,
      avaliacoes: [
        ['Formação Monarquias Nacionais', 'outro', 5, 3.9],
        ['Prova Trimestral - Formação Estados Modernos', 'prova', 13, 11.6, 'Nota 7,20; recuperação 11,60 (vale a maior)'],
        ['Trabalho Revisão Estados Modernos', 'trabalho', 5, 5],
        ['Trabalho Pesquisa Monarquias Atuais', 'trabalho', 5, 3],
        ['Avaliação Qualitativa', 'participacao', 2, 1],
      ],
    },
    'Língua Inglesa': {
      aproveitamento: 23.2,
      avaliacoes: [
        ['Prova de Inglês', 'prova', 15, 8.2, 'Havia uma "Prova de Recuperação" sem nota no sistema da escola'],
        ['Digital Book: All about me', 'trabalho', 10, 10],
        ['Atitudinal e Caderno', 'participacao', 5, 5],
      ],
    },
    'Língua Portuguesa e Literatura': {
      aproveitamento: 24.2,
      avaliacoes: [
        ['Produção textual', 'trabalho', 8, 7.2],
        ['Leitura do trimestre', 'outro', 8, 7],
        ['Prova trimestral', 'prova', 14, 10],
      ],
    },
    'Matemática': {
      aproveitamento: 24.3,
      avaliacoes: [
        ['Atividade avaliativa 01 - Prova', 'prova', 10, 8.5],
        ['Atividade avaliativa 02 - Trabalho em dupla c/ consulta', 'trabalho', 10, 10],
        ['Atividade avaliativa 03 - Prova', 'prova', 10, 5.8, 'Recuperação (matrizes): 3,80 (vale a maior)'],
      ],
    },
    'Química': {
      aproveitamento: 22.4,
      avaliacoes: [
        ['Prova: Funções inorgânicas e reações químicas', 'prova', 10, 8.3],
        ['Prova: Área das Ciências da Natureza', 'prova', 10, 4.6, 'Recuperação: 4,30 (vale a maior)'],
        ['Portfólio', 'trabalho', 10, 9.5],
      ],
    },
    'Sistemas Lógicos': {
      aproveitamento: 28,
      avaliacoes: [
        ['Avaliação de realizar escape room', 'outro', 15, 15],
        ['Realizar o escape room e atividades práticas do dia', 'outro', 10, 8],
        ['Atitudinais', 'participacao', 5, 5],
      ],
    },
    'Sociologia': {
      aproveitamento: 29,
      avaliacoes: [
        ['Avaliação da prova trimestral', 'prova', 12, 11],
        ['Avaliação da pesquisa', 'trabalho', 9, 9],
        ['Avaliação do caderno', 'outro', 9, 9],
      ],
    },
  };

  // 1. Achar perfil, ano e período
  const perfil = (await listarPerfis()).find((p) => mesmoTexto(p.nome, NOME_DO_PERFIL));
  if (!perfil) return console.error(`Não achei o perfil "${NOME_DO_PERFIL}".`);

  const dados = await anos.carregarDados(perfil.id);
  const ano = dados.anos.find((item) => item.ano === ANO_LETIVO);
  if (!ano) return console.error(`O perfil não tem o ano ${ANO_LETIVO}.`);
  const periodo = ano.regras.periodos[POSICAO_DO_PERIODO];

  const feitas = [];
  const puladas = [];

  // 2. Uma matéria de cada vez
  for (const [nomeMateria, print] of Object.entries(DO_PRINT)) {
    const materia = ano.materias.find((item) => mesmoTexto(item.nome, nomeMateria));
    if (!materia) { puladas.push(`${nomeMateria}: matéria não existe no ano`); continue; }

    const atuais = anos.avaliacoesDe(ano, periodo.id, materia.id);
    if (atuais.some((av) => av.observacao?.startsWith(MARCA))) {
      puladas.push(`${nomeMateria}: já importada antes`);
      continue;
    }
    // Só pode ter a nota única do primeiro script (ou nada)
    const soNotaUnica = atuais.every((av) => av.observacao === 'Importada do boletim da escola');
    if (!soNotaUnica) {
      puladas.push(`${nomeMateria}: já tem avaliações lançadas à mão; não mexi`);
      continue;
    }

    // Monta as avaliações novas e confere uma por uma
    const novas = [];
    let erro = null;
    for (const [nome, tipo, valorMaximo, nota, observacao] of print.avaliacoes) {
      const avaliacao = {
        id: gerarId('av_'), nome, tipo, valorMaximo, nota, data: null,
        observacao: observacao ? `${MARCA}. ${observacao}` : MARCA,
      };
      const erros = validarAvaliacao(avaliacao, periodo, novas);
      if (erros.length > 0) { erro = erros.join(' '); break; }
      novas.push(avaliacao);
    }
    if (erro) { puladas.push(`${nomeMateria}: ${erro}`); continue; }

    // A soma precisa bater com o "Aproveitamento" do print
    const soma = somar(novas.map((av) => av.nota));
    if (soma !== print.aproveitamento) {
      puladas.push(`${nomeMateria}: a soma deu ${soma}, mas o print diz ${print.aproveitamento}`);
      continue;
    }

    ano.lancamentos[periodo.id] ??= {};
    ano.lancamentos[periodo.id][materia.id] = { avaliacoes: novas };
    feitas.push(`${nomeMateria} (${novas.length})`);
  }

  await salvarDados(perfil.id, dados);

  console.log(`Pronto! ${periodo.nome} de ${ANO_LETIVO}: ${feitas.length} matéria(s) detalhada(s).`);
  if (feitas.length) console.log('Feitas: ' + feitas.join(', '));
  if (puladas.length) console.warn('Puladas:\n- ' + puladas.join('\n- '));
  console.log('Recarregue a página (F5).');
})();
