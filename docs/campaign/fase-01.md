# Fase 01 — O primeiro amanhecer

**Status:** trilha, portão de serviço, circuito da oficina, bomba e nova tentativa
de partida implementados. A faixa norte separa a casa da torre e recebe uma
caverna com bunker. A cancela de saída continua condicionada à validação.
O [Capítulo 01](chapter-01.md) registra as entregas anteriores do Mapa 1.

## Objetivo e diagnóstico

Escapar do setor inicial pela estrada rumo a Vila Nova numa caminhonete que mal
voltou a funcionar. Torná-la confiável fica para a Fase 02.

No percurso original, o jogador reúne martelo e barra, fabrica um pé de cabra, abre a casa para
pegar a bateria e o contêiner para pegar o galão vazio. A chave está na torre;
o combustível, no posto. Com a chave, a bateria instalada e o tanque abastecido,
o veículo parte em uma cinemática. Os reparos e a coleta podem acontecer fora da
ordem sugerida pelas pistas.

A estrada orienta bem e a maquete tem marcos fáceis de reconhecer. Para quem já
sabe onde estão as peças, porém, boa parte da fase vira coleta e entrega. O objetivo
da revisão é criar problemas que o jogador entenda pelo cenário e resolva com
escolhas de rota e interação. A meta experimental continua em **15–25 minutos na
primeira exploração**; conhecer a solução pode encurtar a partida.

## Mapa, rotas e câmera

- **Circuito do lago:** a estrada é a rota direta e legível pela
  frente da oficina até o posto. Pelos fundos, o jogador sai do acampamento,
  contorna o lago e chega atrás da oficina, junto ao quadro elétrico. O portão,
  aberto por dentro, liga esse caminho ao posto e vira atalho no retorno.
- **Faixa norte:** mais 5 unidades na profundidade, do lado do lago, para chegar a
  **33,75 × 27,5** (**+22% de área**) sem alongar o asfalto. A casa fica no canto
  noroeste e a torre recua da estrada. Trilhas conectam a casa, a torre e a
  caverna ao circuito dos morros.
- **Torre de vigia:** manter a chave na cabine. Se a ligação entre a trilha e o posto
  estiver difícil de ler, testar um mapa de manutenção na torre que indique a
  passagem e o acesso aos fundos. Se a rota já estiver clara, a chave basta.
- **Sem névoa de exploração:** a 100%, a maquete inteira continua visível no
  enquadramento inicial. O jogador pode ver onde fica um portão sem saber como se
  chega ao outro lado. Cabos, trilhas, sinalização e mudanças de estado devem
  comunicar essas relações. Subir na torre não depende de revelar terreno.

## Interações e sequência

1. **Diagnosticar e fabricar.** Incentivar a inspeção da caminhonete e aproveitar
   as pistas contextuais já existentes. Manter o pé de cabra como receita manual
   de martelo e barra, disponível sem eletricidade. Casa, contêiner e torre
   continuam com suas funções, sem exigir a mesma ordem em toda partida.
2. **Restaurar energia ou usar o reservatório.** No posto, mostrar a bomba apagada.
   O cabo de serviço leva ao quadro atrás da oficina; religar o circuito acende
   a oficina e libera a bomba. A torneira manual já existente permanece acessível
   sem energia, com a pista no registro da oficina. As duas opções abastecem o
   mesmo galão. A eletricidade começa como um estado local com efeitos visíveis;
   não exige consumir a bateria nem o combustível da caminhonete.
3. **Prototipar a liberação da saída.** A cinemática atual afasta a barreira de
   madeira. Testar uma cancela final (distinta do portão de serviço da trilha) que
   possa ser aberta pelo comando energizado perto do posto ou destravada com o pé
   de cabra pelo lado de serviço. A solução manual precisa ser alcançável a pé com
   toda a rede apagada; o portão do atalho também deve abrir por dentro sem energia.
   Tornar a cancela condição de saída só se ela der valor às duas rotas sem exigir
   uma ida e volta de rotina. Caso contrário, manter a saída cinematográfica atual.
