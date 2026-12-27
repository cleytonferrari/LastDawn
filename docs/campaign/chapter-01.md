# Capítulo 01 — O primeiro amanhecer

O sobrevivente encontra uma caminhonete abandonada: é sua chance de sair da região. A
primeira partida tem como meta experimental 15–25 minutos. O veículo deverá acompanhar a
campanha e, em capítulos futuros, tornar-se uma base móvel.

## Roteiro e dependências

1. Abrir a porta do motorista e tentar dar partida revela o primeiro impedimento: a chave.
   A cabine do posto de vigia guarda a chave. A próxima tentativa revela a falta da bateria.
2. A casa está trancada. O acampamento guarda um martelo e o veículo sucateado secundário
   guarda uma barra de metal. Com a barra e o martelo, a bancada do galpão produz um pé de
   cabra. O martelo permanece na mochila.
3. O pé de cabra equipado abre a casa e rompe o cadeado do contêiner sem ser consumido.
   A casa guarda a bateria; o contêiner, um galão vazio. Instalar a bateria na caminhonete
   permite diagnosticar a falta de combustível na próxima tentativa.
4. O reservatório do posto de combustível permite encher o galão. Ao abastecer a
   caminhonete, o galão vazio retorna à mochila.
5. Com chave, bateria instalada e combustível, o sobrevivente entra na cabine, liga o motor
   e parte pela estrada em uma sequência cinematográfica. O capítulo termina com o estado
   do personagem, da mochila e do veículo pronto para uma futura continuação.

A ordem acima descreve uma primeira exploração possível. Chave, ferramentas e demais
recursos podem ser encontrados antes de qualquer diagnóstico. Abrir casa e contêiner são
ramos independentes. Só os requisitos materiais condicionam as ações. Pistas ambientais
orientam a exploração sem marcar os recursos no mapa nem antecipar todos os objetivos.

## Mapa conceitual

A estrada corre de oeste para leste (+X). A ampliação acrescenta uma faixa de 11,25 unidades
a leste, mantendo a largura de 22,5 unidades, a posição inicial e os marcos existentes.
Total: 33,75 × 22,5 unidades (759,375 unidades², +50%).

```text
                           SETOR ORIGINAL     │ EXPANSÃO A LESTE
  +Z          morros / casa · torre · lago    │ acampamento
                                               │     |    galpão
  oeste → entrada ─ caminhonete ─ barreira ────┼──────── placa ──→ saída
  -Z                  contêiner · clareira    │ sucata    posto de combustível
                                                (sem escala)
```

O galpão fica de frente para o acostamento, e a trilha lateral leva ao acampamento, para
além do galpão. O pátio do posto e a sucata ficam no outro lado da estrada. A placa aponta
para Vila Nova; a pista continua até a borda. A entrada aberta do galpão, a ilha coberta de
abastecimento, o reservatório acessível e os apoios vazios preparam o uso futuro dos locais.

| Referência       | Preparação no cenário                                                                                              |
| ---------------- | ------------------------------------------------------------------------------------------------------------------ |
| `workshop-bench` | Aproximação pelo interior, em frente à morsa e à área livre do tampo.                                              |
| `camp-hammer`    | Aproximação pelo lado sul do caixote baixo ao lado da barraca; tampo reservado para o martelo.                     |
| `wreck-metal`    | Aproximação pelo lado da estrada, junto ao compartimento dianteiro aberto; espaço reservado para revistar a barra. |
| `station-fuel`   | Aproximação sob a cobertura, em frente à torneira do reservatório, visível a partir da ilha.                       |
| `chapterExit`    | Referência na linha central da estrada, antes do limite do mapa.                                                   |

A bandeja na cabine do posto de vigia, a bancada da casa e a prateleira do contêiner
mantêm os espaços da chave, da bateria e do galão. O acampamento tem uma fogueira apagada
e um caixote à vista; as marcas no asfalto e as trilhas ligam os pátios à estrada.

## Arquitetura e riscos

- `layout.ts`, `terrain.ts` e `terrainMesh.ts`: compartilhar os novos limites e manter a
  malha e a altura de caminhada alinhadas. Movimento, descarte, câmera e F2 também precisam
  conhecer a faixa nova; a posição inicial, as alturas da malha original e as sementes
  da vegetação devem ser preservadas.
- `Shapes`, `roomLayout.ts`, `roomView` e os colisores existentes: consolidar a geometria,
  manter os vãos caminháveis e reutilizar a transição do galpão. Validar enquadramento nas
  quatro rotações, legibilidade noturna e custo de renderização da malha maior.
