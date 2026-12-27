# Primeiro Amanhecer — guia de desenvolvimento

## Propósito e escopo

Desenvolver incrementalmente um jogo educacional de exploração, sobrevivência, coleta de recursos e reconstrução de um mundo pós-apocalíptico. Preserve a simulação, a direção artística, o áudio, as telas e os controles. O jogo roda no navegador, sem backend ou banco de dados.

## Fases da campanha

A fase atual é a [Fase 01 — O primeiro amanhecer](docs/campaign/fase-01.md). Consulte
esse plano para decisões de design e escopo do Mapa 1. O
[Capítulo 01](docs/campaign/chapter-01.md) registra as entregas técnicas, o
comportamento implementado e as validações pendentes. Preserve os encaixes visuais
para bateria, combustível e chave.

Ao começar a desenvolver uma nova fase, crie seu próprio plano em
`docs/campaign/fase-02.md`, `docs/campaign/fase-03.md` e assim por diante. Registre
o objetivo, o mapa, as mecânicas, o estado da caminhonete recebido e entregue e
os critérios de validação. Atualize aqui a referência à fase ativa e preserve os
planos anteriores. As fases futuras mencionadas no plano da Fase 01 orientam a
progressão da campanha; não antecipam a implementação dessas melhorias no Mapa 1.

## Direção artística

Construa maquetes 3D low-poly com silhuetas irregulares e materiais foscos. Use oliva, musgo, terra, bege, cinza envelhecido e ferrugem nas próprias faces, com acentos de vermelho desbotado e amarelo queimado. Concentre capim, arbustos e detritos nos pontos de acúmulo: acostamentos, rachaduras, pés de paredes e margens. Use espaços vazios para destacar as rotas, o sobrevivente e os pontos interativos. Preserve projeção ortográfica, ângulo isométrico fixo, luz ambiente suave e sombras direcionais. A 100% de zoom, a maquete inteira deve caber na tela na posição inicial. A câmera acompanha o personagem nos três eixos com suavização exponencial.

## Organização

- `src/audio/model.ts`: classificação sonora de superfícies, luminosidade e atenuação.
- `src/audio/manager.ts`: IDs de efeitos, mixer Web Audio e recursos procedurais. A integração é experimental; não depende das mecânicas para escolher a síntese.
- `src/ui/audio.ts`: controles de áudio em F2 e preferências locais.

- `src/main.ts`: carregamento progressivo por etapas concluídas, sem espera artificial.
- `src/game.ts`: inicialização da cena, ciclo de renderização, FPS e redimensionamento.
- `src/items/catalog.ts`: definições por ID estável. `usable` é informação para fases futuras, sem efeito no jogo atual. Preserve itens marcados como `campaign` nas operações de manutenção em F2.
- `src/items/inventory.ts`: capacidade, pilhas, consultas e vínculos de acesso rápido, independentes do DOM e do motor. `transfer` move apenas o que cabe e `replaceOne` valida a troca antes de alterar os espaços. Sistemas futuros devem operar sobre essa API.
- `src/items/crafting.ts` e `src/ui/crafting.ts`: receitas, requisitos e interface
  da bancada. A fabricação reutiliza a duração e o cancelamento das interações.
  `Inventory.exchange` valida o resultado usando o espaço liberado pelos materiais.
- `src/items/models.ts`: modelos low-poly reutilizáveis com `Shapes`; `public/items/` guarda os PNGs ortográficos com transparência renderizados a partir deles.
- `src/items/equipment.ts`, `src/entities/player.ts` e `src/rendering/heldItems.ts`: encaixes
  nas palmas e modelos em mãos com os mesmos buffers dos coletáveis. O equipamento é um
  ID da mochila, e o gesto contextual pode ocultá-lo ou substituir sua representação.
