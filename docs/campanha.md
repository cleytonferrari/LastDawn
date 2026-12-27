# Campanha 01 — O primeiro amanhecer

A caminhonete é o eixo visual da campanha: abandonada, mas recuperável, ela deve
acompanhar a passagem da sobrevivência imediata para a reconstrução e a esperança.
Cada melhoria futura deverá aparecer fisicamente no modelo 3D.

1. **O primeiro amanhecer:** recuperar o funcionamento básico do veículo.
2. **Restos da civilização:** reparar a lataria e os componentes mecânicos.
3. **Uma casa sobre rodas:** transformar a carroceria em base móvel, com armazenamento,
   cozinha e ferramentas.
4. **Além do horizonte:** instalar barraca de teto, energia solar e propulsão elétrica.
5. **Um novo começo:** alcançar uma região segura e estabelecer uma base permanente.

Veja o [roteiro, mapa conceitual e etapas do Capítulo 01](campaign/chapter-01.md).

## Preparação do primeiro setor

A bateria, o combustível e a chave são referências para trabalho futuro, não itens ou
objetivos implementados. Não há condução, reparação, instalação, arrombamento ou crafting.
O cadeado do contêiner é apenas decorativo e não altera suas portas.

A caminhonete usa lotes `truck-*` independentes para chassi, cabine, portas, capô,
motor, rodas, para-lama, para-choque, luzes e carroceria. A porta do motorista tem
pivô próprio; o motor é visível sob o capô empenado, e o suporte está vazio para a
futura bateria. O saque usa os mesmos pontos de interação e destaca o conjunto.

Os [três interiores](interiores.md) são exploráveis. O espaço para o galão fica na
prateleira do contêiner; a bandeja para a chave, sobre a mesa do posto; a bancada da
casa tem uma marca onde a bateria poderá ser encontrada. Esses sinais ligam o abandono
do setor ao futuro trabalho de recuperação do veículo.

As [capturas do primeiro setor](../prints/011) registram o contêiner e a caminhonete
junto à estrada, a cabine sobre a varanda e a iluminação noturna da casa.

Na validação em Chrome a 1920 × 1080, os três interiores foram percorridos nos
ângulos de 0°, 90°, 180° e 270°. Foram conferidos entrada, saída, transparência de
teto e paredes e saque. A mensagem contextual tem contraste de cerca de 14,7:1
mesmo sobre um fundo completamente branco.

Com posição fixa no centro da maquete e zoom fixo, um ciclo a 30× manteve 60 FPS nos quatro períodos
nas duas versões. No Chrome headless a 1920 × 1080, o tempo médio de tarefas da thread
principal passou de 4,58 para 7,01 ms por quadro. A medição não estima a margem da GPU.
