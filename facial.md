# Arquitetura de Reconhecimento Facial — Frame+ Gallery

Este documento descreve toda a arquitetura, algoritmos, fluxos de dados, contratos de API e componentes de interface do sistema de **Seleção e Busca por Reconhecimento Facial** integrado às galerias do Frame+.

---

## 1. Referências Arquiteturais Estudadas

A inteligência implementada sintetiza os melhores padrões dos cinco repositórios de referência estudados:

| Repositório | Padrão Arquitetural Incorporado no Frame+ |
| :--- | :--- |
| **SmartGallery** (`sayan365/smartgallery`) | Fluxo de galeria fotográfica com filtro por rostos detectados, busca por selfie/upload de foto e exibição de avatares circulares clicáveis diretamente na navegação da galeria. |
| **Facet** (`ncoevoet/facet`) | Recorte inteligente de miniaturas faciais (*smart face cropping* com margem proporcional de ~38% ao redor da caixa delimitadora para incluir cabelo/queixo), seleção da melhor foto representativa por qualidade/nitidez/tamanho e indexação incremental. |
| **PhotoPrism** (`photoprism/photoprism`) | Pipeline em 2 estágios: (1) Detecção + Alinhamento por Landmarks + Embedding normalizado + filtro rigoroso de tamanho mínimo e confiança para descartar rostos borrados/distantes; (2) Clusterização baseada em densidade (**DBSCAN**) com centróides para associação de novos rostos e suporte a mesclagem/ocultação manual de clusters. |
| **LibrePhotos** (`LibrePhotos/librephotos`) | Embeddings faciais de 128 dimensões (família ResNet-34), agrupamento com refinamento de centróide/grafo e cálculo de **co-ocorrência entre pessoas** (quem aparece com mais frequência junto nas mesmas fotos). |
| **Immich** (`immich-app/immich`) | Arquitetura de referência para galerias modernas: vetores L2-normalizados, clusterização DBSCAN com parâmetros calibrados (`maxDistance` / `minScore`), busca instantânea por centróide mais próximo (*nearest centroid matching*), sugestões dinâmicas de pessoas que aparecem juntas (*"Sugeridos para você"*) e filtragem multi-pessoa com interseção exata (AND) e união (OR). |

---