- `src/ui/inventory.ts`, `src/ui/transfer.ts` e `src/inventory.css`: mochila e transferência, navegação, arrastar e soltar, atalhos e mensagens. Reutilize `src/ui/itemSlots.ts` e `src/ui/quantity.ts`. `src/ui/inventoryDebug.ts` inspeciona a mochila em F2; `src/ui/resourceDebug.ts` monta as operações de recursos apenas em desenvolvimento.
- `src/world/resourceLayout.ts` configura conteúdos e posições iniciais. `src/world/resources.ts` mantém os inventários e objetos da partida; `src/rendering/resources.ts` reutiliza os modelos 3D dos itens. Consulte [a documentação de recursos](docs/recursos-do-mundo.md).
- `src/world/interactions.ts`: registro por ID estável, alcance em XZ, seleção por distância e orientação, cancelamento e execução. Mantenha o núcleo independente do DOM, das malhas e dos efeitos específicos.
- `src/world/toolLock.ts`: estado de travas por ferramenta equipada. `actions.ts` mantém
  a trava independente da abertura da folha e sincroniza os detalhes visuais com o pivô.
  Fechar a porta ou restaurar recursos pelo F2 não restaura a trava.
- `src/world/interiors.ts`: transições reversíveis com margem espacial e limite de altura. `src/rendering/interiors.ts` aplica zoom, recorte orientado e luz de preenchimento via `occlusion.ts`, com uma luz reutilizada e sem mapa de sombras adicional.
- `src/world/roomLayout.ts`: compartilha paredes, soleiras, piso e móveis da casa e da cabine entre geometria, colisões e recursos. A cabine pertence ao nível da varanda; o piso da casa usa o nível do solo.
- `src/entities/truck.ts`: lotes independentes `truck-*`, incluindo porta, capô e tampa do tanque com pivôs, bandeja fixa e bateria com visibilidade própria. `createTruckView` aplica o estado visual; mantenha o saque e o colisor independentes dos módulos substituíveis.
- `src/world/truck.ts`: estado da bateria, do combustível e da cabine, independente
  do motor gráfico. O diagnóstico consulta a chave na mochila. Use o mesmo estado
  para a saída cinematográfica, sem introduzir condução livre.
- `src/world/actions.ts`: registra áreas, rótulos, disponibilidade, malhas de destaque e ações do mundo. Preserve `container` para as portas, `container-storage` para a busca interna e os IDs `lake`, `crate-west`, `crate-east` e `crate-road`. A descoberta da caixa da estrada libera sua transposição. Redefina portas e recursos ao iniciar jogo.
- `src/ui/interaction.ts`: destaque, comando do dispositivo ativo, progresso, avisos e ID selecionado. F2 usa as mesmas áreas do registro em `src/rendering/colliders.ts`.
- `src/world/time.ts`: `WorldTime` fornece dia, hora, minuto, hora fracionária, período e velocidade sem depender do DOM ou do Babylon.js. Use esta instância como fonte de tempo para sistemas futuros.
- `src/ui/clock.ts`: relógio e painel F2. `src/ui/frameStats.ts` usa os mesmos intervalos visíveis de partida para o FPS recente e as médias por período.
- `src/world/wind.ts`: direção em graus e vetor de intensidade no plano XZ, independente da renderização. Use essa fonte em integrações futuras.
- `src/rendering/ambientMotion.ts`: atualiza posições de vegetação, bandeira, água e reflexos e recalcula as normais facetadas do lago. Reutilize os buffers e mantenha a atualização em torno de 30 Hz, independente da aceleração do relógio.
- `src/rendering/occlusion.ts`: testa raios paralelos da cabeça às pernas em direção à câmera. Só suaviza a opacidade das malhas obstrutoras quando todos os pontos da silhueta ficam encobertos. Preserve os colisores e o material opaco compartilhado.
- `src/rendering/colliders.ts`: linhas de depuração ativadas em F2. Reutilize os obstáculos, apoios e raio do jogador da simulação.
- `src/world/surfaces.ts`: classificação das pedras e altura de apoio do personagem. Só sólidos entram em `obstacles`; os transponíveis entram em `steps`. Elementos decorativos ficam fora de ambas as listas.
- `src/world/traversal.ts`: apoio por nível, limites da varanda e do teto, alinhamento, escadas e transposição da caixa revistada. Reutilize os pontos e superfícies na geometria, nas ações e no F2.
- `src/rendering/daylight.ts`: trajetória e interpolação das luzes, sombras e fundo. Reutilize a luz hemisférica, a direcional e o único mapa de sombras de 2048 pixels. Confira a continuidade inclusive à meia-noite.
- `src/ui/flow.ts`: estados e transições. `src/ui/screens.ts`: navegação, foco e ações dos menus.
- `src/rendering/`: motor Babylon.js, cena, iluminação e sombras.
- `src/camera/`: projeção e enquadramento isométrico.
- `src/controls/`: `input.ts` unifica teclado, mouse, botões de zoom e Gamepad API. `gamepad.ts` concentra o mapeamento padrão e a zona morta radial.
- `src/world/`: `world.ts` preserva a área original e coordena a montagem. `layout.ts` define dimensões, relevo, caminhos e posições. `terrain.ts` calcula alturas. `expansion.ts` e `lake.ts` distribuem os novos elementos. `movement.ts` resolve limites e colisões.
- `src/world/chapterExpansion.ts` e `src/entities/chapterSites.ts`: montam a faixa leste,
  com a geometria do galpão, acampamento, sucata e posto de combustível. Reutilize as
  áreas reservadas em `layout.ts` ao registrar as futuras ações da campanha.
