# Interiores do primeiro setor

- **Contêiner:** as portas e a busca original continuam disponíveis. A prateleira
  metálica tem uma caixa, um estojo com inventário próprio e lugar para um futuro galão.
  O cadeado acompanha uma das folhas, sem bloquear a abertura.
- **Cabine do posto:** a escada leva à mesma varanda. A porta dá acesso à mesa com
  papéis e uma bandeja para a futura chave, à cadeira e ao armário revistável.
- **Casa:** uma rampa baixa acompanha a soleira da porta. Há armário e baú revistáveis,
  detritos e uma bancada com espaço para a futura bateria.
- **Galpão:** o vão aberto dá acesso à bancada de manutenção, à morsa e ao gaveteiro.
  A bancada é cenográfica nesta etapa. O posto de combustível tem uma área coberta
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
