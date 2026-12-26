# LastDawn

Projeto experimental de exploração, sobrevivência, coleta e reconstrução em um mundo pós-apocalíptico. A primeira etapa apresenta o **Posto de vigia**, um diorama 3D com câmera isométrica fixa, sombras e indicador de FPS. As mecânicas de sobrevivência ainda não fazem parte desta versão.

## Executar localmente

Use Node.js 24 LTS (versão testada), npm e um navegador com WebGL habilitado. Na pasta do projeto:

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite (normalmente `http://localhost:5173`). Não é necessário configurar backend, banco de dados ou variáveis de ambiente.

## Controles

- Roda do mouse sobre a cena ou botões `+` e `−`: zoom de 60% a 220%.
- Teclas `+`, `=` e `-`: ajustar em passos de 10 pontos percentuais.
- Tecla `0` ou botão de seta circular: voltar a 100%.

A câmera preserva o zoom ao redimensionar a janela. O indicador no canto superior direito mostra os quadros por segundo medidos pelo Babylon.js.

## Verificações

| Comando                | Função                                                  |
| ---------------------- | ------------------------------------------------------- |
| `npm run lint`         | Verificar o código com ESLint                           |
| `npm run format:check` | Conferir a formatação com Prettier                      |
| `npm run format`       | Aplicar a formatação                                    |
| `npm run build`        | Verificar os tipos e gerar a versão estática em `dist/` |
| `npm run preview`      | Servir o último build localmente                        |

O Vite pode avisar que o arquivo principal excede 500 kB minificado. Ele inclui o motor 3D usado desde a primeira cena.

Consulte [AGENTS.md](AGENTS.md) para conhecer a estrutura e as decisões técnicas.