- `src/world/setDressing.ts`: desgaste da estrada, agrupamentos de detritos e vegetação decorativa. Use uma semente independente e nunca registre esses detalhes como obstáculos ou superfícies de apoio.
- `src/entities/`: sobrevivente articulado, torre, caminhonete, casa, contêiner e vegetação.
- `tests/`: testes unitários com o executor nativo do Node.js 24.
- `src/graphics/`: primitivas, materiais, agrupamento de objetos e geração da malha facetada em `terrainMesh.ts`.
- `src/graphics/weathering.ts`: paletas por material, manchas facetadas e aleatoriedade reproduzível. Mantenha as manchas junto do grupo que as recebe, incluindo portas e peças que sofrem oclusão. Os detalhes repetidos do cenário são consolidados por lote com cores por vértice; não crie uma chamada de desenho por folha, flor ou fragmento.
- `index.html`, `src/style.css`, `src/screens.css` e `public/`: interface, transições e recursos estáticos. As capas `public/posto-ao-amanhecer*.webp` preservam a paisagem de `public/amanhecer.svg` e usam o modelo do sobrevivente visto de costas, com enquadramentos para telas largas e verticais.
- `prints/`: histórico visual do desenvolvimento. Ao receber um pedido de prints, siga [prints/AGENTS.md](prints/AGENTS.md) para criar o próximo conjunto de três capturas.

## Decisões técnicas

Use TypeScript estrito, Vite e npm. Mantenha `package-lock.json` atualizado e prefira importações específicas do Babylon.js. Evite dependências e abstrações sem necessidade demonstrada.

Iniciar jogo redefine o relógio para 07:00 do dia 1 a 1×. O ciclo padrão dura 600 segundos reais. Passe `performance.now()` em milissegundos nas mudanças de estado e nos quadros ativos. O limite de 250 ms do movimento não se aplica ao relógio. A pausa suspende a contagem preservando a velocidade escolhida em F2. Para avaliar o desempenho, compare o FPS médio dos quatro períodos a 30× com posição e zoom fixos; confira também a legibilidade à noite.

O eixo Y representa altura. A distribuição da vegetação usa uma semente fixa para facilitar comparações visuais. `bake()` combina peças por objeto ou articulação com cores por vértice. Abra um `group(nome)` para cada obstáculo independente e `group(nome, false)` para detalhes sem oclusão. Use `bend(base)` para marcar peças flexíveis e `bend()` para voltar às rígidas. A troca de grupo limpa essa marca. Os vértices do cenário consolidado ficam em coordenadas mundiais. As sombras são atualizadas a cada quadro para acompanhar a animação.

O mapa mede 33,75 × 27,5 unidades. A faixa leste começa em X = 11,25 e a faixa norte
em Z = 11,25. Use `mapBounds` para limitar a simulação e `layout.ts` para compartilhar
posições de construções, entradas e trilhas. Preserve as sementes e a posição do posto
de combustível. Mantenha `clearing` plana e livre de obstáculos e vegetação. Os arcos de
`lake` definem tanto o leito quanto os bloqueios temporários da água. Os caminhos são
pintados na superfície e não alteram o movimento.