- `Inventory`, `WorldResources`, `resourceLayout.ts` e modelos de itens: reutilizar saque,
  coleta, descarte e atalhos. Itens críticos exigem uma política de recuperação e
  transações que validem capacidade antes de consumir ou transformar recursos.
- `Interactions`, `actions.ts`, pivôs de portas e lotes `truck-*`: reaproveitar alcance,
  cancelamento, duração em tempo real e destaque. Consolidar a transferência da bateria
  e do combustível em operações únicas; snapshots de inventário e veículo devem refletir
  apenas operações concluídas. Manter a progressão derivada das descobertas e dos estados
  efetivos para reconhecer ações fora de ordem.
- O áudio usa o mixer espacial e os efeitos existentes. A sequência final deverá reutilizar
  câmera, iluminação e transições de tela, com controle exclusivo da simulação durante
  a saída. A validação de DualSense físico e a duração real requerem uma partida humana.

## Entregas e critérios de aceitação

| Etapa                       | Depende de        | Entrega e aceitação                                                                                                                                                                                                                             |
| --------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A — Expansão e level design | Cenário existente | Área +50%; galpão, acampamento, sucata, posto, placa e saída conectados a pé. Bancada, reservatório e posições futuras definidos; colisores, transição do galpão, cenário original e visão geral preservados. Nenhuma mecânica da missão ativa. |
| B — Componentes e itens     | A                 | Sete IDs estáveis, modelos e ícones; estados visuais da caminhonete testáveis sem alterar o saque existente. Itens críticos recuperáveis mesmo após descarte ou mochila cheia.                                                                  |
| C — Equipamentos nas mãos   | B                 | Fixações reutilizáveis, equipar e desequipar via mochila e atalhos; martelo, pé de cabra, galão e garrafa visíveis. Coleta e bebida com garrafa contextual, com teclado, mouse e DualSense.                                                     |
| D — Bancada e fabricação    | A–C               | Receita de pé de cabra com barra consumida e martelo preservado; interface, progresso, animação e som. Falta de capacidade ou cancelamento não altera os materiais.                                                                             |
| E — Portas e cadeados       | B–D               | Casa e contêiner exigem pé de cabra equipado; abertura persistente na partida, cadeado alterado visualmente e ferramenta preservada.                                                                                                            |
| F — Recuperação do veículo  | A–C               | Porta, entrada e saída da cabine; diagnóstico chave → bateria → combustível; bateria visível, abastecimento no posto e no veículo. Sem perda ou duplicação em cancelamento ou repetição.                                                        |
| G — Objetivos e narrativa   | D–F               | Descobertas exibidas no contexto e consultáveis sob demanda; ações antecipadas reconhecidas e sem marcadores permanentes.                                                                                                                       |
| H — Conclusão               | F–G               | Partida, faróis, saída cinematográfica com câmera e tela final. Estado transferível, sem direção livre ou segundo mapa.                                                                                                                         |
| I — Validação da campanha   | A–H               | Partidas completas com teclado e DualSense, ordem alternativa, mochila cheia, descarte, cancelamentos, rotação, interiores e FPS. Avaliar dificuldade e meta de 15–25 minutos.                                                                  |

Cada entrega passa por `npm test`, `npm run lint`, `npm run format:check` e `npm run build`,
com registro de progresso, limitações e capturas quando pertinentes. O início da etapa
seguinte depende da aprovação da entrega. Commits e merges requerem aprovação.

## Progresso

- Planejamento e divisão técnica documentados. A Etapa I aguarda validação.
- Etapa A implementada: expansão, rotas pedestres, colisores, interior do galpão e
  reservas dos pontos da missão. Os 82 testes automatizados incluem alcance aos novos
  locais, continuidade da pista, descarte no galpão e limites da maquete.
- `npm test`, `npm run lint`, `npm run format:check` e `npm run build` passaram. O
  build mantém o aviso do Vite sobre o tamanho do módulo do jogo.
- No Chrome a 1920 × 1080, a maquete coube a 100% nas quatro orientações. O percurso
  por teclado confirmou a chegada ao galpão, o recorte do teto, a restauração ao sair e
  a chegada ao trecho final da estrada. O indicador marcou 59–60 FPS nesses pontos;
  são leituras pontuais. DualSense físico, médias por período e duração da campanha
  ainda não foram validados nesta entrega.
- [Capturas da Etapa A](../../prints/012): visão geral, interior do galpão e estrada
  junto ao posto de combustível. Etapa aprovada e registrada no commit `b2b292c`.
