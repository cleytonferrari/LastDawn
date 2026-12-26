# LastDawn — guia de desenvolvimento

## Propósito e escopo

Desenvolver incrementalmente um jogo educacional de exploração, sobrevivência, coleta de recursos e reconstrução de um mundo pós-apocalíptico. Nesta primeira etapa, mantenha o foco na cena experimental, sem personagens, inimigos, combate ou inventário. Execute tudo no navegador, sem backend ou banco de dados.

## Direção artística

Construa maquetes estilizadas em 3D low-poly. Combine silhuetas simples, vegetação facetada, cores quentes e sinais de abandono, como ferrugem, asfalto rachado e janelas vedadas. Preserve a projeção ortográfica, o ângulo isométrico fixo, a luz ambiente suave e as sombras direcionais. A 100% de zoom, a maquete inteira deve caber na tela.

## Organização

- `src/main.ts`: inicialização, ciclo de renderização, FPS e redimensionamento.
- `src/rendering/`: motor Babylon.js, cena, iluminação e sombras.
- `src/camera/`: projeção e enquadramento isométrico.
- `src/controls/`: eventos do mouse, teclado e botões de zoom.
- `src/world/`: terreno, distribuição de objetos e composição do cenário.
- `src/entities/`: construção de objetos individuais, como torre e caminhonete.
- `src/graphics/`: primitivas, materiais e agrupamento de malhas.
- `index.html`, `src/style.css` e `public/`: interface e recursos estáticos.

## Decisões técnicas

Use TypeScript estrito, Vite e npm. Mantenha `package-lock.json` atualizado e prefira importações específicas do Babylon.js. Evite dependências e abstrações sem necessidade demonstrada.

O eixo Y representa altura. A distribuição da vegetação usa uma semente fixa para facilitar comparações visuais. `bake()` combina malhas estáticas por cor, e o mapa de sombras é calculado uma vez. Mantenha futuros objetos móveis separados e revise a atualização das sombras ao introduzir movimento ou alterações no mundo.

Antes de concluir mudanças, execute `npm run lint`, `npm run format:check` e `npm run build`. Para alterações visuais, confira também o enquadramento em retrato e paisagem, os limites de zoom, a restauração e a atualização do FPS.
