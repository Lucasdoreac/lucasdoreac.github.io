# Manutenção do portfólio de Hako

A abertura atende quem chega pelo perfil do GitHub e quer entender uma integração ou pesquisa antes de conversar sobre uma adaptação. A entrada estática é index.html no ramo gh-pages. Para conferir como o visitante verá o site, rode `python3 -m http.server 8000 --bind 127.0.0.1` na raiz e abra http://127.0.0.1:8000/.

## Fontes e conteúdo

- Site de partida em gh-pages, revisão b3d7edac1c9d3d8b86cc165cc894ac77ee33ebba. A versão de comparação coincide com a árvore desse ramo. A edição anterior de site.css e da página editorial foi aproveitada. O endereço de contato, o acervo e seus filtros continuam no início.
- Perfil de partida em 6bfdbb7551326edc8e1e470d869fa1cae9ec6bf3. A introdução fica acima do manifesto. Ao atualizar a imagem em assets/demonstracao-blackboard.png no repositório do perfil, capture o quadro da página Blackboard em tema claro. Preserve os marcadores jogo:inicio e jogo:fim e o conteúdo entre ambos.
- O caso Blackboard usa o registro fictício de tests/test_assessments.py na revisão 42fcbc0d017769240dbfcb460d50d51c4708f05a. Ao alterar o exemplo, execute o comando mostrado na página, confira título, data, fuso e ordenação e atualize a abertura e a captura. A ligação institucional e uma consulta com conta real estão fora dessa demonstração.
- O caso de linguagem parte de docs/methodology.md na revisão 03edec0ad2da20dd6fbbfe2bf975d639603b8d21. Os dois usos de “ponte” são exemplos didáticos criados para a página. O estudo original descreve o método.
- A ficha comercial fica na base de produtos. O pedido de adaptação é uma hipótese a validar. As páginas públicas apresentam somente o trabalho demonstrado.

## Conferência pelo Orca ou Paseo

Abra a página inicial e os dois endereços /trabalho/blackboard/ e /trabalho/linguagem/ diretamente. Percorra perfil, demonstração, código e contato. Depois abra a pesquisa pelo início e acesse o método. Teste o atalho de teclado para o conteúdo e os filtros do acervo. Compare a 390 e 1280 pixels, em tema claro e escuro e com movimento reduzido. Confira a leitura do texto e a ordem pergunta–resposta mesmo com imagens indisponíveis.

Execute `node scripts/links-quebrados.mjs` na raiz e compare com a revisão de partida se houver falhas. Antes da publicação, confira novamente as revisões. Publique o site somente com autorização de Hako e confirme os destinos públicos antes de atualizar o perfil.