- Etapa B implementada: chave na bandeja do posto de vigia, bateria na bancada da casa,
  martelo no caixote do acampamento, barra no veículo sucateado e galão vazio no
  contêiner. Todos reutilizam a busca e a transferência. Os sete itens têm IDs estáveis,
  modelos low-poly e ícones de 160 × 160 renderizados a partir desses modelos; pé de
  cabra e galão cheio podem ser inspecionados em desenvolvimento.
- A mochila cheia deixa o item na origem, e o descarte só ocorre quando existe um ponto
  recuperável no mesmo nível. A restauração de recursos em F2 preserva os itens de
  campanha na mochila, no chão e nos recipientes. Iniciar nova partida repõe o saque
  original.
- **F2 → Componentes da caminhonete** mostra a bateria presente ou ausente, a porta do
  motorista e a tampa do tanque fechadas ou abertas e o capô empenado, aberto ou ausente.
  A prévia altera somente a aparência. Instalação, abastecimento e uso do veículo entram
  em etapas posteriores.
- Os 87 testes incluem as cinco origens dos itens, mochila cheia, descarte recuperável,
  restauração em F2 e independência visual da caminhonete. `npm run lint`,
  `npm run format:check` e `npm run build` também passaram. No Chrome, a prévia do
  veículo e os sete ícones na mochila foram conferidos; DualSense físico não foi testado.
- [Capturas da Etapa B](../../prints/013): caminhonete abandonada, componentes em prévia
  e itens de demonstração na mochila. Etapa aprovada e registrada no commit `b981e0e`.
- Etapa C implementada: martelo, pé de cabra, garrafas e galões podem ser equipados pela
  mochila, por `1`–`4`, por clique no atalho ou por L1/R1. O item acompanha o ID mesmo
  quando a pilha muda de posição, e retirar a última unidade limpa seu equipamento.
  As mãos voltam a ficar livres durante busca, portas, escalada e transposição.
- Encher no lago usa a garrafa vazia na mão. Se ela já estava equipada, ao completar a
  ação a garrafa cheia assume o encaixe e segue vinculada no atalho ativo quando este
  apontava para a vazia. Beber à margem usa a cheia quando equipada e, caso contrário,
  o gesto com as mãos. A animação não consome água nem altera sede ou hidratação.
- Os 90 testes incluem vínculo dos modelos ao rig, alternância pelos atalhos, perda da
  última unidade e transição da garrafa após o preenchimento. Lint, formatação e build
  passaram. No Chrome, foram conferidos mochila, teclado, mouse, R1 com Gamepad API
  simulada, preenchimento e bebida. DualSense físico não foi testado.
- [Capturas da Etapa C](../../prints/014): pé de cabra, galão e bebida à margem.
  Etapa aprovada e registrada no commit `000738a`.
- Etapa D implementada: a bancada do galpão abre uma lista de receitas com o que está
  na mochila. A primeira receita usa uma barra de metal e exige um martelo, que
  permanece na mochila. Após confirmar, o painel fecha e a fabricação dura 3,6 segundos,
  com barra de progresso, marteladas animadas e som espacial.
- Caminhar ou perder a bancada cancela a ação. Pausar preserva o progresso. Os
  requisitos são validados de novo antes da conclusão; só então a barra dá lugar ao
  pé de cabra, aproveitando o espaço liberado mesmo com a mochila cheia.
- Os 92 testes, o lint, a formatação e o build passaram. No Chrome, o martelo e a
  barra foram obtidos por saque, a primeira tentativa foi cancelada ao caminhar e
  a segunda foi concluída via Cruz simulada. Foram verificadas quatro emissões de
  som durante a animação, a entrega de um pé de cabra e a permanência do martelo.
  DualSense físico não foi testado.
- [Capturas da Etapa D](../../prints/015): receita, fabricação em andamento e
  ferramenta produzida. Etapa aprovada e registrada no commit `7d6458c`.
- [Revisão do martelo](../../prints/016): face plana voltada para a frente e unha
  para trás ao empunhar; durante a martelada, a face plana desce até a barra.
- Etapa E implementada: travas reutilizáveis por ferramenta equipada. Casa e contêiner
  iniciam trancados. O pé de cabra equipado libera cada acesso após dois segundos;
  deslocar-se, perder o alvo ou guardar a ferramenta cancela a ação. A ferramenta é
  preservada. O cadeado rompido continua na folha e a porta da casa mostra a marca
  da abertura. Fechar portas, pausar ou restaurar recursos no F2 não restaura as travas.
- Os 94 testes passaram, assim como lint, formatação e build. No Chrome, foram
  verificados a fabricação do pé de cabra, a exigência da ferramenta em mãos, o
  cancelamento, a entrada na casa, a mudança visual e sonora do cadeado e o acesso
  ao galão no contêiner. Cruz foi validada pela Gamepad API simulada; DualSense físico
  não foi testado.
