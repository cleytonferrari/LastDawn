# Primeiro Amanhecer

Jogo experimental de exploração, sobrevivência, coleta e reconstrução em uma maquete
low-poly pós-apocalíptica. A vegetação retoma a estrada e as construções do posto
enquanto o sobrevivente procura recursos para recomeçar.

A [Campanha 01 — O primeiro amanhecer](docs/campanha.md) prepara a recuperação da
caminhonete, com peças independentes, motor exposto sob o capô empenado e bandeja vazia
para a bateria. O contêiner, a cabine do posto e a casa têm interiores exploráveis.
O [plano do Capítulo 01](docs/campaign/chapter-01.md) detalha o roteiro e as entregas.

Use **E / Cruz** perto de uma das pontas da escada para se alinhar. **W/S**, **↑/↓** ou o analógico esquerdo permitem subir, parar e inverter o sentido. Ao alcançar uma ponta, os controles voltam à caminhada. As bordas e a cabine limitam o percurso na plataforma. Depois de revistar a caixa mais próxima da estrada, aproxime-se de uma das laterais e use **E / Cruz** para atravessá-la.

`src/world/traversal.ts` mantém a plataforma de apoio até o desembarque pela escada. No nível inferior, a altura vem dos pisos da casa e do contêiner ou do terreno e das pedras; no superior, só a plataforma e seus sólidos participam da caminhada. Em F2, **Colisores, escadas e superfícies** mostra os contornos e os percursos verticais em verde.

Os degraus e o tampo usam as medidas de `src/world/contacts.ts`. A partir delas, cada pose indica onde ficam as palmas e as solas durante o apoio. Parar ou inverter o sentido na escada conserva esses contatos. A oclusão trata cabine, telhado, guarda-corpos, pilares, piso e escada separadamente; os apoios em uso ficam opacos.

## Ambientação e visibilidade

### Interiores

Abra as portas com **E / Cruz** e atravesse a soleira; a casa e o contêiner exigem
pé de cabra equipado na primeira abertura. A entrada do galpão já está aberta.
Ao entrar na casa, no contêiner, na cabine do posto ou no galpão de manutenção, a câmera
se aproxima, o teto e as paredes voltadas para a câmera
se tornam transparentes e a luz de preenchimento destaca móveis e recipientes. Gire
com **Q / R** para ver o outro lado. Ao sair, o enquadramento retorna ao zoom externo.
Veja os detalhes em [Interiores](docs/interiores.md).

### Direção artística

A paisagem alterna terra seca, oliva e musgo. Vermelho desbotado, madeira gasta e ferrugem
marcam as estruturas. A estrada conta a história do abandono: pintura apagada, rachaduras,
capim nas bordas e pequenos grupos de detritos. A casa tem uma abertura no telhado; a
caminhonete deixa aparecer parte do interior; o lago tem faixas de terra úmida e juncos.
Esses detalhes seguem a geometria e as paletas de cada material, sob a mesma luz dinâmica
que percorre o cenário ao longo do dia.

As [capturas da Fase 10](prints/008) mostram a maquete às 07:00 (100% de zoom), a estrada
às 09:00 (220%) e o lago às 17:45 (200%). Para repetir o enquadramento e comparar versões,
use o mesmo tamanho de janela e suspenda o relógio em F2 depois de ajustar a hora.

Nas três vistas, o Chrome em modo headless a 1920 × 1080 manteve aproximadamente
60 FPS em amostras de 2,5 segundos antes e depois da reforma. Na vista geral, a cena
passou de cerca de 94 mil para 152 mil triângulos ativos e de 104 para 107 malhas ativas.
O teste mede a cadência dos quadros nesse ambiente; não mede a margem disponível na GPU.

### Áudio experimental

A primeira integração procedural usa a Web Audio API. O contexto é liberado após interação por
teclado ou mouse, conforme a política do navegador. Em **F2 → Áudio**, ajuste os canais, teste os
efeitos e restaure os padrões; os volumes são guardados localmente. Os passos seguem a fase da
caminhada e o material aproximado do apoio. Vento e chamadas ocasionais respondem ao relógio.
Esta implementação ainda é experimental: os sons são sintéticos, e a paisagem espacial, o
desbloqueio exclusivo por controle e a visualização de fontes ainda não estão completos.

`src/audio/model.ts` contém as consultas sem dependência do navegador; `src/audio/manager.ts`
recebe IDs de efeitos e administra o mixer e as fontes. A troca por arquivos é trabalho futuro.

