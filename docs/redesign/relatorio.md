# Redesign visual — Torneio Vila São João

## Direção de design

O escudo é o ponto de partida. Preto (`#101214`) e branco formam a base; azul (`#1B5FC9`) e vermelho (`#E0241F`) aparecem em filetes, barras de classificação e fases do sorteio. O amarelo da águia fica reservado a detalhes da premiação. O fundo das páginas de leitura é um branco levemente quebrado (`#F6F6F2`), enquanto cabeçalho e hero usam preto.

Os títulos e placares usam **Barlow Condensed** em caixa alta; a leitura contínua e os formulários usam **Barlow**. Números de jogo e classificação são tabulares. O hero da home reúne escudo, data e atalhos; a faixa de listras atrás do escudo remete ao uniforme sem disputar atenção com o conteúdo.

A classificação ganhou tabelas zebradas com os dois primeiros marcados por uma barra azul. Jogos usam cartões de placar com cores dos times, fase e status. Times têm fichas com a cor no topo; artilharia usa ranking de linhas; premiação destaca campeão e demais menções. Formulários e controles de admin têm áreas de toque de ao menos 44 px, foco visível e avisos de sucesso ou erro. Carregamento e estados vazios seguem a mesma linguagem. O sorteio ao vivo mantém a sequência e a lógica originais, com layout para TV e celular.

## Páginas

Públicas: `/`, `/sorteio`, `/times`, `/jogos`, `/jogos/[id]`, `/classificacao`, `/artilharia`, `/premiacao`.

Administração: `/admin/entrar`, `/admin/jogadores`, `/admin/sorteio`, `/admin/jogos`, `/admin/jogos/[id]`.

## Verificações

- `pnpm lint`: passou.
- `pnpm test`: 39 testes passaram.
- `pnpm build`: passou após encerrar o servidor de desenvolvimento, que usa a mesma pasta `.next`.
- `pnpm test:e2e`: 11 cenários passaram em banco PostgreSQL local descartável.
- Largura de 360 px: sem rolagem horizontal nas páginas públicas e principais páginas admin.
- Capturas: banco local descartável com 8 times, 2 grupos, 40 jogadores fictícios, 14 partidas, 10 encerradas com gols e 2 semifinais agendadas. Nenhum dado de produção foi alterado.

## Capturas

Cada linha abaixo tem arquivos em `1440x900` e `390x844` dentro desta pasta:

| Tela | Arquivos |
| --- | --- |
| Início | `inicio-1440x900.png`, `inicio-390x844.png` |
| Sorteio | `sorteio-1440x900.png`, `sorteio-390x844.png` |
| Times | `times-1440x900.png`, `times-390x844.png` |
| Jogos | `jogos-1440x900.png`, `jogos-390x844.png` |
| Classificação | `classificacao-1440x900.png`, `classificacao-390x844.png` |
| Artilharia | `artilharia-1440x900.png`, `artilharia-390x844.png` |
| Premiação | `premiacao-1440x900.png`, `premiacao-390x844.png` |
| Admin: entrar | `admin-entrar-1440x900.png`, `admin-entrar-390x844.png` |
| Admin: jogadores | `admin-jogadores-1440x900.png`, `admin-jogadores-390x844.png` |
| Admin: sorteio | `admin-sorteio-1440x900.png`, `admin-sorteio-390x844.png` |
| Admin: jogos | `admin-jogos-1440x900.png`, `admin-jogos-390x844.png` |
| Admin: partida | `admin-jogo-1440x900.png`, `admin-jogo-390x844.png` |

Sorteio na TV: `sorteio-meio-1920x1080.png` e `sorteio-final-1920x1080.png`.

## Prévia e commit

- Prévia Vercel: https://torneio-vila-sao-joao-iw6ti01xu-pedrohmandiras-projects.vercel.app
- Status do deploy: **Ready**, ambiente **preview**. A URL redireciona visitantes sem sessão para o login da Vercel por causa da proteção configurada no projeto.
- Commit do redesign e das capturas: `67c228b` na branch local `redesign`.
- Não houve push para `origin/main` nem deploy de produção.

## Ajustes após revisão visual

- O atalho Classificação agora cabe com a seta em 360 e 390 px.
- Jogos agendados mostram “×” sem números nos cartões públicos e administrativos.
- No celular, classificação exibe Pos., Time, J, SG e P sem rolagem; no desktop, a tabela foi limitada a 850 px e as colunas numéricas foram compactadas.
- O link para assistir ao sorteio ganhou botão destacado na página de times.
- Capturas atualizadas: `inicio-390x844.png`, `jogos-1440x900.png`, `jogos-390x844.png`, `admin-jogos-1440x900.png`, `admin-jogos-390x844.png`, `classificacao-1440x900.png`, `classificacao-390x844.png`, `times-390x844.png`.
- Verificações desta rodada: lint passou, 39 testes unitários passaram, build passou, 11 cenários E2E passaram; sem rolagem horizontal em 360 px.
- Commit das correções: `4cdf12c` na branch local `redesign`.
- Nova prévia Vercel: https://torneio-vila-sao-joao-iw6ti01xu-pedrohmandiras-projects.vercel.app — deploy **Ready**, alvo **preview**.