- [Capturas da Etapa E](../../prints/017): casa trancada, abertura do cadeado e
  contêiner liberado. Etapa aprovada e registrada no commit `f9b947d`.
- Etapa F implementada: porta do motorista articulada com colisores móveis, entrada e
  saída animadas e diagnóstico por ordem de chave, bateria e combustível na cabine.
  A chave fica na mochila. Os trabalhos no motor e no tanque podem ser feitos antes
  do diagnóstico, se os recursos já estiverem disponíveis.
- Instalar consome uma bateria e exibe o componente. No posto, o galão vazio vira
  cheio; no tanque, o cheio vira vazio. A troca ocorre junto com a mudança de estado
  ao completar a ação. Caminhar, perder o alvo ou retirar o recurso cancela a operação.
  A partida do motor e a saída do setor ficam para a Etapa H.
- Os 96 testes, o lint, a formatação e o build passaram. No Chrome, foram conferidos
  abertura e fechamento da porta, entrada e saída, diagnóstico progressivo,
  cancelamento da instalação, bateria visível, enchimento no posto e abastecimento
  com devolução do galão vazio. Para isolar a recuperação, os itens iniciais foram
  fornecidos pelo F2. DualSense físico não foi testado.
- [Capturas da Etapa F](../../prints/018): diagnóstico, bateria instalada e
  abastecimento. Aprovada para prosseguir.
- Etapa G implementada: **Pausa → Objetivos** reúne descobertas da partida. A primeira
  tentativa de partida revela o próximo impedimento; o painel também reconhece os
  reparos feitos antes do diagnóstico. As pistas mudam conforme a mochila e o veículo,
  sem marcadores no mapa. Revistar a bandeja, a bancada ou a prateleira pela primeira
  vez com o item presente registra a descoberta, mesmo se a mochila estiver cheia.
  Uma nova partida limpa as anotações.
- Os 98 testes, o lint, a formatação e o build passaram. A validação visual do painel
  e o teste com DualSense físico ainda estão pendentes. Etapa aprovada para prosseguir.
- Etapa H implementada: a tentativa de partida com chave na mochila, bateria instalada
  e combustível inicia a saída cinematográfica. A porta fecha, o motor liga e o farol
  intacto acende. O veículo afasta a barreira de madeira e segue pela estrada para leste.
  A câmera acompanha a caminhonete até a transição para a tela **Rumo a Vila Nova**.
- A sequência tem controle exclusivo, sem condução livre. Ao concluir, o jogo preserva
  em memória a posição do sobrevivente e do veículo, o tempo do mundo, a mochila, os
  atalhos e o estado da caminhonete. A tela final permite voltar ao menu. Uma nova
  partida restaura o posto de vigia, a barreira e a caminhonete abandonada.
- Os 100 testes, o lint, a formatação e o build passaram. Os testes cobrem os
  requisitos da partida, o farol, o percurso, o estado de continuação e a volta ao
  menu. A Etapa I ainda requer partidas completas no navegador, incluindo DualSense
  físico, FPS e duração da campanha.

### Etapa I — validação antes do polimento

Os dois testes `capítulo 01: do saque à saída` em `tests/terrain.test.mjs` usam a
mesma mochila e o mesmo mundo ao longo de cada percurso. Um começa pelas tentativas
de partida; o outro abastece e instala a bateria antes de buscar a chave. Ambos
transferem os itens dos recipientes, fabricam a ferramenta, abrem os acessos e
conferem o estado levado para Vila Nova. O teste abrevia o deslocamento entre
locais e consulta o quadro final da saída. Não mede tempo de jogo nem FPS.

Validação manual pendente:

| Partida                                               | O que observar                                                                                                                                                                                                                                  |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Teclado, primeira exploração, sem consultar o roteiro | Cronometrar do início ao fim, anotar o tempo até a primeira tentativa de partida e onde faltaram pistas. Comparar a duração com a meta experimental de 15–25 min.                                                                               |
| DualSense, ferramentas primeiro                       | Trocar de dispositivo durante a exploração, abastecer antes da bateria, buscar a chave por último e verificar a saída, o retorno ao menu e o reinício.                                                                                          |
| Recuperação                                           | Encher a mochila antes da busca, liberar espaço, guardar a chave em outro recipiente e recuperá-la. Cancelar a fabricação e o abastecimento e conferir as quantidades.                                                                          |
| Câmera e desempenho                                   | Conferir a maquete nas quatro orientações a 100%, entradas e interiores à noite, visibilidade do motorista e percurso da saída. Em F2 a 30×, comparar médias dos quatro períodos com posição e zoom fixos, registrando resolução e dispositivo. |

