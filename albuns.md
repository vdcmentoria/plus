# Frame+ Pro — Arquitetura e Guia de Álbuns / Fotolivros (`albuns.md`)

Este documento consolida a análise técnica dos repositórios open-source de referência avaliados para fotolivros, os diferenciais adotados no **Frame+ Pro**, os fluxos de negócio (cliente e fotógrafo), a arquitetura dos módulos em `src/components/photobook/` e as especificações de fechamento para gráfica.

---

## 1. Fluxo Principal de Negócio (Dupla Modalidade)

O sistema suporta dois caminhos complementares na mesma galeria pública:

1. **Opção A — Cliente Seleciona para o Fotógrafo Montar (`photographer_design`)**
   - Na aba **Álbum** da galeria pública, o cliente seleciona as fotos desejadas e clica em **"Enviar p/ Fotógrafo Montar"**.
   - O cliente conclui o pedido / pagamento.
   - O fotógrafo recebe a seleção no painel da coleção e clica em **"Gerar Prova de Álbum"** para abrir o estúdio já populado com as fotos selecionadas.

2. **Opção B — Cliente Monta o Próprio Álbum e Paga (`client_designed`)**
   - O cliente seleciona as fotos e clica em **"Montar Álbum e Pagar"**.
   - O **Estúdio de Fotolivro** abre diretamente no navegador com:
     - Escolha de formato e tamanho em centímetros (`20×20`, `25×25`, `30×30`, `30×20`, `40×30`, `20×30`, `30×40`).
     - Diagramação automática com **Programação Dinâmica (DP)** sem cortar nem distorcer proporções.
     - Edição direta com o mouse (arrastar, trocar, redimensionar na alça do canto, zoom no scroll e reposicionar recorte com `Shift + arrastar`).
     - **Preview 2D** (capa frontal → lâminas abertas → contracapa) e **Preview 3D interativo** (Three.js com materiais físicos: linho, canvas, couro, veludo e fosco).
   - Ao clicar em **"Finalizar e Pagar"**, as lâminas prontas, capas, legendas, transformações e estilos ficam salvos na coleção e o cliente segue para o checkout.
   - No painel do fotógrafo aparece o aviso **"Lâminas prontas recebidas"** com o botão **"Abrir Lâminas Prontas"** e exportação imediata para gráfica (PDF com sangria + marcas de corte ou Pacote ZIP com JPGs + `especificacao-diagramacao.json`).

---

## 2. Avaliação dos Repositórios Open-Source de Referência

| Repositório | Stack | Principal Destaque | O que Aprendemos / Adaptamos no Frame+ | O que Fazemos Diferente |
| :--- | :--- | :--- | :--- | :--- |
| **`EddyXorb/fotobuch`** | Rust + Typst | Motor de **Programação Dinâmica (DP)** que diagrama lâminas sem cortar proporção original, sistema de peso e exportação 300 DPI. | Portamos a lógica de **DP de particionamento de lâminas** + árvore binária de corte proporcional (`solveOptimalCellsForPhotos`) em TypeScript puro (`photobookLayoutEngine.ts`). | Roda 100% no navegador integrado à galeria online do cliente, sem exigir instalação desktop ou compilador externo. |
| **`tillheidrich/billerbook`** | JS / Electron | Fluxo rápido com atalhos de uma tecla, drag-and-drop fluido e exportação limpa para gráfica. | Atalhos de teclado instantâneos: `F` (Inteira/Preencher), `R` (Layout), `S` (Peso ★), `G` (Guias/Sangria), `Delete` (Remover), `Ctrl+Z` / `Ctrl+Shift+Z`. | Integrado ao CRM, pagamento PIX/cartão e entrega de lâminas prontas entre cliente e fotógrafo. |
| **`vincedarley/cewe-layout`** | Python | Uso de **estrelas / pesos de importância** para dar áreas maiores às fotos principais. | Sistema de peso clicável **1★ Normal / 2★ Destaque / 3★ Hero** no dock inferior e em cada foto (`albumPhotoWeights`), priorizando páginas solo/maiores no DP. | Combina os pesos com previews 2D/3D em tempo real e gerador de capas editoriais. |
| **`pinpox/fotobuch`** | JS + Typst WASM | Compilação 100% client-side no browser sem backend pesado. | Renderização e exportação integral no navegador via **Canvas 2D + jsPDF + JSZip**, sem custo de servidor. | Pipeline unificado onde Editor HTML, Preview 2D, Visualizador 3D Three.js, PDF e ZIP compartilham exatamente as mesmas coordenadas normalizadas (`LayoutCell`). |
| **`imgly/starterkit-photobook-editor-react-web`** | React + TS | Smart auto-fill (menor corte), troca visual de layouts e validação de **sangria / baixa resolução (DPI)**. | Seletor visual de miniaturas no inspetor lateral, função **"Encaixar menor corte"** (`smartMatchPhotosToCells`), e validador completo de **Preflight** (`runAlbumPreflight`: DPI, corte excessivo e dobra central). | **Zero dependência de SDK comercial/licença paga (CE.SDK)** — 100% código próprio React/TypeScript/Three.js. |
| **`ThanasisTzimourtas/Photobook`** | React + TS | Múltiplos layouts, fundos customizáveis, legendas por página e PDF. | Inspetor de **Texto/Legenda por página** (título, subtítulo/data, posição topo/base, alinhamento, serifada/moderna, tamanho) e estilos de fundo/borda sincronizados com 2D/3D/PDF. | Além de layouts estáticos, oferece otimização DP com dimensões naturais reais das fotos. |
| **`kenvinlu/canva-editor`** | React + TS + Vite | Manipulação direta em canvas (seleção, redimensionamento, camadas e undo/redo). | Seleção de slot com **alça de canto para diminuir/aumentar o tamanho com o mouse** (`frameScale` 45%–100%, estilo ViaColor), scroll para zoom (`1.0×`–`2.6×`), `Shift + arrastar` para pan e histórico undo/redo completo. | Focado especificamente na ergonomia de fotolivro com vinco central, sangria e fechamento gráfico, sem a complexidade excessiva de um editor genérico. |