Árvores, construções e veículos permanecem opacos quando escondem só parte do personagem, como quando a cabeça e os ombros ainda aparecem. A transparência só entra em ação quando a silhueta fica encoberta. Vários objetos podem ficar translúcidos se bloquearem a visão juntos. Eles recuperam a opacidade quando o personagem volta a aparecer e continuam bloqueando o caminho.

O vento move as copas, as gramíneas, a vegetação aquática e a bandeira. O lago tem reflexos em movimento e pequenas ondas que aumentam com o vento. A luz do sol e da lua incide sobre as faces da água. Pausar o jogo congela os efeitos. Suspender apenas o relógio pelo F2 permite observar o movimento com a iluminação fixa.

## Tempo do mundo

Cada partida começa às **07:00 do dia 1**. Um dia completo dura **10 minutos reais** a 1×. A meia-noite incrementa o dia. O relógio no topo da tela para durante a pausa e nos menus. Os multiplicadores de F2 usam esse ciclo como base.

O ícone marca o amanhecer às 05:00, o dia às 08:00, o entardecer às 17:00 e a noite às 20:00. A luz muda gradualmente entre esses períodos. As sombras se alongam perto do nascer e do pôr do sol. À noite, a iluminação ambiente azulada mantém o terreno visível.

### Painel de desenvolvimento

Durante a partida, pressione **F2** para abrir ou fechar o painel. Digite um horário e clique em **Aplicar**, ou escolha um período para ir às 07:00, 12:00, 18:00 ou 00:00 do dia atual. Selecione 5×, 30× ou 120× para acelerar. **Suspenso** congela só o relógio e a iluminação, permitindo explorar o cenário. **Restaurar velocidade** volta a 1× e mantém o horário.

Em **Ambientação**, os três efeitos começam ligados:

- **Vento:** ajuste a intensidade (60% inicialmente) e a direção (55°). 0° sopra para +X e 90° para +Z.
- **Água animada:** desligue para manter a superfície plana e os reflexos imóveis. Com a animação ligada e o vento desligado, ainda há uma ondulação leve.
- **Occlusion Fading:** ajuste a transparência de 10% a 95% (padrão: 75%). Quanto maior o valor, mais visível fica o sobrevivente.

### Comparação de FPS

O indicador no canto superior direito usa até 30 intervalos recentes. O painel acumula os quadros e o tempo de todas as visitas a cada período até **Zerar médias** ou iniciar outra partida. Assim, uma queda breve pode continuar influenciando a média da noite depois que o indicador já se recuperou. Ambos excluem menus, pausas, abas ocultas e intervalos que atravessam uma troca de período.

Para comparar efeitos, fique atrás da caminhonete, selecione **Noite** e **Suspenso** e mantenha o mesmo zoom. Alterne um efeito por vez, espere a transição terminar e zere as médias antes de cada leitura. Para comparar períodos, use 30× (20 segundos por ciclo).

Na validação da Fase 06, o Chrome em modo headless com Intel UHD 770 manteve aproximadamente 60 FPS nas oito combinações. Medição a 1280 × 720, zoom de 160%, 00:00, painel fechado, duas passagens de três segundos por combinação em ordem inversa. A tabela mostra o tempo de tarefas da thread principal por quadro (`TaskDuration` do Chrome DevTools Protocol). Os valores incluem o restante do jogo e variam com a máquina; o tempo de GPU não foi medido.

| Efeitos ativos  | ms/quadro |
| --------------- | --------: |
| Nenhum          |      1,30 |
| Vento           |      2,30 |
| Água            |      1,53 |
| Oclusão         |      1,33 |
| Vento e água    |      2,45 |
| Vento e oclusão |      2,41 |
| Água e oclusão  |      1,52 |
| Todos           |      2,61 |

## Campo de experimentação

A base mede 33,75 × 22,5 unidades. A Etapa A do Capítulo 01 acrescenta 11,25 unidades a
leste ao longo da estrada, para um total de 759,375 unidades² (+50%). O posto de vigia, a
caminhonete e os demais locais originais continuam nas mesmas posições.

- À esquerda do posto, uma casa abandonada fica ao lado da trilha que sobe os morros.
- À direita, o lago tem margens de areia, pedras e vegetação. É possível contorná-lo, mas a entrada na água está bloqueada.
- Do outro lado da estrada ficam o contêiner marítimo e a clareira plana de 4,4 × 3,9 unidades. Quatro estacas com pontas laranja demarcam o espaço para construções futuras.
- Cinco elevações podem ser percorridas com os controles habituais. O personagem acompanha a superfície, e a câmera segue a mudança de altura sem alterar o ângulo isométrico.
- A leste, a estrada continua entre o galpão de manutenção, a trilha para o acampamento,
  o veículo sucateado e o posto de combustível. A placa de Vila Nova sinaliza a futura saída.