### Plano de melhorias após a validação

Validar cada entrega antes de iniciar a seguinte. Preservar os dois percursos acima.

1. **Abertura e pistas:** motivar a inspeção da caminhonete, reconhecer materiais já encontrados e indicar como recuperar itens movidos. Conferir as pistas com a mochila cheia e em ordem alternativa.
2. **Oficina, posto e estrada:** identificar funções pela fachada, sinalização e desgaste. Detalhar a caminhonete, mantendo as aproximações, o agachamento sob a placa e a pista de saída livres.
3. **Histórias no cenário:** diferenciar casa, acampamento, contêiner e lago com vestígios de ocupação. Verificar os recortes, as margens acessíveis e as colisões.
4. **Câmera e interface:** preservar a visão geral inicial, testar aproximação opcional, ocultação de controles e FPS, acesso a objetivos, notificações e nomes das regiões.
5. **Ambiente:** integrar movimento e sons locais ao vento, horário e mixer. Comparar FPS, repetição dos sons e comportamento em pausa.
6. **Mochila e consumo:** distinguir recipientes vazios, organizar itens, preservar atalhos e tornar água e alimentos úteis. Validar o retorno da garrafa vazia com mochila cheia.
7. **Fabricação:** ampliar receitas e indicar materiais conhecidos. Conferir capacidade, cancelamento e preservação das ferramentas.
8. **Exploração opcional:** documentos, esconderijos e passagens agachadas. Manter a campanha concluível sem colecionáveis e validar os controles.
9. **Salvamento local:** restaurar mundo, personagem, recursos, descobertas e veículo. Testar recarga, dados incompatíveis e nova partida.

#### Polimento implementado

- A primeira cena sugere inspecionar a caminhonete. As pistas da oficina reconhecem
  ferramentas encontradas fora de ordem e procuram itens conhecidos no chão ou
  nos recipientes atuais. Os objetivos podem ser abertos sem passar pela pausa.
- A oficina e o posto usam sinalização integrada às malhas. A estrada tem vestígios
  perto da caminhonete; a casa, o acampamento, o contêiner e o lago receberam detalhes
  de ocupação. A decoração nova preserva as aproximações e os colisores da campanha.
- O HUD mostra a região atual, oferece três enquadramentos no percentual do zoom
  e permite ocultar o contador de FPS pelo F2. Recipientes já revistados sinalizam
  quando estão vazios. A organização da mochila agrupa pilhas sem perder atalhos
  ou itens equipados. O ambiente tem sons pontuais com distância e vento.

#### Sobrevivência, exploração opcional e salvamento

- Os indicadores de hidratação e energia ficam acima dos atalhos da mochila.
  Ambos os valores caem durante a exploração. Valores baixos reduzem a velocidade
  a pé, sem morte nem bloqueio da missão. Na mochila, **Comer** e **Beber** iniciam uma
  ação que pode ser cancelada com movimento. A garrafa vazia volta à mochila ou cai
  num ponto alcançável se não houver espaço. Na margem, beber do lago continua disponível.
- Na bancada, **Filtro de campo** usa tecido e sucata e permite encher garrafas com
  água tratada. **Lenha preparada** usa madeira e tecido; pode ser usada na fogueira
  do acampamento para recuperar energia. As duas receitas são opcionais. Os detalhes
  da mochila indicam em quais receitas o item selecionado é utilizado.
- Quatro documentos podem ser lidos e revisitados no diário. Um deles fica em um
  abrigo com suprimentos. Use **C** ou **R3** para se agachar. O personagem permanece
  abaixado enquanto não houver altura para se levantar.
- **Pausa → Salvar partida** grava um slot local neste navegador. No menu, **Continuar
  partida salva** restaura a posição, o horário, as condições do sobrevivente, a mochila,
  o saque e os itens no chão, as portas, as descobertas e os reparos do veículo. O
  ponto é gravado fora da cabine, de travessias e de ações em andamento. **Iniciar jogo**
  não apaga o save; **Salvar partida** substitui o slot.
- Os testes exercitam cancelamento de consumo, mochila cheia, fabricação, retorno da
  garrafa, acesso ao abrigo, reconstituição do mundo e rejeição de saves incompatíveis.
  Os dois percursos da campanha continuam passando sem usar as mecânicas opcionais.

Ainda falta validar a leitura visual e sonora no navegador, o ritmo das condições do
sobrevivente, o salvamento após recarga da página e os controles com DualSense físico.
