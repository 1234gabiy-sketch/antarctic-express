# 🚂❄️ ANTARCTIC EXPRESS: RUMO A EUROPA

Jogo web 2D em pixel art, visto de lado em terceira pessoa (PC e Telemóvel), onde comandas uma locomotiva a vapor através de **9 setores polares extremos** até um túnel colossal na lua **Europa** (Júpiter).

## ✨ Funcionalidades Principais
- **Vista lateral em pixel art:** parede/estrutura do vagão ao fundo, chão por onde o maquinista anda em primeiro plano — câmara fixa como num side-scroller clássico.
- **10 Setores Contínuos:** Do Setor 1 ao 6 sobre carris na Antártida; a partir do Setor 7 os carris desaparecem e o comboio desliza sobre gelo irregular até colidir no túnel colossal de Europa no Setor 10.
- **10 Bosses Únicos**, um por setor, desenhados proceduralmente em canvas 2D.
- **Avatar em pixel art recolorível:** o maquinista (desenhado e animado no Pixelwright — capuz de pele, óculos de neve, casaco de expedição) pode ser personalizado por cor (pele, casaco, óculos, calças/botas) através de recoloração de rampas em canvas.
- **Contas e Multijogador:** Registo/Login local, modo Solo, criação de salas com **código numérico de 6 dígitos**, opção de PvP e dificuldade configurável.
- **Gestão e Combate:** Alimenta a fornalha com carvão, repara o casco com sucata, enfrenta nevascas e melhora as tuas armas.
- **100% Responsivo:** Suporte completo para Teclado/Rato e Ecrãs Táteis (Joystick virtual + botões táteis).

## 🎨 Assets (gerados no Pixelwright)
- `assets/sprites/maquinista/`: frames de animação (idle, walk, jump, shoot) do maquinista, pixel art 32×32, exportados com fundo transparente.
- `assets/scene/vagao_background.png`: cenário do vagão — parede de aço rebitada com geada (acima) e chão de gelo rachado (abaixo), tileset seamless.
- O recorte de cor do avatar usa reconhecimento de rampas de cor (casaco, couro, óculos, pele) e substitui-as por uma rampa derivada da cor escolhida, diretamente em canvas, sem reexportar sprites.

## 🕹️ Motor
Canvas 2D puro (sem bibliotecas de jogo externas): parallax de céu/Júpiter/aurora, scroll contínuo do cenário conforme a velocidade do comboio, partículas de neve, luz da fornalha, inimigos e bosses desenhados proceduralmente, tudo renderizado num único `<canvas>` a 60 fps.

## 🚀 Como Jogar no GitHub Pages
1. Faz upload de todo o repositório (incluindo a pasta `assets/`) para o GitHub.
2. Vai a **Settings > Pages**, seleciona a branch `main` e guarda.
3. Abre o link gerado e boa viagem até Europa!

## 🔜 Próximos passos sugeridos
- Mais sprites no Pixelwright: inimigos próprios, locomotiva vista de lado, variações dos 10 bosses em pixel art (atualmente são silhuetas geométricas coloridas).
- Multijogador real (atualmente simulado localmente com bots) via WebSockets/servidor dedicado.
