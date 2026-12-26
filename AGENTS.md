# LastDawn — guia de desenvolvimento

## Propósito e escopo

Desenvolver incrementalmente um jogo educacional de exploração, sobrevivência, coleta de recursos e reconstrução de um mundo pós-apocalíptico. A Fase 02 acrescenta o sobrevivente e a movimentação. Mantenha combate, inimigos, inventário e coleta fora desta etapa. O jogo roda no navegador, sem backend ou banco de dados.

## Direção artística

Construa maquetes estilizadas em 3D low-poly. Combine silhuetas simples, vegetação facetada, cores quentes e sinais de abandono, como ferrugem, asfalto rachado e janelas vedadas. Preserve a projeção ortográfica, o ângulo isométrico fixo, a luz ambiente suave e as sombras direcionais. A 100% de zoom, a maquete inteira deve caber na tela na posição inicial. A câmera acompanha o personagem com suavização exponencial no plano XZ.

## Organização

- `src/main.ts`: inicialização, ciclo de renderização, FPS e redimensionamento.
- `src/rendering/`: motor Babylon.js, cena, iluminação e sombras.
- `src/camera/`: projeção e enquadramento isométrico.
- `src/controls/`: `input.ts` unifica teclado, mouse, botões de zoom e Gamepad API. `gamepad.ts` concentra o mapeamento padrão e a zona morta radial.
- `src/world/`: terreno, distribuição de objetos, colisores e resolução de movimento.
- `src/entities/`: torre, caminhonete e modelo articulado do sobrevivente.
- `tests/`: testes unitários com o executor nativo do Node.js 24.
- `src/graphics/`: primitivas, materiais e agrupamento de malhas.
- `index.html`, `src/style.css` e `public/`: interface e recursos estáticos.
- `prints/`: histórico visual do desenvolvimento. Ao receber um pedido de prints, siga [prints/AGENTS.md](prints/AGENTS.md) para criar o próximo conjunto de três capturas.

## Decisões técnicas

Use TypeScript estrito, Vite e npm. Mantenha `package-lock.json` atualizado e prefira importações específicas do Babylon.js. Evite dependências e abstrações sem necessidade demonstrada.

O eixo Y representa altura. A distribuição da vegetação usa uma semente fixa para facilitar comparações visuais. `bake()` combina malhas por cor no cenário e separadamente em cada articulação. As sombras são atualizadas a cada quadro para acompanhar o personagem.

O modelo olha para +Z em repouso local. Os controles convertem os eixos da tela em direções normalizadas no plano XZ. A velocidade é de 2,35 unidades por segundo, e a animação usa a distância percorrida. O tempo por quadro é limitado a 250 ms para evitar saltos após pausas. Registre obstáculos circulares ou retangulares ao lado da geometria correspondente em `world.ts`. A colisão usa um círculo de raio 0,31 para o jogador, com resolução separada por eixo.

O gerenciador de entrada consulta `navigator.getGamepads()` a cada quadro. Preserve o funcionamento do teclado e do mouse quando a API estiver bloqueada ou indisponível. A conversão isométrica limita a magnitude a 1 e preserva inclinações parciais. O teclado tem prioridade no movimento e os gatilhos controlam o zoom independentemente dele. Os botões L3, cruz, quadrado e triângulo estão reservados para correr, interagir, coletar e abrir o inventário, respectivamente, sem ações implementadas.

Antes de concluir mudanças, execute `npm test`, `npm run lint`, `npm run format:check` e `npm run build`. Deixe a execução do jogo e do servidor para o usuário, salvo solicitação explícita. Na validação manual, confira enquadramento, zoom, FPS, animações, sombras, acompanhamento da câmera e conexão e desconexão de um controle físico.
