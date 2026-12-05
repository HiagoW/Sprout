# Sprout

App de foco com gamificação: cada minuto focado rende sementes e ajuda a restaurar uma área degradada do Cerrado.

## Como usar

Abra o `index.html` no navegador (Chrome ou Edge). Não precisa instalar nada.

- `index.html?demo`: modo demonstração, com área avançada, itens e histórico. Nada é salvo.
- `index.html?demo=0` … `?demo=5`: demo começando em cada estágio da restauração.
- `index.html?demo&pdf`: abre um PDF de exemplo no modo leitura. Acrescente `&focus` para ligar o foco e `&menu` para abrir o menu.
- `tests/engine.test.html`: testes da lógica do jogo. Abra no navegador e veja se aparece "OK".

Os dados ficam no `localStorage` do navegador. Use **Você → Exportar dados** para fazer backup.

## Como o jogo funciona

| Mecânica | Regra |
|---|---|
| Sementes | 1 por minuto de foco, multiplicada pelo combo e pelos itens |
| Combo | x1 até 10 min, x1,2 até 25, x1,5 até 45, x2 depois. Pausar zera o combo |
| Sair da aba | até 30 s: nada acontece; mais de 30 s: combo zera; 3 min: perde 25% das sementes da sessão; 10 min: perde 50% (ajustável) |
| Meta | 25, 45 ou 60 min ou livre. Cumprir a meta dá +10% |
| "O que aprendi?" | Uma frase no fim da sessão dá +15% |
| Restauração | Os minutos acumulados avançam 6 estágios de sucessão (pasto degradado → vereda) |
| Expedições | Custam sementes; as mais caras têm mais chance de espécies raras |
| Habitat | Cada espécie tem um estágio mínimo (`minStage`) e uma zona. Se a raridade sorteada ainda não tem habitat, o sorteio cai para uma raridade menor |
| Na paisagem | Espécies descobertas aparecem no terreno, na zona delas, quando a área já tem o habitat |
| Achado do foco | Sessões de 15 min ou mais dão uma espécie grátis |
| Modo leitura | O PDF ocupa a tela inteira (PDF.js). Ficam visíveis só a pílula do cronômetro (✎ anota, ☰ abre o menu) e o número da página. Esc sai da leitura sem encerrar o foco |
| Páginas lidas | Contam com o foco ligado: a página precisa estar dominante na tela por 20 s, uma vez por arquivo, até 3 por minuto focado |
| PDF concluído | O usuário marca. Vale para conquista com 70% ou mais das páginas lidas aqui dentro (PDF de 5 páginas ou mais) |
| Continuar lendo | Os 3 últimos PDFs ficam guardados no navegador (IndexedDB) e reabrem na última página |
| Conquistas | 40 conquistas (bronze 15, prata 50, ouro 150, diamante 300 sementes), 5 delas secretas. Muitas dão um título |
| Títulos | Escolha um em Você. Ele aparece com o personagem |
| Sequência | Dias com 10 min de foco ou mais |
| Pra depois | Lista rápida (tecla `/`) para anotar o que tirou sua atenção sem sair do app |

## Estrutura

```
index.html          telas (Foco, Área, Álbum, Loja, Você)
css/style.css       visual, responsivo (navegação embaixo no celular)
js/data.js          conteúdo: estágios, espécies, itens, expedições, regras
js/engine.js        regras puras (sem DOM): tick, combo, penalidade, sorteio, páginas
js/achievements.js  conquistas, títulos e contadores (state.stats)
js/reader.js        modo leitura (PDF.js da cdnjs, worker via Blob para funcionar em file://)
js/demopdf.js       gera um PDF de exemplo para o modo demo
js/store.js         salvar/carregar, demo, backup
js/scene.js         desenhos SVG: paisagem por estágio e personagem
js/app.js           liga estado e telas
tests/              testes do engine
```

Para mudar o balanceamento, edite `js/data.js`. Para mudar o nome, altere `MA.APP_NAME` em `js/data.js` e o `<title>` em `index.html`.

## Próximos passos

1. Escolher o nome definitivo.
2. Leitor: camada de texto (selecionar e buscar), sumário, destaques.
3. "Plante a flora, a fauna vem": o usuário planta as mudas descobertas na zona certa, e as interações ecológicas (lobo-guará + lobeira, arara + buriti) dão bônus.
4. Trilhas da semana: 3 desafios sorteados toda segunda, com expedições grátis como prêmio.
5. Cosméticos exclusivos para conquistas de ouro e diamante.
6. Novos biomas ao concluir o Cerrado: Mata Atlântica, Caatinga, Pantanal.
7. PWA (instalar no celular, funcionar offline); depois, app nativo (Capacitor ou React Native).
8. Conta e sincronização entre aparelhos.

## Ideias de nome

- Mata Atenta: Mata Atlântica + atenção
- Focoresta: foco + floresta
- Concerrado: concentrado + Cerrado
- Raiz Quadrada: estudo + raízes
- Tatu Focado: o tatu cava fundo, como no trabalho focado
- Reflorescer: refloresta + florescer