### Inspirações de Fluxo (ViaColor & GoImagem)
- **Redimensionamento com o mouse** diretamente na foto selecionada (alça inferior direita ajusta `frameScale` suavemente preservando a proporção interna).
- **Estilos de design com 1 clique** (`Minimalista`, `Fine Art Editorial`, `Galeria Sem Margem`, `Revista Clássica`, `Noir Cinema`).
- **Dual Preview 2D e 3D**: alternância imediata no topo entre **Editor**, **2D** (flat-lay com capa, lâminas e contracapa) e **3D** (livro físico em WebGL com dobra real e troca de materiais).

> **Nota sobre as capturas de tela mencionadas na conversa anterior**: os arquivos de imagem anexados no chat antigo não foram transferidos para esta nova sessão (apenas os nomes dos arquivos). A interface foi refinada mantendo integralmente a estética escura e dourada/terracota do estúdio Frame+ já existente. Se desejar ajustar algum detalhe visual pontual de alguma tela específica da ViaColor ou GoImagem, basta anexar o print aqui.

---

## 3. Arquitetura de Arquivos (`src/components/photobook/`)

| Arquivo | Responsabilidade |
| :--- | :--- |
| `photobookTypes.ts` | Tipos compartilhados (`LayoutCell`, `PhotoWeight`, `PhotobookSlotTransform`, `PhotobookPageCaption`, `PhotobookPreflightIssue`, `PhotobookAppearance`, `PhotobookCoverConfig`), dimensões em cm e presets de layout (1 a 9+ fotos). |
| `photobookLayoutEngine.ts` | Motor algorítmico: **Programação Dinâmica** (`buildDpSmartSpreads`), árvore binária proporcional (`solveOptimalCellsForPhotos`), auto-fill de menor corte (`smartMatchPhotosToCells`), estimativa real de **DPI**, cálculo de fator de corte, estilos de design e **Preflight** (`runAlbumPreflight`). |
| `photobookCanvasRenderer.ts` | Renderizador Canvas unificado para Capa (frente, lombada, contracapa), página individual e lâmina aberta — suporta `customCells`, `frameScale`, `zoom`, `focusX/focusY`, `rotation`, legendas, numeração de página, sangria e marcas de corte. |
| `Photobook2DPreview.tsx` | Visualizador **Preview 2D** (capa → lâminas → contracapa) com navegação por teclado e transição direta para Preview 3D ou aprovação final. |
| `Photobook3DViewer.tsx` | Visualizador **Preview 3D** em Three.js com iluminação de estúdio, virada de página curva, materiais PBR (linho, canvas, couro, veludo, fosco) e texturas sincronizadas com o editor. |
| `PhotobookCoverGenerator.tsx` | Gerador de capas editoriais (9 estilos, monograma, lombada, contracapa, paleta de cores e hot stamping/foil). |
| `PhotobookStudio.tsx` | Interface principal do estúdio: etapas (Formato → Estilo/Templates → Editor), inspetor lateral recolhível (`Layout`, `Estilo`, `Texto`, `Qualid.`), manipulação direta com o mouse, dock inferior com pesos ★ e exportação PDF/ZIP. |