Construção, natação, direção de veículos e combate estão fora desta fase.

### Como o terreno funciona

O relevo é uma grade de 135 × 90 células. Cada célula tem dois triângulos. Depois de resolver as colisões no plano XZ, o jogo identifica o triângulo sob o personagem e interpola a altura Y dos três vértices. Essa consulta usa os mesmos dados da malha visível. Caminhos, asfalto e margens compartilham a malha estática. A água usa uma malha independente com cores por profundidade.

## Executar localmente

Use Node.js 24 LTS (versão testada), npm e um navegador com WebGL habilitado. Na pasta do projeto:

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite (normalmente `http://localhost:5173`). Não é necessário configurar backend, banco de dados ou variáveis de ambiente.

## Telas e navegação

O carregamento avança conforme conclui cada etapa: módulo do jogo, imagem do menu, câmera,
cenário, personagem e primeiro quadro. A abertura combina a ilustração do posto ao amanhecer
com o modelo do sobrevivente visto de costas. Há enquadramentos para
[telas largas](public/posto-ao-amanhecer.webp) e [verticais](public/posto-ao-amanhecer-retrato.webp).

- **Iniciar jogo** começa na entrada oeste da estrada, atrás da caminhonete, com zoom de 250%.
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
- `E` ou Cruz (✕): executar a ação indicada na tela.
- `Q` / `R`, botões junto ao zoom ou analógico direito: girar a câmera em quartos de volta. Solte o analógico antes de girar novamente.
- `F` ou Quadrado (□): ação secundária indicada, como beber à margem ou sair da cabine.
- `Tab` ou Triângulo: abrir ou fechar a mochila. `1`–`4` ou L1/R1 selecionam o acesso rápido e
  equipam o item quando compatível. Também é possível clicar nos atalhos do HUD.
- Roda do mouse sobre a cena ou botões `+` e `−`: zoom de 100% a 250%.
- Teclas `+`, `=` e `-`: ajustar em passos de 10 pontos percentuais.
- Tecla `0` ou botão de seta circular: voltar a 250%.

A câmera acompanha suavemente o personagem, mantendo o ângulo isométrico e o zoom ao redimensionar a janela. Nos interiores, a transição aproxima automaticamente a câmera até 330% e recupera o zoom escolhido ao sair. Ao afastar até 100%, o enquadramento se abre para a maquete inteira.

### Mochila e recursos — Fase 11.3

A mochila tem 12 espaços (4 × 3) e começa vazia em toda partida. Encontre madeira, sucata,
tecido, alimentos e garrafas na maquete ou reviste as caixas, o contêiner e a caminhonete.
Cada recipiente mantém o próprio conteúdo ao fechar e reabrir. As [capturas da Fase 11.3](prints/010)
mostram a transferência, um item recolhível e o preenchimento de uma garrafa.

| Item              | Categoria  | Máximo por pilha |
| ----------------- | ---------- | ---------------: |
| Madeira           | Material   |               20 |
| Sucata metálica   | Material   |               20 |
| Alimento enlatado | Consumível |                5 |
| Garrafa vazia     | Recipiente |                5 |
| Garrafa com água  | Consumível |                5 |
| Tecido            | Material   |               20 |

O [Capítulo 01](docs/campaign/chapter-01.md) inclui itens com pilha de uma unidade:
chave da caminhonete, bateria automotiva, martelo, barra de metal, pé de cabra e os dois
estados do galão. Em desenvolvimento, **F2 → Componentes da caminhonete** mostra o
estado real da porta, da bateria e do combustível e permite pré-visualizar o capô.

A mochila suspende o movimento, as animações e o relógio. Use **setas / Direcional / analógico
esquerdo** para navegar. Na grade, **Enter / Cruz** leva o destaque até as ações da pilha à
direita. Use cima e baixo para escolher a ação e confirme novamente. Para vincular, use esquerda
e direita na barra rápida e confirme a posição. Arrastar uma pilha com o mouse também permite
movê-la, juntá-la a outra do mesmo item ou trocar duas pilhas. **Esc / Círculo** cancela a ação
em andamento ou fecha a mochila. **Tab / Triângulo** fecha diretamente.

Para vincular, escolha um item, use **Vincular ao acesso rápido** e confirme uma das quatro
posições. Vincular novamente substitui o vínculo, e **Remover vínculo** libera uma posição.
A barra mostra o total do item na mochila e perde o vínculo quando a última unidade é removida.

