# Interiores do primeiro setor

- **Contêiner:** o cadeado impede a primeira abertura até ser rompido com o pé de cabra
  equipado. O cadeado danificado acompanha uma das folhas. A prateleira dá acesso ao
  galão vazio e a todo o saque do contêiner; a caixa e o estojo são decorativos.
- **Cabine do posto:** a escada leva à mesma varanda. A porta dá acesso à mesa com
  papéis e à bandeja revistável com a chave, à cadeira e ao armário revistável.
- **Casa:** uma rampa baixa acompanha a soleira da porta, que começa trancada. Depois
  de liberada com o pé de cabra equipado, a porta pode ser fechada e reaberta. Há armário,
  baú e bancada revistáveis; a bateria fica na bancada.
- **Galpão:** o vão aberto dá acesso à bancada de manutenção, à morsa e ao gaveteiro.
  A bancada permite fabricar um pé de cabra com barra de metal e martelo. O posto de combustível tem uma área coberta
  aberta, percorrível entre os pilares, a bomba e o reservatório.

`InteriorTransition` mantém estados exterior, entrando, interior e saindo, além de um
progresso reversível em tempo real. O volume inclui altura e usa margens distintas para
entrar e sair. O zoom progride até 330% e recupera o valor externo ao sair. O teto e as
paredes voltadas para a câmera perdem opacidade gradualmente, em conjunto com a
oclusão do personagem; os colisores continuam ativos. A altura impede que o jogador
sobre o teto do contêiner acione o interior pelo alto.

Uma luz local reutilizada acompanha a transição e complementa o ciclo de dia e noite,
sem criar outro mapa de sombras. Os passos reutilizam os efeitos de metal no contêiner,
madeira na cabine e na casa e pedra na soleira. As buscas usam as mesmas animações,
sons e telas de transferência dos outros recipientes. Os limites dos apoios e os
colisores móveis podem ser inspecionados em **F2 → Colisores, escadas e superfícies**.
