# Interiores — base experimental

`InteriorTransition` mantém estados exterior, entrando, interior e saindo, além de um
progresso reversível em tempo real. O volume inclui altura e usa margens distintas para
entrar e sair. O jogo aplica uma curva suave ao zoom e à visibilidade das malhas do teto
e da parede dianteira, sem alterar os colisores. A câmera conserva o zoom externo.

Esta base não implementa ainda os demais requisitos da Fase 12.1: objetos internos,
recipientes independentes, iluminação e acústica internas, identificação do ambiente,
painel F2, capturas e validação da experiência. A integração com oclusão e a geometria
precisam de validação visual, inclusive ao subir no teto e ao inverter a transição.
