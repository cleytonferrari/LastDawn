# Recursos do mundo

## Dados da partida

`src/world/resourceLayout.ts` descreve cada recipiente por ID, nome, capacidade, áreas de
interação e nome da malha. Novos tipos reutilizam `Inventory`: as faixas de quantidade do
catálogo são sorteadas por uma seed independente do cenário (113 por padrão).
`WorldResources.reset(seed)` aplica a distribuição ao iniciar a partida. Abrir um recipiente
apenas marca a descoberta e entrega a referência ao inventário existente à interface.
As origens marcadas com `campaignItem` recebem uma unidade fixa, sem consumir números
da seed dos recursos comuns. O pé de cabra é produzido na bancada do galpão; o galão
cheio fica disponível para testes em F2 até a etapa de abastecimento.

`WorldResources` mantém dois registros: recipientes por ID, com descoberta e pilhas, e
coletáveis ativos por ID, com item, quantidade, X/Y/Z e nível de apoio. Um ID inicial
ausente indica que o objeto foi recolhido. Objetos descartados recebem IDs sequenciais da
partida. Para um futuro salvamento, esses dados, os espaços da mochila, os vínculos,
o próximo ID e o estado das portas são suficientes para restaurar os recursos; malhas,
áreas registradas e referências da interface são derivados. A fase mantém tudo em memória.

## Operações e efeitos

- `Inventory.transfer` limita a operação à pilha de origem e à capacidade do destino; remove
  da origem exatamente a quantidade adicionada. O botão de recolher tudo aplica a mesma
  regra a cada espaço. Uma mochila cheia pode aceitar unidades em pilhas compatíveis.
- Coletar aplica `Inventory.add`. A malha e a interação só desaparecem quando o coletável
  chega a zero. Descartar primeiro encontra uma posição válida e registra as unidades
  que serão retiradas da pilha. Pilhas próximas do mesmo item e nível podem ser agrupadas.
- `Traversal` valida os pontos de descarte com as bordas, os sólidos e o apoio usado pelo
  personagem, inclusive os pisos da casa e do contêiner, a cabine, a varanda e o teto.
  A coleta exige o mesmo nível e um trecho livre de obstáculos. Coletáveis não são colisores.
- `Inventory.replaceOne` verifica se a garrafa cheia cabe em uma pilha existente, em um
  espaço livre ou no espaço liberado pela última garrafa vazia de uma pilha. Quando não
  cabe, a troca inteira é rejeitada. Beber do lago é uma ação independente.
- A bancada confere materiais e ferramentas antes de iniciar e volta a conferir ao
  completar a interação. `Inventory.exchange` simula a retirada e a inclusão antes
  de atualizar a mochila; usa o espaço liberado pela barra e preserva o martelo.
- `Interactions` guarda a ação e a duração em andamento, em segundos reais. Perder o alvo
  ou se deslocar cancela a operação antes da execução. A busca interna do contêiner exige
  entrar com as portas abertas e paradas. A casa e a cabine exigem acesso pelo interior,
  no nível correspondente. Depois de concluir a busca, `game.ts` despacha a
  transição para `transfer`; nesse estado a simulação fica suspensa como na mochila.
- `src/rendering/resources.ts` reutiliza as geometrias do catálogo, compartilhando material
  e buffers. O registro liga cada coletável a uma malha com sombra e a uma interação de
  alcance curto; o destaque usa o mesmo overlay contextual das outras ações.

Em desenvolvimento, **F2 → Recursos do mundo** permite inspecionar esses registros,
criar itens sobre o apoio usado pelo personagem e restaurar a distribuição de teste.
Esse botão restaura os recursos comuns do mundo e preserva os itens de campanha onde
estão: na mochila, no chão ou nos recipientes. A remoção direta e a limpeza da mochila
pelo painel F2 também preservam os itens de campanha. **Iniciar jogo** restaura os
conteúdos originais, limpa a mochila e redefine as portas, o movimento e a câmera.