## 2. Visão Geral do Pipeline (End-to-End)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ FASE A — INDEXAÇÃO (Navegador do Fotógrafo • GPU/WebGL • 0% CPU na VPS)      │
└──────────────────────────────────────────────────────────────────────────────┘
  1. Carregamento sob demanda (lazy import) do @vladmandic/face-api (ESM/TF.js)
  2. Download dos pesos pré-treinados servidos em /api/face-models/* (cache 1 ano):
       • ssd_mobilenetv1_model       (Detecção de rostos em grupos/casamentos)
       • face_landmark_68_tiny_model (Alinhamento geométrico de 68 pontos)
       • face_recognition_model      (Extração de vetor ResNet-34 de 128-d)
  3. Carregamento CORS-safe das fotos via /api/thumb-small?w=960 (R2 / Drive / URL)
  4. Para cada foto (excluindo vídeos):
       • Detecção de faces com minConfidence >= 0.50
       • Filtro de qualidade (PhotoPrism/Immich): descarta rostos < 28px ou < 1.8% da foto
       • Extração de embedding 128-d + normalização L2
       • Cálculo de score de qualidade para avatar (confiança × área × centralidade frontal)
       • Recorte de avatar WebP 128×128 (com margem inteligente de 38% estilo Facet)
  5. Clusterização (Hybrid DBSCAN + Centroid Merge):
       • Distância Euclidiana sobre embeddings L2-normalizados (equivalente a distância cosseno)
       • eps = 0.50 (limiar calibrado para ResNet-34 128-d: evita falsos positivos e une ângulos)
       • Refinamento de centróide + segunda passada de mesclagem entre centróides (<= 0.48)
       • Ordenação por número de fotos (noivos/protagonistas sempre primeiro!)
  6. Matriz de Co-ocorrência:
       • Calcula para cada cluster quais outros clusters aparecem juntos nas mesmas fotos
  7. Persistência compacta via POST /api/collections/:id/face-index
       • Salvo em data/face_indices.json + replicação automática no Cloudflare R2

┌──────────────────────────────────────────────────────────────────────────────┐
│ FASE B — BUSCA NA GALERIA DO CLIENTE (Instantânea • Zero Reprocessamento)    │
└──────────────────────────────────────────────────────────────────────────────┘
  1. Cliente abre a galeria -> GET /api/collections/:id/face-index carrega o índice leve
  2. Barra "Buscar na galeria" exibe os 3 rostos mais frequentes sobrepostos
  3. Drawer lateral ("Buscar"):
       • Grade 4 colunas com botão de Câmera/Selfie + todos os rostos visíveis
       • Seleção de 1, 2, 3 ou mais rostos
       • Bloco dinâmico "Sugeridos para você" baseado na matriz de co-ocorrência
       • Busca por Selfie: cliente envia foto ou tira foto na câmera -> extrai embedding 128-d
         no próprio navegador (< 0.5s) -> compara distância Euclidiana contra os centróides
         salvos -> seleciona automaticamente a pessoa encontrada!
  4. Tela de Resultados da Busca:
       • Modo padrão (2+ rostos): "Todas juntas" (AND — fotos que contêm TODAS as pessoas
         selecionadas, inclusive fotos em grupo com mais pessoas além delas)
       • Modo alternativo (1 clique): "Qualquer uma" (OR — fotos que contêm pelo menos uma)
       • Chips escuros removíveis com foto do rosto + "×", busca por nome/palavra-chave,
         contador de fotos encontradas e botão "Selecionar todas".
```

---

## 3. Detalhes Matemáticos e Algorítmicos

### 3.1. Normalização L2 e Métrica de Distância
Cada embedding facial extraído pela rede ResNet-34 é um vetor $\mathbf{v} \in \mathbb{R}^{128}$. Aplicamos normalização L2:

$$\hat{\mathbf{v}} = \frac{\mathbf{v}}{\|\mathbf{v}\|_2}$$

Para dois vetores normalizados $\hat{\mathbf{a}}$ e $\hat{\mathbf{b}}$, a distância Euclidiana satisfaz:

$$d(\hat{\mathbf{a}}, \hat{\mathbf{b}}) = \sqrt{\sum_{i=1}^{128} (\hat{a}_i - \hat{b}_i)^2} = \sqrt{2(1 - \cos\theta)}$$

**Limiares calibrados para ResNet-34 (`face_recognition_model`):**
- **Mesmo indivíduo (alta confiança / cluster core):** $d \le 0.48$ ($\cos\theta \ge 0.885$)
- **Vizinhança DBSCAN (`eps`):** $d \le 0.50$ ($\cos\theta \ge 0.875$)
- **Busca por Selfie (tolerância para iluminação/ângulo diferente):** $d \le 0.54$ ($\cos\theta \ge 0.854$), retornando o melhor match (ou top matches muito próximos)

### 3.2. Filtro de Qualidade e Seleção do Avatar Representativo
Inspirado em **PhotoPrism** e **Facet**, nem toda detecção serve como avatar de capa do cluster. Calculamos um `avatarScore` para cada face detectada:

$$\text{avatarScore} = \text{confidence}^{2} \times \min\left(1.0, \frac{\text{boxArea}}{\text{targetArea}}\right) \times \text{aspectBonus} \times \text{frontalityBonus}$$

- `frontalityBonus`: usa os 68 landmarks faciais (simetria horizontal entre olho esquerdo, ponta do nariz e olho direito) para priorizar rostos frontais bem enquadrados sobre perfis extremos.
- **Smart Crop**: expande a caixa delimitadora em `+38%` nas laterais/topo e `+28%` na base (deslocando ligeiramente para cima para enquadrar testa/cabelo e queixo dentro do círculo `rounded-full`).

### 3.3. Clusterização Híbrida (DBSCAN + Centroid Merge)
1. **DBSCAN (`eps = 0.50`, `minPts = 2`):**
   - Agrupa faces densamente conectadas pertencentes à mesma pessoa ao longo de todo o evento.
   - Evita o efeito "bola de neve" (*chaining*) validando que cada novo membro adicionado também esteja dentro de `maxCentroidDistance = 0.54` do centróide atual do cluster.
2. **Associação de Faces Isoladas (Singletons):**
   - Faces que não atingiram `minPts = 2` passam por uma verificação contra os centróides dos clusters já formados ($d \le 0.51$).
   - Se ainda assim forem únicas e tiverem alta confiança ($\ge 0.72$) e bom tamanho ($\ge 46\text{px}$), formam clusters individuais (útil para convidados fotografados apenas uma vez, ordenados ao final da lista).
3. **Passada de Consolidação de Centróides:**
   - Recalcula o centróide L2-normalizado de cada cluster e funde quaisquer dois clusters cujos centróides estejam a $d \le 0.46$.
4. **Indexação Incremental:**
   - Quando novas fotos são adicionadas à galeria, fotos já indexadas (identificadas pela chave normalizada da URL) são reaproveitadas instantaneamente; novas faces são associadas aos clusters existentes via centróide ($d \le 0.50$) preservando nomes, mesclagens e ocultações feitas manualmente pelo fotógrafo!

### 3.4. Filtragem Multi-Pessoa (AND / OR) e Sugestões de Co-ocorrência
Dado o conjunto de clusters selecionados $S = \{c_1, c_2, \dots, c_k\}$ e os rostos de cada foto $F(p)$:
- **Modo `all` (Todas juntas — padrão quando $|S| \ge 2$):**
  $$\text{match}(p) \iff \forall c \in S,\; c \in F(p)$$
  *Exemplo:* ao selecionar Noiva + Noivo, retorna todas as fotos onde **ambos** aparecem (seja só os dois ou eles com padrinhos/convidados). Ao selecionar 3 ou 4 madrinhas, retorna fotos onde todas aquelas 3 ou 4 aparecem juntas.
- **Modo `any` (Qualquer uma delas):**
  $$\text{match}(p) \iff \exists c \in S,\; c \in F(p)$$
- **Sugeridos para você (`getSuggestedClusters`):**
  - Quando $S \neq \emptyset$, percorre todas as fotos que contêm os rostos de $S$, contabiliza a frequência de cada outro cluster $c' \notin S$ presente nessas mesmas fotos e ordena do mais frequente para o menos frequente (top 4–8 sugestões exibidas no rodapé do drawer).

---

## 4. Estrutura de Arquivos e Responsabilidades

| Arquivo | Responsabilidade |
| :--- | :--- |
| `/facial.md` | Documentação técnica completa da arquitetura, algoritmos e contratos. |
| `/src/lib/faceRecognition.ts` | Motor de IA facial no cliente: lazy loader do `@vladmandic/face-api`, detecção SSD MobileNet v1, landmarks 68-pt, embeddings 128-d, smart crop WebP, clusterização DBSCAN + Centroid Merge, indexação incremental, matching por selfie, filtragem multi-pessoa (AND/OR), co-ocorrência, mesclagem/renomeação de clusters. |
| `/src/components/GalleryFaceSearch.tsx` | Componentes de UI da galeria pública (inspirados nas referências visuais): `GalleryFaceSearchBar` (barra com 3 avatares sobrepostos), `GalleryFaceSearchDrawer` (drawer lateral com busca, câmera/selfie, grade 4 colunas, *"Sugeridos para você"*, botão `Buscar (N)`), `GalleryFaceResultsHeader` (cabeçalho `< Resultados da busca`, `Editar`, chips removíveis com `×`, alternador `Todas juntas / Qualquer uma`, `Selecionar todas`) e `SelfieSearchModal` (upload ou câmera ao vivo). |
| `/src/components/FaceIndexManagerPanel.tsx` | Painel administrativo do fotógrafo dentro do editor da coleção (aba **Rostos IA**): botão de indexar/atualizar rostos com barra de progresso em tempo real, ativar/desativar busca facial na galeria pública, renomear pessoas, mesclar clusters duplicados, ocultar/reexibir rostos e limpar índice. |
| `/server.ts` | Rotas de backend: `/api/face-models/*` (serve pesos do `node_modules/@vladmandic/face-api/model` com cache imutável), `/api/thumb-small` (proxy CORS-safe até `1024px` para leitura segura pelo canvas/TF.js) e CRUD de índices faciais (`/api/collections/:id/face-index`, persistido em `data/face_indices.json` + sincronização R2). |
| `/src/App.tsx` | Integração da barra/drawer/resultados de busca facial na visualização pública da galeria (`PublicGallery`) e da aba **Rostos IA** no editor da coleção. |

---

## 5. Modelo de Dados (`GalleryFaceIndex`)

```ts
export interface FaceCluster {
  id: string;                 // Ex: "person_1", "person_2"
  name?: string;              // Nome opcional dado pelo fotógrafo (ex: "Laura")
  avatarDataUrl: string;      // Miniatura WebP 128x128 (4–7 KB) em base64
  centroid: number[];         // Vetor L2-normalizado de 128 floats (arredondado p/ 4 casas)
  photoCount: number;         // Quantidade de fotos distintas em que aparece
  sampleScore: number;        // Qualidade do avatar escolhido
  hidden?: boolean;           // Se true, oculto para o cliente na galeria pública
}

export interface PhotoFaceRecord {
  photoKey: string;           // Chave normalizada da URL da foto
  clusterIds: string[];       // IDs únicos dos clusters presentes na foto
  faceCount: number;          // Total de faces detectadas nessa foto
  scannedAt: string;          // Timestamp ISO da indexação
}

export interface GalleryFaceIndex {
  version: number;            // Versão do schema (atual: 1)
  collectionId: string;
  enabled: boolean;           // Controla exibição da busca facial na galeria pública
  updatedAt: string;
  scannedPhotoCount: number;
  totalFaceCount: number;
  clusters: FaceCluster[];
  photos: Record<string, PhotoFaceRecord>;
}
```

---

## 6. Rotas de API no Backend (`server.ts`)

1. **`GET /api/face-models/:file`**
   - Serve diretamente os manifests `.json` e pesos `.bin` de `node_modules/@vladmandic/face-api/model`.
   - `Cache-Control: public, max-age=31536000, immutable` — evita re-download e elimina dependência obrigatória de CDN externo.
2. **`GET /api/thumb-small?url=...&w=960`**
   - Proxy seguro same-origin (R2 direto, Google Drive thumbnail, uploads locais e HTTPS externo com proteção SSRF) para carregar imagens sem bloqueio de CORS no `<canvas>` durante a indexação.
3. **`GET /api/collections/:id/face-index`**
   - Retorna o `GalleryFaceIndex` da coleção (público para visualização/filtragem; quando solicitado sem credenciais de dono, omite clusters marcados como `hidden: true` caso desejado ou filtra no cliente).
4. **`POST /api/collections/:id/face-index`**
   - Salva ou atualiza o índice facial completo da coleção (clusters, nomes, mesclagens, ocultações e mapa de fotos) com escrita atômica em `data/face_indices.json` e sincronização automática com o Cloudflare R2 (`scheduleR2DbSync('face_indices', ...)`).
5. **`DELETE /api/collections/:id/face-index`**
   - Remove o índice facial de uma coleção (também acionado automaticamente quando a coleção é excluída).

---

## 7. Desempenho, Privacidade e Compatibilidade Docker/VPS

- **Zero sobrecarga na VPS (Alpine Docker):** Toda a inferência neural (SSD MobileNet v1 + Landmarks 68-pt + ResNet-34 128-d) roda no navegador do usuário via WebGL/CPU (`@vladmandic/face-api` em JavaScript puro, sem binários nativos C++ que quebram `node:22-alpine`).
- **Bundle inicial leve:** `@vladmandic/face-api` é importado dinamicamente (`import('@vladmandic/face-api')`) apenas quando o fotógrafo inicia a indexação ou quando o cliente usa a busca por selfie.
- **Privacidade na busca por Selfie:** A selfie tirada ou enviada pelo visitante para se encontrar na galeria **nunca é enviada ao servidor** — o embedding 128-d é extraído localmente no navegador do visitante e descartado imediatamente após a comparação matemática com os centróides.
