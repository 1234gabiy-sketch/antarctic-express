# 🚂❄️ ANTARCTIC EXPRESS: RUMO A EUROPA

Jogo web 2D em pixel art, visto de lado em terceira pessoa (PC e Telemóvel), onde comandas uma locomotiva a vapor através de **9 setores polares extremos** até um túnel colossal na lua **Europa** (Júpiter).

## ✨ Funcionalidades Principais
- **Vista lateral em pixel art**, com movimento nas 4 direções (WASD/setas) e salto dedicado (Espaço).
- **Locomotiva, inimigo, trilhos e itens em pixel art** (Pixelwright): a locomotiva aparece desenhada e centrada no ecrã — é literalmente "o comboio no meio".
- **Só duas coisas para giro:** a tua **vida** e o **combustível**. Começas com uma **pá** (arma inicial infinita) e uma **mochila de 5 slots** para carvão/combustível orgânico.
- **Condução obrigatória:** o comboio só anda depois de ires à alavanca central e premires **E**. Sem combustível, para — tens de voltar lá.
- **Cada setor dura exatamente 2 minutos contínuos** à velocidade máxima, sem parar, até aparecer o boss.
- **Área segura a meio de cada setor:** um mercador aparece onde podes vender saque por **moedas** (🪙, diferentes de sucata 🔩), comprar carvão, armas novas (carabina, lança-chamas) ou mais slots de mochila.
- **Corpos de monstros servem de combustível** (mais fraco que o carvão, mas em desespero ajuda).
- **Melhorias do comboio com sucata** — um recurso automático, obtido ao abater inimigos, distinto das moedas da loja.
- **20 Classes de avatar** com raridade ponderada: 10 comuns (1/10), 4 raras (1/30), 3 épicas (1/60), 2 míticas (1/100) e 1 secreta (1/455) — sorteáveis na personalização.
- **Mods independentes** (ao estilo Minecraft) nas Definições: carvão infinito, dano duplo, nevasca permanente, gravidade reduzida, inimigos rápidos, saque abundante.
- **Multijogador real por WebSocket**: o site corre como *Web Service* no Render (`server.js`), servindo o jogo e sincronizando jogadores da mesma sala (código de 6 dígitos) em tempo real — sem bots falsos.
- **100% Responsivo**, com Joystick virtual (agora também vertical) e botões táteis.

## 🎨 Assets (gerados no Pixelwright)
- `assets/sprites/maquinista/`: animações do maquinista (idle, walk, jump, shoot).
- `assets/sprites/locomotiva/locomotiva.png`: locomotiva vista de lado.
- `assets/sprites/espectro/`: criatura inimiga genérica (espectro de gelo).
- `assets/sprites/icones/`: ícones de carvão, sucata, pá, combustível orgânico e moeda.
- `assets/tiles/trilhos.png`: trilho de metal sobre travessas de madeira na neve.
- `assets/scene/vagao_background.png`: cenário do vagão (parede acima, chão abaixo).

## 🖥️ Correr localmente / fazer deploy
Este projeto já não é um site estático: é um **Web Service Node** (serve os ficheiros do jogo e o WebSocket de multijogador no mesmo processo).

```bash
npm install
npm start   # lê a variável PORT; serve o jogo em http://localhost:PORT
```

No **Render**: cria um **Web Service** (não um Static Site) apontado a este repositório — o `render.yaml` já define `buildCommand: npm install` e `startCommand: npm start`. Depois de publicado, o jogo liga-se automaticamente ao WebSocket em `/ws` no mesmo domínio.

## 🔜 Próximos passos sugeridos
- Pixel art dedicada para cada um dos 10 bosses (atualmente continuam como silhuetas geométricas coloridas; só o inimigo comum tem sprite próprio).
- Sincronizar combate/dano entre jogadores no WebSocket (hoje sincroniza posição/animação; dano e drops continuam locais a cada cliente).
- Guardar classes/avatares/salas num backend persistente em vez de `localStorage`.
