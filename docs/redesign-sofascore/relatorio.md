# Redesign Sofascore / OneFootball

Capturas em 1440×900 e 390×844 de todas as páginas públicas (Início, Sorteio, Times, Jogos, detalhe de jogo, Classificação, Artilharia e Premiação) e administrativas (Entrar, Jogadores, Sorteio, Jogos e detalhe de jogo). O admin também tem capturas do cadastro de jogadores aberto e fechado, da edição inline, do painel antes do primeiro sorteio e da edição dos times após o sorteio. Há capturas do sorteio em andamento, concluído e de teste em 1920×1080.

Dados: banco PostgreSQL local descartável `torneio_vsj_redesign_sofascore1`, com 40 jogadores, oito times numerados, dois grupos, jogos encerrados e agendados, semifinais e artilharia. As capturas não usaram dados de produção.

Arquivos: `inicio`, `sorteio`, `times`, `jogos`, `jogo`, `classificacao`, `artilharia`, `premiacao`, `admin-entrar`, `admin-jogadores`, `admin-sorteio`, `admin-jogos`, `admin-jogo`, `admin-sorteio-editavel`, `admin-sorteio-antes` e `admin-jogadores-aberto` nas duas resoluções, mais `admin-jogadores-edicao-390x844.png`, `sorteio-meio-1920x1080.png`, `sorteio-final-1920x1080.png` e `sorteio-teste-1920x1080.png`.