---

## 4. Como Funciona a Persistência na Coleção

Todos os dados do álbum são persistidos diretamente no objeto da coleção via `onUpdateCollection`:

- `albumFormat` (`'square' | 'landscape' | 'portrait'`) e `albumSize` (ex: `'30x30'`)
- `albumPagesObj`: array de páginas (`{ images: string[] }[]`), sempre em número par (cada par = 1 lâmina)
- `albumPageLayouts`: índice de template preset por página
- `albumCustomCells`: coordenadas normalizadas (`0..1`) geradas pelo motor DP por página
- `albumPanoSpreads`: índices das lâminas configuradas como panorâmicas contínuas
- `albumSlotTransforms`: mapa `"pageIndex:imgIndex"` → `{ fit, frameScale, zoom, focusX, focusY, rotation }`
- `albumPhotoWeights`: mapa `url` → `1 | 2 | 3` (Normal / Destaque / Hero)
- `albumCaptions`: legendas e subtítulos por página
- `albumAppearance`: fundo, borda, espaçamento, estilo escolhido, exibição de numeração e sangria (`bleedMm`)
- `albumCoverConfig`: estilo, fotos, textos, material e cores da capa
- `albumOrderMode`: `'photographer_design' | 'client_designed'`
- `albumSettings`: nome, endereço, tamanho, status e modo do pedido

---

## 5. Atalhos de Teclado no Editor

| Atalho | Ação |
| :--- | :--- |
| `←` / `→` | Lâmina anterior / próxima |
| `Ctrl/Cmd + Z` | Desfazer |
| `Ctrl/Cmd + Shift + Z` | Refazer |
| `F` | Alternar foto selecionada entre **Inteira** (sem corte) e **Preencher** |
| `R` | Trocar layout da página selecionada |
| `S` | Alternar peso da foto selecionada (`1★` → `2★` → `3★`) |
| `G` | Mostrar / ocultar margem de segurança e alertas |
| `Delete` / `Backspace` | Remover foto selecionada da página |
| `Shift + Arrastar` | Reposicionar o enquadramento interno da foto selecionada |
| `Scroll` (com foto selecionada) | Zoom interno suave (`1.0×`–`2.6×`) |
| Arrastar canto azul | Diminuir / aumentar o tamanho da foto dentro do slot |
| `Esc` | Desselecionar slot / fechar menu |

---

## 6. Exportação para Gráfica e Diagramação

O menu **Exportar** no topo do estúdio oferece 3 formatos compilados 100% no navegador:

1. **PDF Gráfica (Alta + Sangria)**: gera capa + todas as lâminas abertas com margem de sangria (`bleedMm`, padrão `3 mm`) e marcas de corte nos quatro cantos.
2. **PDF Rápido (Visualização)**: arquivo leve para envio e aprovação rápida pelo WhatsApp ou e-mail.
3. **Pacote ZIP Lâminas + JSON**: gera `00-capa-frontal.jpg`, `lamina-01.jpg`, `lamina-02.jpg`... em alta qualidade JPEG + `especificacao-diagramacao.json` com todos os metadados, pesos, legendas e coordenadas caso o fotógrafo deseje finalizar em software externo (SmartAlbums, InDesign, Fundy).

### Recomendações de Preflight
- **Verde / Sem alertas**: ≥ 220 DPI na dimensão física de impressão.
- **Amarelo (Aviso)**: entre 150 e 219 DPI, corte acima de 41% ou borda muito próxima ao vinco central.
- **Vermelho (Erro)**: abaixo de 150 DPI ou corte extremo (> 55%). Use o botão **"Otimizar DP"** ou a tecla `F` (**Inteira**) para corrigir imediatamente.