Use **Equipar** ou **Guardar** nas ações da pilha para o martelo, o pé de cabra, as garrafas
ou os galões. Selecionar um atalho compatível coloca o item em mãos e marca o atalho com
um ponto dourado. Pressionar a mesma tecla ou clicar de novo no mesmo atalho guarda o
item; selecionar um espaço vazio também o guarda. Escalar, transpor, abrir portas e
revistar guardam temporariamente o equipamento. Ele volta às mãos ao terminar se
continuar na mochila.

Na mochila, **Descartar…** permite escolher de uma unidade até toda a pilha. O item aparece
próximo ao sobrevivente, sobre o chão ou o piso em uso, e pode ser recolhido novamente. Se não
houver espaço válido, a pilha fica na mochila.

Na transferência, o recipiente fica à esquerda e a mochila à direita. Use **setas / Direcional /
analógico** para navegar e **L1/R1** para trocar de lado. Com a pilha em foco, **Enter / ✕** transfere
a pilha; **F / □** abre o seletor de quantidade e **G / △** recolhe tudo o que couber. O saldo fica
no recipiente. Arrastar uma pilha para a grade oposta continua funcionando. No seletor,
**Enter / ✕** confirma e **Esc / ○** cancela. **Tab** fecha a transferência; a simulação fica
suspensa enquanto a tela está aberta.

#### Arquitetura

`src/items/catalog.ts` descreve os itens por ID. `src/items/inventory.ts` armazena pilhas
imutáveis por posição e controla capacidade e atalhos. Adição e remoção informam a quantidade
processada e o saldo. Movimentação e divisão validam origem e destino antes de alterar as pilhas.
Sistemas futuros podem consultar quantidades e capacidade e usar as mesmas operações, sem
depender da interface. Os [modelos 3D](src/items/models.ts) usam as primitivas do cenário, e seus
ícones são PNGs ortográficos de 160 × 160 com fundo transparente. Os sons usam o canal de interface
do mixer existente. Consulte [Recursos do mundo](docs/recursos-do-mundo.md) para conhecer o
estado, as regras de transferência e os pontos de integração.

### Interações contextuais

Aproxime-se do objeto desejado. O jogo destaca um alvo por vez, considerando distância e direção.
Pressione uma vez e solte. O sobrevivente se vira e, quando a ação tem um ponto de aproximação,
caminha até ele usando os colisores. Acima do acesso rápido ficam o comando disponível e a barra
das ações temporizadas; resultados e avisos aparecem por alguns segundos no canto superior direito,
abaixo do FPS. Caminhar cancela a ação; pausar preserva o progresso. A velocidade em F2 não altera
a duração das ações.

- **Bancada do galpão:** use **E / Cruz** em frente ao tampo. A receita do pé de cabra mostra
  a barra de metal e o martelo na mochila. Confirme **Fabricar** com **Enter / Cruz** ou
  clique e permaneça junto à bancada por 3,6 segundos. Caminhar cancela. Somente ao concluir
  a barra é trocada pelo pé de cabra; o martelo permanece na mochila.
- **Casa e contêiner:** equipe o pé de cabra e use **E / Cruz**. Na casa, cada tábua leva
  1,65 segundo para ser retirada. A porta só abre após a segunda; se a ação for interrompida,
  as tábuas já removidas não voltam. O cadeado do contêiner leva dois segundos. Caminhar ou
  guardar a ferramenta cancela a ação. Depois de abrir, entre para revistar o conteúdo.
- **Posto de vigia:** abra a porta pela varanda da torre. A cabine continua com acesso
  normal e recipientes revistáveis.
- **Caixas e caminhonete:** a primeira busca leva dois segundos após o alinhamento. Na
  caminhonete verde, o saque só está disponível pelo bagageiro traseiro. O recipiente já
  revistado abre sem repetir a busca, inclusive se estiver vazio.
- **Recuperação da caminhonete:** pelo lado do motorista, use **E / Cruz** para abrir a
  porta e novamente para entrar. Na cabine, **E / Cruz** diagnostica a partida e
  **F / Quadrado** permite sair; do lado de fora, o comando secundário fecha a porta
  aberta. Com a bateria na mochila, instale-a junto ao motor. Encha o galão no
  reservatório do posto de combustível e use-o junto à tampa do tanque: o galão vazio
  volta à mochila. A caminhonete permanece estacionada nesta etapa.