4. **Partir por pouco.** Com os requisitos atendidos, mostrar a primeira tentativa
   falhar brevemente, o motor pegar em seguida e os faróis disponíveis acenderem.
   A falha é parte da cena, sem exigir outro item ou nova tentativa do jogador.
   A caminhonete sai devagar rumo a Vila Nova. Preservar o estado da mochila, do
   sobrevivente e do veículo para a continuação, mantendo a saída cinematográfica.
5. **Explorar a caverna (opcional).** Passar agachado pela entrada baixa, abrir
   a porta do bunker com a senha memorizada ao ler a lápide de Marta e revistar
   a caixa de peças. O personagem começa com quatro espaços nos bolsos; vestir
   a mochila do bunker libera doze espaços. O farol reserva pode ser instalado
   na caminhonete e segue no estado do veículo entregue para Vila Nova. O rodapé
   e a soleira ficam visíveis durante o recorte, e as lápides de Marta e Elias
   podem ser revisitadas no diário. Partidas salvas antes da mudança mantêm a
   mochila que já estava disponível.
6. **Encontrar o parquinho de Lia (opcional).** A trilha depois do acampamento
   leva ao balanço, ao escorregador e a um banco com vestígios da festa. A inscrição
   do balanço conta uma lembrança do aniversário e fica registrada no diário.
   O jogador pode subir e deslizar pelo escorregador; os assentos reagem à passagem.

## Ordem de implementação e validação

1. **Medir o percurso atual.** Observar uma primeira partida sem instruções e
   separar tempo de caminhada, descoberta e interação. Anotar onde faltou uma
   pista, onde houve volta desnecessária e o que já funciona.
2. **Testar a trilha e o portão.** Comparar os trajetos pelos dois lados, inclusive
   na volta. Se abrir o portão não influenciar o caminho escolhido, ajustar o
   relevo ou o traçado. Avaliar também como a trilha norte muda o acesso à casa e
   à torre.
3. **Adicionar energia após validar a rota.** Conferir abastecimento pela bomba e
   pela torneira com a energia desligada, visibilidade das pistas de dia e à noite,
   salvamento do estado do circuito e do portão, mochila cheia e ações canceladas.
   Reutilizar os estados e as interações existentes quando couber.
4. **Validar a conclusão.** Se a cancela entrar, concluir a partida pelos dois
   caminhos e em ordens diferentes de coleta e reparo. Conferir o estado entregue
   na saída e testar teclado e DualSense. Se o mapa crescer, comparar FPS, colisões
   do relevo e enquadramento a 100% nas quatro orientações.

Os testes com os colisores reais cobrem a trilha até o portão, a passagem aberta
até o posto, a bomba desligada e energizada, a torneira manual e a restauração
do circuito e do portão. Também cobrem os caminhos novos, a entrada agachada,
o saque e o farol instalado, incluindo a migração do formato anterior de save.
As partidas humanas ainda precisam confirmar o enquadramento da área ampliada,
a leitura dos percursos e do interior e a duração antes de decidir pela cancela
ou por uma pista extra na torre.

## Progressão da caminhonete depois do Mapa 1

| Fase                           | Papel do veículo e objetivo                                                                                                                                                                                                                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **02 — Restos da civilização** | Na cidade abandonada e na oficina mecânica, recuperar portas e lataria, trocar pneus, reparar iluminação e estrutura, e reunir ferramentas. A caminhonete passa de improvisada a confiável para viajar.                                                                                           |
| **03 — Uma casa sobre rodas**  | Na zona rural, recuperar a carroceria e transformar a caçamba em armazenamento que acompanha o jogador entre mapas. Instalar bancada, reservatórios de água e cozinha simples para criar uma base móvel.                                                                                          |
| **04 — Além do horizonte**     | No complexo industrial e na região montanhosa, instalar a barraca de teto para estacionar, abrir, subir e dormir. Placas solares e baterias começam servindo à iluminação, à água e aos equipamentos. Considerar a adaptação do motor elétrico quando a autonomia da viagem tiver efeito no jogo. |
| **05 — Um novo começo**        | Chegar a um vale seguro, estabelecer um acampamento permanente e restabelecer energia e água com os recursos e equipamentos acumulados. A campanha passa de sobreviver para reconstruir.                                                                                                          |

A Fase 01 entrega a fuga e prepara a continuidade. Armazenamento ampliado, bancada
móvel, barraca, sono e geração de energia embarcada ficam para seus próprios mapas.
