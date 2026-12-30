# NOX

Rastreador pessoal de sono, progresso e conquistas. Os dados ficam só no aparelho (IndexedDB).

## Colocar no celular (Android)
O app precisa estar em um endereço `https://` para poder ser instalado. Abrir o `index.html` direto do arquivo não instala.

1. Publique o conteúdo desta pasta em uma hospedagem de arquivos estáticos (por exemplo GitHub Pages ou Netlify).
   - GitHub Pages: crie um repositório, envie todos os arquivos (mantendo as pastas), abra Settings > Pages, escolha o branch `main` e a pasta `/ (root)`.
2. Abra o endereço no Chrome do celular.
3. Menu (três pontos) > "Instalar app" ou "Adicionar à tela inicial".
4. Depois do primeiro carregamento, funciona sem internet.

A hospedagem só entrega os arquivos do app. Seus registros não são enviados para ela.

## Modo Vou dormir
Toque em "Vou dormir" na tela inicial. A notificação traz os botões de acordar e pausar e volta se for dispensada enquanto o cronômetro estiver ligado. Ao encerrar, o NOX mostra o resultado para conferir antes de salvar. Os segundos do cronômetro aparecem só dentro do app.

## Regras e extras
- No máximo 14 horas por dia; só dá para registrar a noite no próprio dia.
- O cronômetro desliga sozinho em 10 horas (aplicado quando o app ou a notificação são usados).
- Lembrete diário e backup automático dependem do que o Android e o Chrome permitem.

## XP e correções
- Prêmios ganhos hoje são desfeitos se a correção ou exclusão de um registro os invalidar.
- Sonecas são somadas ao registro do dia.

## Atualizar
Ao mudar qualquer arquivo, aumente o número da versão do cache em `sw.js` e publique de novo.

## Estrutura
- `js/logic.js`: regras (XP, níveis, missões, medalhas, estatísticas, backup)
- `js/db.js`: armazenamento local
- `js/app.js`: telas e interações
- `js/share.js`: imagem de conquista
- `css/styles.css`: visual

## VitaHub
`index.html` é o hub; `sono.html` é o antigo NOX; `agua/` é o AQUA. Os nomes internos de armazenamento (`nox`, `aqua`) foram mantidos para preservar os dados.
`academia/` é a rotina de treino. Fotos em `academia/img/`: yuhonas/free-exercise-db (Unlicense, domínio público).

`saude/` calcula calorias (estimativa) e escaneia comida. Código de barras usa o Open Food Facts; fotos usam a API do Gemini com a chave do próprio usuário, guardada só no aparelho (nunca no repositório).

## Calistenia e amigos
- Prancha: de lado, vale com o corpo reto e um pouco acima do chão; o cronômetro começa ao firmar a pose e para no instante em que você cai ou sai.
- A câmera confere a posição de começo por cerca de 0,7 s (sem calibração) e já conta. A flexão funciona de frente (melhor) e de lado.
- Na batalha, o fogo marca só os marcos (a cada 10 repetições, liderança, fim) e o aviso de liderança aparece no máximo 3 vezes.
- Convites de batalha e pedidos de amizade aparecem em qualquer tela (`js/avisos.js`). Pelo código, a amizade só vale depois que o outro aceita; pelo link, quem abre o link aceita na hora.
- Replay: cada série de calistenia grava o vídeo da câmera (sem esqueleto) no aparelho (IndexedDB). O botão Rever toca o vídeo com linha do tempo e velocidade 0,5x/1x/2x. O vídeo se apaga sozinho depois de 12 horas e nada sai do aparelho.


## Programa de 12 semanas (Academia > Programa)
- 3 treinos por semana (empurrar, pernas, puxar), com metas que saem do seu recorde e sobem sozinhas; semanas 4, 8 e 12 são de descanso ativo.
- Recordes ficam guardados à parte e não se apagam. Série sem câmera pode ser anotada à mão.
- Sugere a variação mais difícil de cada exercício quando o recorde passa do limite.
- Conta é opcional: só aparece em Amigos. Na primeira abertura com internet o detector de corpo é baixado para a câmera funcionar offline.
