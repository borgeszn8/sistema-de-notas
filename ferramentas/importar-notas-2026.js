/*
 * ferramentas/importar-notas-2026.js
 * ------------------------------------------------------------------
 * Script para rodar UMA VEZ no console do navegador. Ele coloca no
 * perfil "lorenzo" o ano 2026, as 13 matérias e as notas de cada
 * trimestre.
 *
 * Por que pelo console? Os dados ficam no localStorage do SEU
 * navegador, e só uma página aberta nele (no mesmo endereço do Live
 * Server) consegue mexer lá. Quem está de fora não tem acesso.
 *
 * Como usar:
 *   1. Abra o sistema pelo Live Server (qualquer página).
 *   2. Aperte F12 e clique na aba "Console".
 *   3. Copie TODO este arquivo (Ctrl+A, Ctrl+C) e cole no console.
 *      Se o Chrome/Edge pedir, digite: allow pasting  e aperte Enter.
 *   4. Aperte Enter e leia a mensagem que aparece.
 *
 * Pode rodar de novo sem medo: o que já existe não é duplicado.
 *
 * Cada nota de trimestre vira UMA avaliação chamada "Nota do
 * 1º trimestre", valendo o total do trimestre. Depois, se quiser,
 * dá para trocar por provas e trabalhos separados.
 * ------------------------------------------------------------------
 */

(async () => {
  // import() dentro de uma função carrega os nossos próprios módulos.
  // Assim o script usa as mesmas regras e validações do sistema.
  const { listarPerfis } = await import('./js/perfis.js');
  const anos = await import('./js/anos.js');
  const { salvarDados } = await import('./js/storage.js');
  const { gerarId, mesmoTexto } = await import('./js/util.js');

  const NOME_DO_PERFIL = 'lorenzo';
  const ANO_LETIVO = 2026;
  const TOTAIS_ESPERADOS = [30, 30, 40];

  // [matéria, 1º tri, 2º tri, 3º tri]   (null = nota ainda não saiu)
  const NOTAS = [
    ['Arquitetura e Organização de Computadores', 28.2, 28.2, 33.7],
    ['Biologia', 24.0, 20.1, 29.2],
    ['Educação Física', 25.0, 28.0, 33.0],
    ['Filosofia', 29.0, 24.0, null],
    ['Física', 23.9, 19.9, 18.7],
    ['Geografia', 28.5, 29.5, 34.1],
    ['História', 24.5, 26.2, 23.0],
    ['Língua Inglesa', 23.2, 29.0, 20.5],
    ['Língua Portuguesa e Literatura', 24.2, 25.8, 30.0],
    ['Matemática', 24.3, 27.0, 20.1],
    ['Química', 22.4, 23.1, 27.0],
    ['Sistemas Lógicos', 28.0, 30.0, 26.0],
    ['Sociologia', 29.0, 28.0, 37.0],
  ];

  // 1. Achar o perfil
  const perfil = (await listarPerfis()).find((p) => mesmoTexto(p.nome, NOME_DO_PERFIL));
  if (!perfil) {
    console.error(`Não achei o perfil "${NOME_DO_PERFIL}". Confira o nome na tela "Quem é você?".`);
    return;
  }

  // 2. Achar ou criar o ano letivo
  let dados = await anos.carregarDados(perfil.id);
  let ano = dados.anos.find((item) => item.ano === ANO_LETIVO);
  if (!ano) {
    ano = await anos.criarAno(perfil.id, { ano: ANO_LETIVO, idAnoParaCopiar: null });
    console.log(`Ano ${ANO_LETIVO} criado.`);
  }

  // 3. Conferir se as regras do ano são 30 / 30 / 40
  dados = await anos.carregarDados(perfil.id);
  ano = anos.buscarAno(dados, ano.id);
  const totais = ano.regras.periodos.map((periodo) => periodo.total);
  if (totais.join('/') !== TOTAIS_ESPERADOS.join('/')) {
    console.error(
      `As regras de ${ANO_LETIVO} estão como ${totais.join('/')}, mas o boletim é ` +
      `${TOTAIS_ESPERADOS.join('/')}. Ajuste em Configurações e rode de novo.`
    );
    return;
  }

  // 4. Criar as matérias que ainda não existem
  let materiasCriadas = 0;
  for (const [nome] of NOTAS) {
    if (ano.materias.some((materia) => mesmoTexto(materia.nome, nome))) continue;
    await anos.adicionarMateria(perfil.id, ano.id, {
      nome,
      professor: '',
      cor: anos.sugerirCor(ano),
    });
    materiasCriadas++;
    dados = await anos.carregarDados(perfil.id); // recarrega para a próxima cor
    ano = anos.buscarAno(dados, ano.id);
  }

  // 5. Lançar as notas (só onde ainda não existe nenhuma avaliação)
  let notasLancadas = 0;
  for (const [nome, ...notas] of NOTAS) {
    const materia = ano.materias.find((item) => mesmoTexto(item.nome, nome));

    ano.regras.periodos.forEach((periodo, posicao) => {
      const nota = notas[posicao];
      if (nota === null) return;

      // "??=" cria o objeto só se ele ainda não existir
      ano.lancamentos[periodo.id] ??= {};
      const lancamento = (ano.lancamentos[periodo.id][materia.id] ??= { avaliacoes: [] });
      if (lancamento.avaliacoes.length > 0) return; // já tem avaliações: não mexe

      lancamento.avaliacoes.push({
        id: gerarId('av_'),
        nome: `Nota do ${periodo.nome}`,
        tipo: 'outro',
        valorMaximo: periodo.total,
        nota,
        data: null,
        observacao: 'Importada do boletim da escola',
      });
      notasLancadas++;
    });
  }

  dados.preferencias.anoSelecionado = ano.id;
  await salvarDados(perfil.id, dados);

  console.log(
    `Pronto! Perfil "${perfil.nome}", ano ${ANO_LETIVO}: ` +
    `${materiasCriadas} matéria(s) criada(s) e ${notasLancadas} nota(s) lançada(s). ` +
    'Recarregue a página (F5).'
  );
})();
