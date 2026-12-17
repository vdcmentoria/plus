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

## 2. Visão Geral do Pipeline (End-to-End • v3 Alta Precisão)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ FASE A — INDEXAÇÃO (Navegador do Fotógrafo • GPU/WebGL • 0% CPU na VPS)      │
└──────────────────────────────────────────────────────────────────────────────┘
  1. Carregamento sob demanda (lazy import) do @vladmandic/face-api (ESM/TF.js)
  2. Download dos pesos pré-treinados servidos em /api/face-models/* (cache 1 ano):
       • ssd_mobilenetv1_model       (Detecção principal de alta precisão)
       • face_landmark_68_model      (Alinhamento geométrico + validação de 68 pontos)
       • face_recognition_model      (Extração de vetor dlib ResNet-34 de 128-d)
  3. Carregamento CORS-safe das fotos via /api/thumb-small?w=1280 (R2 / Drive / URL)
  4. Detecção de Alta Precisão + Validação Geométrica (Zero Falsos Positivos):
       • Passada 1: SSD MobileNetV1 no quadro inteiro (minConfidence >= 0.52, rosto >= 30px)
       • Passada 2 (Zoom Tiling 2×): 5 recortes sobrepostos em planos abertos com
         confiança rigorosa (minConfidence >= 0.58, margem interna >= 8px)
       • TinyFaceDetector foi removido do indexador para eliminar falsos positivos em
         folhagens, animais, sombras e tecidos de roupas
       • Validador Geométrico de 68 Pontos: exige proporção facial válida (0.52–1.50),
         distância interocular real, ordem vertical olhos → nariz → boca e inclinação <= 48°
       • Non-Maximum Suppression (IoU NMS >= 0.34 + distância entre centros)
       • Extração de embedding 128-d calibrado (sem distorção de escala L2)
       • Recorte individual justo WebP 144×144 priorizando rostos frontais e nítidos
  5. Clusterização de Alta Precisão (Complete/Average-Linkage + Anchor Centroids):
       • Regra de Ouro (Hard Cannot-Link / Exclusão Mútua na Mesma Foto):
         dois rostos detectados na MESMA foto NUNCA podem entrar no mesmo cluster nem
         ter seus clusters fundidos.
       • Centróide Somente de Âncoras (Anchor-Only Centroid): apenas rostos frontais e
         nítidos (conf >= 0.62, tamanho >= 36px, frontalidade >= 0.62) atualizam o
         centróide — impedindo que perfis borrados puxem o centróide para o "rosto médio".
       • Verificação Complete-Linkage + Average-Linkage: um rosto só entra em uma pessoa
         se sua distância ao centróide for <= 0.40, a média contra as âncoras for <= 0.42
         e o percentil 90% contra as âncoras for <= 0.46 (teto absoluto <= 0.50).
         Isso elimina matematicamente o efeito dominó (chaining) do DBSCAN clássico!
       • Purificação Pós-Cluster (Outlier Pass): remove membros periféricos (> 0.44 do
         centróide final) e descarta detecções borradas/pequenas como ruído.
       • Inspeção manual no painel Rostos IA: fotógrafo pode abrir as fotos de qualquer
         pessoa e remover qualquer correspondência incorreta com 1 clique.
  6. Matriz de Co-ocorrência + Persistência compacta via POST /api/collections/:id/face-index
       • Índice v3 (`version: 3`) salvo em data/face_indices.json + replicação R2

┌──────────────────────────────────────────────────────────────────────────────┐
│ FASE B — BUSCA NA GALERIA DO CLIENTE (Instantânea • Zero Reprocessamento)    │
└──────────────────────────────────────────────────────────────────────────────┘
  1. Cliente abre a galeria -> GET /api/collections/:id/face-index carrega o índice leve
  2. Barra "Buscar na galeria" exibe os 3 rostos mais frequentes sobrepostos
  3. Drawer lateral ("Buscar"):
       • Grade 4 colunas com botão de Câmera/Selfie + todos os rostos individuais visíveis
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

## 3. Detalhes Matemáticos e Algorítmicos (v3)

### 3.1. Espaço Métrico Nativo dlib ResNet-34 (Sem Distorção L2)
Cada embedding facial extraído pela rede `face_recognition_model` (dlib ResNet-34) é um vetor $\mathbf{v} \in \mathbb{R}^{128}$ treinado diretamente com *metric loss* Euclidiana:

$$d(\mathbf{a}, \mathbf{b}) = \sqrt{\sum_{i=1}^{128} (a_i - b_i)^2}$$

> **Por que NÃO dividir por $\|\mathbf{v}\|_2$:** os vetores nativos do `faceRecognitionNet` possuem norma calibrada pelo treino métrico. Forçar normalização L2 encolhe artificialmente a distância entre pessoas diferentes, causando fusões indevidas.

**Limiares rigorosos v3 calibrados para ResNet-34 (`@vladmandic/face-api`):**
- **Par mútuo principal (`CORE_PAIR_DIST`):** $d \le 0.40$ ($d \le 0.36$ se perfil/inclinado)
- **Distância ao Centróide de Âncoras (`MAX_CENTROID_JOIN_DIST`):** $d \le 0.40$
- **Average-Linkage contra âncoras do cluster (`MAX_AVG_LINK_DIST`):** $\bar{d} \le 0.42$
- **Complete-Linkage P90 / Teto absoluto:** $d_{90\%} \le 0.46$ e $\max d \le 0.50$
- **Consolidação entre clusters (sem fotos em comum):** centróide $\le 0.37$, média cruzada $\le 0.41$, máx. cruzado $\le 0.47$
- **Purificação final de outliers (`OUTLIER_PURIFY_DIST`):** $d \le 0.44$
- **Busca por Selfie:** $d \le 0.50$

### 3.2. Detecção de Alta Precisão e Validação Geométrica de 68 Pontos
Inspirado no **PhotoPrism**, **Immich** e **Facet**:
1. **Resolução de varredura `w=1280`** via `/api/thumb-small`.
2. **Apenas SSD MobileNetV1** (`minConfidence >= 0.52` no quadro inteiro e `>= 0.58` nos 5 tiles em zoom ~1.8×), eliminando falsos positivos típicos do `TinyFaceDetector`.
3. **Tamanho mínimo real (`>= 30px`):** abaixo desse tamanho, o ResNet-34 perde traços discriminativos e gera vetores genéricos que causam falsos positivos.
4. **Validador Geométrico de 68 Pontos:** valida proporção da caixa, separação entre olhos, ordem vertical (olhos → nariz → boca), inclinação máxima e assimetria de perfil (`yawRatio`).

### 3.3. Clusterização Restrita (Complete/Average-Linkage + Anchor-Only Centroids)
1. **Eliminação do Efeito Dominó (*Chaining*) e do Centróide "Buraco Negro":**
   - No DBSCAN tradicional, um perfil ambíguo pode conectar duas pessoas distintas (`A ↔ perfil ↔ B`) e puxar o centróide para o "rosto médio", absorvendo dezenas de fotos erradas.
   - Na **v3**, cada candidato é testado contra **todas as âncoras reais** do cluster (Average-Linkage $\le 0.42$ e Complete-Linkage P90 $\le 0.46$), e o centróide só é calculado a partir de âncoras frontais nítidas.
2. **Hard Cannot-Link + Purificação Pós-Cluster:**
   - Duas faces da mesma foto nunca se juntam; ao final, qualquer face periférica com distância $> 0.44$ do centróide final é removida automaticamente.
3. **Upgrade Automático (`version: 3`):**
   - Galerias indexadas em `v1`/`v2` exibem aviso de atualização no painel **Rostos IA** e disparam reindexação limpa ao atualizar.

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
