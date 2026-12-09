/*
 * ferramentas/importar-2-e-3-trimestre-2026.js
 * ------------------------------------------------------------------
 * Troca as notas únicas do 2º e do 3º trimestre de 2026 pelas
 * avaliações detalhadas, lidas dos prints do sistema da escola.
 *
 * Como usar:
 *   1. Abra o sistema pelo Live Server, aperte F12 e vá em Console.
 *   2. Copie TODO este arquivo, cole no console e aperte Enter.
 *   3. Leia o resultado e recarregue a página (F5).
 *
 * Mesmas proteções do script do 1º trimestre:
 *   - só mexe se o trimestre estiver vazio ou tiver SÓ a nota única
 *     importada antes (o que você lançou à mão fica intacto);
 *   - confere se o resultado bate com o "Aproveitamento" do print;
 *   - pode rodar de novo sem duplicar.
 *
 * Recuperação: vale a MAIOR nota (é assim que a escola calcula).
 * Pontos extras: tipo 'extra', não ocupam espaço no total do trimestre.
 * ------------------------------------------------------------------
 */

(async () => {
  const { listarPerfis } = await import('./js/perfis.js');
  const anos = await import('./js/anos.js');
  const { salvarDados } = await import('./js/storage.js');
  const { gerarId, mesmoTexto } = await import('./js/util.js');
  const { validarAvaliacao, resumirAvaliacoes } = await import('./js/calculos.js');

  const NOME_DO_PERFIL = 'lorenzo';
  const ANO_LETIVO = 2026;
  const MARCA = 'Importada dos prints da escola';

  // posição do período (1 = 2º trimestre, 2 = 3º trimestre) ->
  //   matéria -> { aproveitamento, avaliacoes: [nome, tipo, valor, nota, observação] }
  const DO_PRINT = {
    1: {
      'Arquitetura e Organização de Computadores': { aproveitamento: 28.2, avaliacoes: [
        ['Trabalho 1 - Slides', 'trabalho', 7, 6.1],
        ['Trabalho 2', 'trabalho', 8, 7.1],
        ['Avaliação Trimestral', 'prova', 12, 12],
        ['Participação/Caderno', 'participacao', 3, 3],
      ] },
      'Biologia': { aproveitamento: 20.1, avaliacoes: [
        ['Prova - Reino Monera', 'prova', 10, 6.5, 'Recuperação: 3,60'],
        ['Prova da área da Natureza', 'prova', 10, 3.6, 'Nota 2,70; recuperação 3,60 (vale a maior)'],
        ['Portfólio', 'trabalho', 10, 10, 'Recuperação: 3,60'],
      ] },
      'Educação Física': { aproveitamento: 28, avaliacoes: [
        ['Trabalho sobre Fair Play', 'trabalho', 8, 8],
        ['Aulas Práticas de Educação Física', 'participacao', 12, 10],
        ['Prova Prática', 'prova', 10, 10],
      ] },
      'Filosofia': { aproveitamento: 24, avaliacoes: [
        ['Avaliação - Corpo, alma e espírito', 'prova', 6, 4],
        ['Exercícios, caderno e seminários', 'outro', 7, 6],
        ['Participação em aula - frequência', 'participacao', 2, 2],
        ['Prova - Consumo, juízo, modelos éticos, corpo-alma', 'prova', 15, 12],
      ] },
      'Física': { aproveitamento: 19.9, avaliacoes: [
        ['Avaliação individual - Dilatação dos líquidos e gases', 'prova', 10, 6, 'Recuperação: 5,80'],
        ['Avaliação individual da Área das Ciências da Natureza', 'prova', 10, 5.8, 'Nota 3,30; recuperação 5,80 (vale a maior)'],
        ['Avaliação em grupo - Portfólio', 'trabalho', 10, 8.1, 'Recuperação: 5,80'],
      ] },
      'Geografia': { aproveitamento: 29.5, avaliacoes: [
        ['Prova: industrialização do Brasil', 'prova', 12, 12],
        ['Atividades do caderno', 'outro', 8, 8],
        ['Trabalho: imigrantes no Brasil', 'trabalho', 10, 9.5],
      ] },
      'História': { aproveitamento: 26.2, avaliacoes: [
        ['Trabalho Apresentação: Renascimento e Ciência', 'trabalho', 8, 7.5],
        ['Trabalho Escrito Renascimento', 'trabalho', 5, 4.7],
        ['Prova Trimestral: Renascimento e Reformas Religiosas', 'prova', 15, 12.5],
        ['Avaliação Qualitativa', 'participacao', 2, 1.5],
      ] },
      'Língua Inglesa': { aproveitamento: 29, avaliacoes: [
        ['The Six Thinking Hats', 'trabalho', 10, 9],
        ['Prova Trimestral de Inglês', 'prova', 15, 15],
        ['Atividade: Job Market and Career', 'trabalho', 5, 5],
      ] },
      'Língua Portuguesa e Literatura': { aproveitamento: 25.8, avaliacoes: [
        ['Produção de reportagem e notícia', 'trabalho', 6, 6],
        ['Leitura do trimestre', 'outro', 6, 6],
        ['Períodos literários', 'trabalho', 6, 5.8],
        ['Prova trimestral', 'prova', 12, 8],
      ] },
      'Matemática': { aproveitamento: 27, avaliacoes: [
        ['Atividade avaliativa 04 - Prova', 'prova', 10, 10],
        ['Atividade avaliativa 05 - Trabalho em dupla c/ consulta', 'trabalho', 10, 8],
        ['Atividade avaliativa 06 - Prova', 'prova', 10, 9],
      ] },
      'Química': { aproveitamento: 23.1, avaliacoes: [
        ['Prova: Grandezas Químicas', 'prova', 10, 10],
        ['Prova da área das Ciências da Natureza', 'prova', 10, 6, 'Nota 3,30; recuperação 6,00 (vale a maior)'],
        ['Portfólio', 'trabalho', 10, 7.1],
      ] },
      'Sistemas Lógicos': { aproveitamento: 30, avaliacoes: [
        ['Prova da Disciplina', 'prova', 10, 10, 'Na escola: 12,50/12,5. A soma passava de 30, então 2,5 viraram pontos extras'],
        ['Prova da Disciplina - pontos além do total', 'extra', 2.5, 2.5, 'A escola limita o trimestre a 30'],
        ['Caderno (questões resolvidas e conteúdo completo)', 'outro', 5, 5],
        ['Trabalho Avaliativo', 'trabalho', 15, 15],
      ] },
      'Sociologia': { aproveitamento: 28, avaliacoes: [
        ['Trabalho sobre o gaúcho', 'trabalho', 9, 8],
        ['Prova', 'prova', 12, 12],
        ['Avaliação do caderno', 'outro', 9, 8],
      ] },
    },

    2: {
      'Arquitetura e Organização de Computadores': { aproveitamento: 33.7, avaliacoes: [
        ['Trabalho 1 - Questionário', 'trabalho', 3, 3],
        ['Trabalho 2 - Corporação Cápsula', 'trabalho', 4, 4],
        ['Prova Trimestral', 'prova', 20, 18.2],
        ['Gincana', 'extra', 2, 2, 'Os valores somam 42; a gincana ficou como ponto extra'],
        ['Trabalho 4 - O jogo da imitação', 'trabalho', 5, 0],
        ['Trabalho 3 - Mapa da cidade', 'trabalho', 3, 3],
        ['Participação/Caderno', 'participacao', 5, 3.5],
      ] },
      'Biologia': { aproveitamento: 29.2, avaliacoes: [
        ['Prova - Reino Fungi', 'prova', 15, 12.2],
        ['Prova da área da Natureza', 'prova', 15, 7],
        ['Portfólio', 'trabalho', 10, 10],
      ] },
      'Educação Física': { aproveitamento: 33, avaliacoes: [
        ['Prova Prática de Educação Física', 'prova', 12, 11],
        ['Aulas Práticas de Educação Física', 'participacao', 18, 15],
        ['Gincana Escolar', 'outro', 10, 7],
      ] },
      'Filosofia': { aproveitamento: 20.5, avaliacoes: [
        ['Teoria Crítica - Filosofia', 'trabalho', 5, 5],
        ['Trabalho em grupo - avaliativa', 'trabalho', 9, 0],
        ['Participação em aula, frequência e seminários', 'participacao', 2, 1.5],
        ['Caderno e exercícios de aula avaliativos', 'outro', 8, 0],
        ['Prova Trimestral final', 'prova', 16, 14],
      ] },
      'Física': { aproveitamento: 24.5, avaliacoes: [
        ['Avaliação individual com consulta ao formulário', 'prova', 15, 7.5, 'Nota 2,20; recuperação 7,50 (vale a maior)'],
        ['Atividade avaliativa em grupo', 'trabalho', 10, 9.5, 'Recuperação: 5,00'],
        ['Avaliação individual da Área das Ciências da Natureza', 'prova', 15, 7.5, 'Nota 7,00; recuperação 7,50 (vale a maior)'],
      ] },
      'Geografia': { aproveitamento: 36.5, avaliacoes: [
        ['Trabalho: conflitos agrários', 'trabalho', 14, 10.5],
        ['Caderno: atividades do trimestre', 'outro', 10, 10],
        ['Prova: urbanização brasileira', 'prova', 16, 13.6],
        ['Diferença para o aproveitamento da escola', 'extra', 2.4, 2.4,
          'A escola mostra 36,50, mas as avaliações do print somam 34,10. Confira no sistema da escola'],
      ] },
      'História': { aproveitamento: 23, avaliacoes: [
        ['Jornal Grandes Navegações', 'trabalho', 10, 6],
        ['Prova Grandes Navegações', 'prova', 12, 8.3],
        ['Trabalho Brasil Colonial', 'trabalho', 6, 1.7],
        ['Prova Trimestral Brasil Colonial', 'prova', 12, 5.5],
        ['Pontos Extras Gincana e Desfile', 'extra', 3, 1.5],
      ] },
      'Língua Inglesa': { aproveitamento: 34, avaliacoes: [
        ['Biography Timeline', 'trabalho', 10, 10],
        ['Atividade: Who was Steve Jobs', 'trabalho', 5, 4.5],
        ['Prova Trimestral de Inglês', 'prova', 15, 10.5],
        ['Atividade: English as a global language', 'trabalho', 10, 9],
      ] },
      'Língua Portuguesa e Literatura': { aproveitamento: 30, avaliacoes: [
        ['Produção referente ao conto "A Caolha"', 'trabalho', 8, 5.5],
        ['Texto dissertativo-argumentativo', 'trabalho', 8, 6.5],
        ['Leitura do trimestre', 'outro', 8, 6],
        ['Prova trimestral', 'prova', 16, 12],
      ] },
      'Matemática': { aproveitamento: 24, avaliacoes: [
        ['Atividade avaliativa 07 - Prova', 'prova', 15, 12.5, 'Nota 8,60; recuperação 12,50 (vale a maior)'],
        ['Atividade avaliativa 08 - Trabalho em dupla c/ consulta', 'trabalho', 10, 4],
        ['Atividade avaliativa 09 - Prova', 'prova', 15, 7.5, 'Recuperação: 7,50'],
      ] },
      'Química': { aproveitamento: 27, avaliacoes: [
        ['Prova: Comportamento físico dos gases e Soluções', 'prova', 15, 10],
        ['Prova da Área das Ciências da Natureza', 'prova', 15, 7],
        ['Portfólio', 'trabalho', 10, 10],
      ] },
      'Sistemas Lógicos': { aproveitamento: 39, avaliacoes: [
        ['Trabalho ABNT', 'trabalho', 10, 9],
        ['Caderno + atividades solicitadas', 'outro', 10, 10],
        ['Vídeo', 'trabalho', 20, 20],
      ] },
      'Sociologia': { aproveitamento: 37, avaliacoes: [
        ['Avaliação da prova trimestral', 'prova', 20, 20],
        ['Avaliação do caderno', 'outro', 10, 7],
        ['Avaliação da pesquisa', 'trabalho', 10, 10],
      ] },
    },
  };

  // 1. Achar perfil e ano
  const perfil = (await listarPerfis()).find((p) => mesmoTexto(p.nome, NOME_DO_PERFIL));
  if (!perfil) return console.error(`Não achei o perfil "${NOME_DO_PERFIL}".`);
  const dados = await anos.carregarDados(perfil.id);
  const ano = dados.anos.find((item) => item.ano === ANO_LETIVO);
  if (!ano) return console.error(`O perfil não tem o ano ${ANO_LETIVO}.`);

  const feitas = [];
  const puladas = [];

  // 2. Cada trimestre, cada matéria
  for (const [posicao, materias] of Object.entries(DO_PRINT)) {
    const periodo = ano.regras.periodos[Number(posicao)];

    for (const [nomeMateria, print] of Object.entries(materias)) {
      const onde = `${nomeMateria} (${periodo.nome})`;
      const materia = ano.materias.find((item) => mesmoTexto(item.nome, nomeMateria));
      if (!materia) { puladas.push(`${onde}: matéria não existe no ano`); continue; }

      const atuais = anos.avaliacoesDe(ano, periodo.id, materia.id);
      if (atuais.some((av) => av.observacao?.startsWith(MARCA))) {
        puladas.push(`${onde}: já importada antes`);
        continue;
      }
      if (!atuais.every((av) => av.observacao === 'Importada do boletim da escola')) {
        puladas.push(`${onde}: já tem avaliações lançadas à mão; não mexi`);
        continue;
      }

      const novas = [];
      let erro = null;
      for (const [nome, tipo, valorMaximo, nota, observacao] of print.avaliacoes) {
        const avaliacao = {
          id: gerarId('av_'), nome, tipo, valorMaximo, nota, data: null,
          observacao: observacao ? `${MARCA}. ${observacao}` : MARCA,
        };
        const erros = validarAvaliacao(avaliacao, periodo, novas);
        if (erros.length > 0) { erro = `${nome}: ${erros.join(' ')}`; break; }
        novas.push(avaliacao);
      }
      if (erro) { puladas.push(`${onde}: ${erro}`); continue; }

      // Confere com o "Aproveitamento" do print (já com o limite do trimestre)
      const resultado = resumirAvaliacoes(novas, periodo).conquistados;
      if (resultado !== print.aproveitamento) {
        puladas.push(`${onde}: deu ${resultado}, mas o print diz ${print.aproveitamento}`);
        continue;
      }

      ano.lancamentos[periodo.id] ??= {};
      ano.lancamentos[periodo.id][materia.id] = { avaliacoes: novas };
      feitas.push(onde);
    }
  }

  await salvarDados(perfil.id, dados);

  console.log(`Pronto! ${feitas.length} de 26 lançamentos detalhados (13 matérias x 2 trimestres).`);
  if (puladas.length) console.warn('Puladas:\n- ' + puladas.join('\n- '));
  console.log('Recarregue a página (F5).');
})();