`groundHeight(x, z)` interpola os vértices do triângulo sob o jogador depois de resolver as colisões horizontais. A grade tem espaçamento nominal de 0,25 unidade, com linhas ajustadas às bordas da pista. Preserve a mesma diagonal na consulta e na malha. Use a consulta também para posicionar novos objetos nas encostas.

O modelo olha para +Z em repouso local. Os controles convertem os eixos da tela em direções no plano XZ. A velocidade horizontal máxima é de 2,35 unidades por segundo, e a animação usa a distância percorrida. O tempo por quadro é limitado a 250 ms para evitar saltos após pausas. Registre obstáculos circulares ou retangulares junto da geometria correspondente. Varra o círculo de raio 0,31 do jogador em passos de até 0,025 unidade. No primeiro contato, preserve apenas a componente tangencial e teste o trecho restante contra os sólidos vizinhos. Mantenha impactos frontais sem desvio. Após resolver XZ, `walkHeight` soma ao relevo um apoio suave limitado a 0,27 unidade, sem acumular alturas ou alterar a velocidade horizontal.

`tests/terrain.test.mjs` usa o `NullEngine` do Babylon.js para conferir a geometria e os caminhos com os colisores reais. Nos módulos importados diretamente pelo Node.js, mantenha as extensões `.ts` nos imports locais e `.js` nos imports do Babylon.js.

O gerenciador de entrada consulta `navigator.getGamepads()` a cada quadro. Preserve o funcionamento do teclado e do mouse quando a API estiver bloqueada ou indisponível. A conversão isométrica limita a magnitude a 1 e preserva inclinações parciais. O teclado tem prioridade no movimento e os gatilhos controlam o zoom independentemente dele. Durante a partida, E/Cruz interage, F/Quadrado bebe no lago, Tab/Triângulo abre a mochila e 1–4/L1–R1 selecionam o acesso rápido e equipam os itens compatíveis. Na transferência, L1/R1 trocam de lado, Enter/Cruz transfere a pilha em foco, F/Quadrado abre o seletor de quantidade e G/Triângulo recolhe tudo que couber. L3 fica reservado. Nos menus, Cruz confirma e Círculo volta; na mochila e na transferência, Esc/Círculo primeiro cancela a operação pendente. Options e Esc alternam a pausa durante a exploração.

Atualize as ações apenas em `playing`, em segundos reais independentes do relógio do mundo. Ações com alinhamento aguardam a orientação e usam `Traversal.approach` quando exigem um ponto de apoio; a duração é contada depois desse preparo. Na primeira busca, ao encher a garrafa ou ao beber, espere dois segundos; cancele ao perder o alcance ou quando houver deslocamento efetivo comandado pelo jogador. O lago usa os arcos de `lake` com alcance adicional. As portas do contêiner, da casa e da cabine usam pivôs móveis, com colisores circulares atualizados em pequenos passos e teste de espaço para o jogador no nível correto. Mantenha suas matrizes descongeladas e transforme os raios de oclusão para o espaço local dessas malhas.

Centralize as transições em `flow.ts`: `loading`, `menu`, `playing`, `inventory`, `transfer`, `crafting`, `pause`, `help`, `objectives`, `story`, `departure` e `chapter-end`. A ajuda guarda a origem. A leitura de história suspende a exploração até o jogador fechar o modal. Atualize a simulação de exploração apenas em `playing`; mantenha a leitura do controle nas outras telas e trate cada pressão uma única vez. Confirmar a receita fecha a interface e inicia a ação temporizada no mundo. Iniciar jogo redefine personagem, câmera, zoom, mochila e recursos, reutilizando a cena existente. Os atalhos guardam IDs do catálogo; calcule suas quantidades a partir do inventário e remova os vínculos quando acabar o item.

Antes de concluir mudanças, execute `npm test`, `npm run lint`, `npm run format:check` e `npm run build`. Deixe a execução do jogo e do servidor para o usuário, salvo solicitação explícita. Na validação manual, confira enquadramento, zoom, FPS, animações, sombras, acompanhamento da câmera e conexão e desconexão de um controle físico.
