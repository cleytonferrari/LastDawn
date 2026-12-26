# LastDawn

Projeto experimental de exploração, sobrevivência, coleta e reconstrução em um mundo pós-apocalíptico. Na **Fase 05**, o Posto de vigia ganha um relógio e um ciclo dinâmico de dia e noite.

## Tempo do mundo

Cada partida começa às **07:00 do dia 1**. Um dia completo dura **20 minutos reais** a 1×. A meia-noite incrementa o dia. O relógio no topo da tela para durante a pausa e nos menus. Para mudar a duração padrão, passe o número de segundos reais ao criar `WorldTime` em `src/game.ts`. Por exemplo, `new WorldTime(600)` dá um ciclo de dez minutos.

O ícone marca o amanhecer às 05:00, o dia às 08:00, o entardecer às 17:00 e a noite às 20:00. A luz muda gradualmente entre esses períodos. As sombras se alongam perto do nascer e do pôr do sol. À noite, a iluminação ambiente azulada mantém o terreno visível.

### Painel de desenvolvimento

Durante a partida, pressione **F2** para abrir ou fechar o painel. Digite um horário e clique em **Aplicar**, ou escolha um período para ir às 07:00, 12:00, 18:00 ou 00:00 do dia atual. Selecione 5×, 30× ou 120× para acelerar. **Suspenso** congela só o relógio e a iluminação, permitindo explorar o cenário. **Restaurar velocidade** volta a 1× e mantém o horário.

Para comparar o desempenho, mantenha a câmera e o zoom fixos e percorra um ciclo a 30× (40 segundos). O painel mostra a média de FPS por período desde o início da partida, excluindo os menus e a pausa. O indicador no canto superior direito continua mostrando o FPS recente.

## Campo de experimentação

A base passou de 13 × 13 para 22,5 × 22,5 unidades. São 506,25 unidades² de área horizontal, cerca de três vezes as 169 anteriores. O posto, a caminhonete e os demais objetos originais continuam nas mesmas posições no mapa.

- À esquerda do posto, uma casa abandonada fica ao lado da trilha que sobe os morros.
- À direita, o lago tem margens de areia, pedras e vegetação. É possível contorná-lo, mas a entrada na água está bloqueada.
- Do outro lado da estrada ficam o contêiner marítimo e a clareira plana de 4,4 × 3,9 unidades. Quatro estacas com pontas laranja demarcam o espaço para construções futuras.
- Cinco elevações podem ser percorridas com os controles habituais. O personagem acompanha a superfície, e a câmera segue a mudança de altura sem alterar o ângulo isométrico.

As construções e o veículo são elementos do cenário. Construção, coleta, inventário, natação, direção de veículos e combate estão fora desta fase.

### Como o terreno funciona

O relevo é uma grade de 90 × 90 células. Cada célula tem dois triângulos. Depois de resolver as colisões no plano XZ, o jogo identifica o triângulo sob o personagem e interpola a altura Y dos três vértices. Essa consulta usa os mesmos dados da malha visível. Caminhos de terra, asfalto, margens e água compartilham uma malha estática com cores por vértice.

## Executar localmente

Use Node.js 24 LTS (versão testada), npm e um navegador com WebGL habilitado. Na pasta do projeto:

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite (normalmente `http://localhost:5173`). Não é necessário configurar backend, banco de dados ou variáveis de ambiente.

## Telas e navegação

O carregamento mostra a proporção de etapas concluídas: módulo do jogo, ilustração, câmera, cenário, personagem e primeiro quadro da cena. O menu principal apresenta a [ilustração original do posto ao amanhecer](public/amanhecer.svg).

- **Iniciar jogo** começa uma partida na posição inicial, com zoom de 100%.
- **Pausar** congela movimento, animações, câmera e zoom. Use **Continuar** para retomar do mesmo ponto.
- **Ajuda** apresenta os comandos e retorna ao menu de origem. Se aberta pela pausa, a partida permanece suspensa.
- **Voltar ao menu principal** encerra a partida atual. Não há salvamento.

| Ação                | Teclado e mouse                  | DualSense                                    |
| ------------------- | -------------------------------- | -------------------------------------------- |
| Selecionar opção    | ↑ / ↓, Tab, Shift + Tab ou mouse | Direcional ou analógico esquerdo na vertical |
| Confirmar           | Enter, espaço ou clique          | Cruz (✕)                                     |
| Voltar              | Esc ou botão na tela             | Círculo (○)                                  |
| Pausar ou continuar | Esc ou botão na tela             | Options                                      |

As transições respeitam a preferência do sistema por movimento reduzido.

## Controles da partida

- `W`, `A`, `S`, `D` ou setas: caminhar para cima, esquerda, baixo e direita na tela. Combine duas direções para andar na diagonal.
- Roda do mouse sobre a cena ou botões `+` e `−`: zoom de 60% a 220%.
- Teclas `+`, `=` e `-`: ajustar em passos de 10 pontos percentuais.
- Tecla `0` ou botão de seta circular: voltar a 100%.

A câmera acompanha suavemente o personagem, mantendo o ângulo isométrico e o zoom ao redimensionar a janela. O zoom inicial enquadra a maquete ampliada. O indicador no canto superior direito mostra os quadros por segundo medidos pelo Babylon.js.

O personagem gira na direção do deslocamento e alterna entre caminhada e repouso. Árvores, pedras, postes, caixas, barris, torre, caminhonete e barreira bloqueiam o caminho. A movimentação fica limitada às bordas do terreno.

### DualSense e outros controles

Conecte o controle por USB ou Bluetooth e abra o jogo em `localhost` ou HTTPS. Com a página em foco, pressione um botão para que o navegador reconheça o controle. Um ícone aparece ao lado do FPS enquanto houver um controle compatível. É possível conectar, desconectar e alternar para o teclado durante a partida.

| Entrada            | Ação                                              |
| ------------------ | ------------------------------------------------- |
| Analógico esquerdo | Caminhar com velocidade proporcional à inclinação |
| Direcional digital | Caminhar em oito direções na velocidade normal    |
| L2 / LT            | Afastar a câmera                                  |
| R2 / RT            | Aproximar a câmera                                |

Quanto maior a pressão no gatilho, mais rápido o zoom muda, respeitando os limites de 60% a 220%. Se houver entradas simultâneas de movimento, o teclado tem prioridade, seguido pelo direcional e pelo analógico.

A zona morta radial padrão é de 16%. Para compensar desvios do analógico, ajuste `gamepadConfig.deadzone` em `src/controls/gamepad.ts` para um valor de `0` a menos de `1`. O restante do curso é reescalado até a velocidade máxima.

O suporte depende de o navegador expor o dispositivo com `mapping: "standard"` pela Gamepad API. Se o ícone não aparecer, confira a conexão, o foco da página e as permissões do navegador.

## Verificações

| Comando                | Função                                                                  |
| ---------------------- | ----------------------------------------------------------------------- |
| `npm test`             | Testar tempo, luz, telas, entradas, movimento, relevo, colisões e rotas |
| `npm run lint`         | Verificar o código com ESLint                                           |
| `npm run format:check` | Conferir a formatação com Prettier                                      |
| `npm run format`       | Aplicar a formatação                                                    |
| `npm run build`        | Verificar os tipos e gerar a versão estática em `dist/`                 |
| `npm run preview`      | Servir o último build localmente                                        |

O Vite pode avisar que o módulo do jogo excede 500 kB minificado. Ele inclui o motor 3D e é carregado depois da interface inicial.

Consulte [AGENTS.md](AGENTS.md) para conhecer a estrutura e as decisões técnicas.
