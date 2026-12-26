# LastDawn — guia de desenvolvimento

## Propósito e escopo

Desenvolver incrementalmente um jogo educacional de exploração, sobrevivência, coleta de recursos e reconstrução de um mundo pós-apocalíptico. A Fase 04 estabelece um mapa permanente para experimentar relevo e navegação. Preserve o posto, o sobrevivente, as telas e os controles. Mantenha combate, inimigos, inventário, coleta, natação, construção e veículos dirigíveis fora desta etapa. O jogo roda no navegador, sem backend ou banco de dados.

## Direção artística

Construa maquetes estilizadas em 3D low-poly. Combine silhuetas simples, vegetação facetada, cores quentes e sinais de abandono, como ferrugem, asfalto rachado e janelas vedadas. Preserve a projeção ortográfica, o ângulo isométrico fixo, a luz ambiente suave e as sombras direcionais. A 100% de zoom, a maquete inteira deve caber na tela na posição inicial. A câmera acompanha o personagem nos três eixos com suavização exponencial.

## Organização

- `src/main.ts`: carregamento progressivo por etapas concluídas, sem espera artificial.
- `src/game.ts`: inicialização da cena, ciclo de renderização, FPS e redimensionamento.
- `src/ui/flow.ts`: estados e transições. `src/ui/screens.ts`: navegação, foco e ações dos menus.
- `src/rendering/`: motor Babylon.js, cena, iluminação e sombras.
- `src/camera/`: projeção e enquadramento isométrico.
- `src/controls/`: `input.ts` unifica teclado, mouse, botões de zoom e Gamepad API. `gamepad.ts` concentra o mapeamento padrão e a zona morta radial.
- `src/world/`: `world.ts` preserva a área original e coordena a montagem. `layout.ts` define dimensões, relevo, caminhos e posições. `terrain.ts` calcula alturas. `expansion.ts` e `lake.ts` distribuem os novos elementos. `movement.ts` resolve limites e colisões.
- `src/entities/`: sobrevivente articulado, torre, caminhonete, casa, contêiner e vegetação.
- `tests/`: testes unitários com o executor nativo do Node.js 24.
- `src/graphics/`: primitivas, materiais, agrupamento de objetos e geração da malha facetada em `terrainMesh.ts`.
- `index.html`, `src/style.css`, `src/screens.css` e `public/`: interface, transições e recursos estáticos. `public/amanhecer.svg` é a ilustração original do menu.
- `prints/`: histórico visual do desenvolvimento. Ao receber um pedido de prints, siga [prints/AGENTS.md](prints/AGENTS.md) para criar o próximo conjunto de três capturas.

## Decisões técnicas

Use TypeScript estrito, Vite e npm. Mantenha `package-lock.json` atualizado e prefira importações específicas do Babylon.js. Evite dependências e abstrações sem necessidade demonstrada.

O eixo Y representa altura. A distribuição da vegetação usa uma semente fixa para facilitar comparações visuais. `bake()` combina malhas por cor no cenário e separadamente em cada articulação. As sombras são atualizadas a cada quadro para acompanhar o personagem.

O mapa mede 22,5 × 22,5 unidades, centrado na origem. Preserve a semente e as coordenadas do posto. Mantenha `clearing` plana e livre de obstáculos e vegetação. Os arcos de `lake` definem tanto o leito quanto os bloqueios temporários da água. Os caminhos são pintados na superfície e não alteram o movimento.

`groundHeight(x, z)` interpola os vértices do triângulo sob o jogador depois de resolver as colisões horizontais. A grade tem espaçamento nominal de 0,25 unidade, com linhas ajustadas às bordas da pista. Preserve a mesma diagonal na consulta e na malha. Use a consulta também para posicionar novos objetos nas encostas.

O modelo olha para +Z em repouso local. Os controles convertem os eixos da tela em direções no plano XZ. A velocidade horizontal máxima é de 2,35 unidades por segundo, e a animação usa a distância percorrida. O tempo por quadro é limitado a 250 ms para evitar saltos após pausas. Registre obstáculos circulares ou retangulares junto da geometria correspondente. A colisão usa um círculo de raio 0,31 para o jogador, com resolução separada por eixo.

`tests/terrain.test.mjs` usa o `NullEngine` do Babylon.js para conferir a geometria e os caminhos com os colisores reais. Nos módulos importados diretamente pelo Node.js, mantenha as extensões `.ts` nos imports locais e `.js` nos imports do Babylon.js.

O gerenciador de entrada consulta `navigator.getGamepads()` a cada quadro. Preserve o funcionamento do teclado e do mouse quando a API estiver bloqueada ou indisponível. A conversão isométrica limita a magnitude a 1 e preserva inclinações parciais. O teclado tem prioridade no movimento e os gatilhos controlam o zoom independentemente dele. Durante a partida, L3, cruz, quadrado e triângulo estão reservados para correr, interagir, coletar e abrir o inventário. Nos menus, cruz confirma e círculo volta. Options e Esc alternam a pausa.

Centralize as transições em `flow.ts`: `loading`, `menu`, `playing`, `pause` e `help`. A ajuda guarda a origem. Atualize a simulação apenas em `playing`; mantenha a leitura do controle nos menus e trate cada pressão uma única vez. Continuar preserva a partida. Iniciar jogo redefine personagem, câmera e zoom, reutilizando a cena existente.

Antes de concluir mudanças, execute `npm test`, `npm run lint`, `npm run format:check` e `npm run build`. Deixe a execução do jogo e do servidor para o usuário, salvo solicitação explícita. Na validação manual, confira enquadramento, zoom, FPS, animações, sombras, acompanhamento da câmera e conexão e desconexão de um controle físico.