- **Barreira rodoviária:** aproxime-se do centro da travessa por qualquer lado e pressione **E / Cruz**. O personagem apoia as mãos, gira o quadril e passa as pernas lateralmente. A caixa revistada junto à estrada usa o mesmo movimento.
- **Lago:** com uma garrafa vazia, **E / Cruz** a mostra em mãos e a preenche em dois segundos. Se a vazia estava equipada, a cheia fica em mãos; o atalho ativo segue a garrafa quando apontava para a vazia. Há uma garrafa recolhível no caminho para o lago, além das que podem ser encontradas nos recipientes. **F / Quadrado** usa a animação da garrafa cheia quando equipada ou a de beber com as mãos. A ação não consome água da mochila nem altera sede ou hidratação.

**Continuar** preserva portas, travas, descobertas, itens coletados, descartes e conteúdos restantes. **Iniciar jogo** fecha as portas, tranca novamente a casa e o contêiner e repõe os recursos iniciais. Em desenvolvimento, **F2 → Recursos do mundo** permite inspecionar recipientes, contar objetos coletáveis, criar itens perto do personagem, exibir as áreas de interação e restaurar os recursos do cenário. Restaurar pelo F2 mantém a mochila e o estado das travas.

### Movimento e colisões

Ao caminhar na diagonal contra uma parede, você continua se deslocando ao longo dela. Um impacto de frente interrompe a caminhada. Em quinas e troncos, a direção do deslizamento acompanha a superfície. A orientação, o ritmo e a amplitude da passada respondem ao deslocamento realizado, inclusive com inclinação parcial do analógico.

Na placa de Vila Nova, o sobrevivente se abaixa automaticamente quando há altura livre suficiente.
Os postes continuam sólidos. No galpão de manutenção e na cabine da torre, rodapés seguem os
colisores das paredes e a soleira marca o vão mesmo quando a câmera revela o interior.

Use **F2 → Colisores, escadas e superfícies** durante a partida. O círculo ciano representa o personagem (raio de 0,31 unidade). O painel pode ser fechado sem apagar as linhas.

- **Decorativos:** gramíneas, estacas de demarcação e pedras de até 0,20 unidade de altura estimada ficam sem contorno e sem colisão.
- **Transponíveis (amarelo):** pedras acima de 0,20 e até 0,27 unidade elevam suavemente os pés durante a passagem. As rampas e a estrada continuam seguindo a altura do terreno.
- **Sólidos (rosa):** troncos, rochas maiores, construções, caminhonete, postes, caixas, barris, barreira, lago e limites do mapa bloqueiam o corpo do jogador. As copas não aumentam a área bloqueada pelos troncos.

### DualSense e outros controles

Conecte o controle por USB ou Bluetooth e abra o jogo em `localhost` ou HTTPS. Com a página em foco, pressione um botão para que o navegador reconheça o controle. Um ícone aparece ao lado do FPS enquanto houver um controle compatível. É possível conectar, desconectar e alternar para o teclado durante a partida.

| Entrada            | Ação                                              |
| ------------------ | ------------------------------------------------- |
| Analógico esquerdo | Caminhar com velocidade proporcional à inclinação |
| Direcional digital | Caminhar em oito direções na velocidade normal    |
| L2 / LT            | Afastar a câmera                                  |
| R2 / RT            | Aproximar a câmera                                |
| Cruz / A           | Interagir                                         |

Quanto maior a pressão no gatilho, mais rápido o zoom muda, respeitando os limites de 100% a 250% para o zoom escolhido pelo jogador. Se houver entradas simultâneas de movimento, o teclado tem prioridade, seguido pelo direcional e pelo analógico.

A zona morta radial padrão é de 16%. Para compensar desvios do analógico, ajuste `gamepadConfig.deadzone` em `src/controls/gamepad.ts` para um valor de `0` a menos de `1`. O restante do curso é reescalado até a velocidade máxima.

O suporte depende de o navegador expor o dispositivo com `mapping: "standard"` pela Gamepad API. Se o ícone não aparecer, confira a conexão, o foco da página e as permissões do navegador.

## Verificações

| Comando                | Função                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `npm test`             | Testar interações, ambiente, oclusão, FPS, tempo, telas, entradas, relevo e colisões |
| `npm run lint`         | Verificar o código com ESLint                                                        |
| `npm run format:check` | Conferir a formatação com Prettier                                                   |
| `npm run format`       | Aplicar a formatação                                                                 |
| `npm run build`        | Verificar os tipos e gerar a versão estática em `dist/`                              |
| `npm run preview`      | Servir o último build localmente                                                     |

O Vite pode avisar que o módulo do jogo excede 500 kB minificado. Ele inclui o motor 3D e é carregado depois da interface inicial.

Consulte [AGENTS.md](AGENTS.md) para conhecer a estrutura e as decisões técnicas.
