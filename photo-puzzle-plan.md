# 写真パズルWebアプリ 実装計画書

**文書バージョン**: 1.0  
**作成日**: 2026-06-01  
**ステータス**: ドラフト  
**関連文書**: [要件定義・仕様書](photo-puzzle-spec.md)

---

## 1. 技術スタック

| レイヤー | 採用技術 | 選定理由 |
|----------|---------|----------|
| フレームワーク | React 18 + TypeScript | コンポーネント管理・型安全性 |
| 描画エンジン | HTML5 Canvas API | ジグソー形状の高速レンダリング |
| スタイリング | Tailwind CSS | 迅速なUI構築 |
| ビルドツール | Vite | 高速HMR・軽量バンドル |
| 状態管理 | React Context + useReducer | シンプル構成（外部ライブラリ不要） |
| 永続化 | localStorage | ランキングデータのローカル保存 |

---

## 2. ディレクトリ構成

```
pazul_test/
├── src/
│   ├── components/
│   │   ├── StartScreen.tsx       # スタート画面
│   │   ├── PuzzleCanvas.tsx      # メインキャンバス（描画・ドラッグ操作・スナップ判定を統合）
│   │   ├── ReferenceImage.tsx    # 元画像参照パネル
│   │   ├── HUD.tsx               # タイマー・スコア表示バー
│   │   ├── ClearModal.tsx        # クリア結果モーダル
│   │   └── RankingScreen.tsx     # ランキング画面
│   ├── hooks/
│   │   ├── useGameState.ts       # ゲーム状態管理（Context + Reducer）
│   │   └── useTimer.ts           # タイマーロジック
│   ├── lib/
│   │   ├── puzzleGenerator.ts    # ジグソーピース形状生成
│   │   ├── scoreCalculator.ts    # スコア計算
│   │   ├── imageProcessor.ts     # 画像リサイズ・クロップ
│   │   └── ranking.ts            # スコア保存・読込（localStorage）
│   ├── types/
│   │   └── puzzle.ts             # 型定義
│   ├── index.css
│   ├── App.tsx                   # ルートコンポーネント・画面遷移管理
│   └── main.tsx
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── photo-puzzle-spec.md          # 仕様書
└── photo-puzzle-plan.md          # 本計画書
```

> **設計変更メモ**
> - `GameScreen.tsx` → `App.tsx` 内のレイアウトに統合
> - `PieceTray.tsx` / `HintOverlay.tsx` → Canvas内描画に統合（`PuzzleCanvas.tsx`）
> - `useDragDrop.ts` / `snapDetector.ts` → `PuzzleCanvas.tsx` 内に統合（Canvas操作と密結合なため）
> - `useRanking.ts`（hooks）→ `lib/ranking.ts`（ユーティリティ関数として実装）

---

## 3. 型定義

### 3.1 ゲーム状態

```typescript
type Phase = 'start' | 'playing' | 'paused' | 'cleared';
type Difficulty = 'easy' | 'normal' | 'hard' | 'expert';
type EdgeShape = 'tab' | 'blank' | 'flat';

type PieceEdges = {
  top: EdgeShape;
  right: EdgeShape;
  bottom: EdgeShape;
  left: EdgeShape;
};

type PuzzlePiece = {
  id: number;
  row: number;
  col: number;
  currentX: number;
  currentY: number;
  correctX: number;
  correctY: number;
  isPlaced: boolean;
  edges: PieceEdges;
  path2D: Path2D;
};

type GameState = {
  phase: Phase;
  difficulty: Difficulty;
  pieces: PuzzlePiece[];
  elapsedSeconds: number;
  hintCount: number;
  sourceImage: HTMLImageElement | null;
};
```

### 3.2 ランキングデータ

```typescript
type RankingEntry = {
  playerName: string;
  score: number;
  clearTimeSeconds: number;
  difficulty: Difficulty;
  date: string; // ISO 8601
};

// localStorage key: "photo-puzzle-ranking"
type RankingData = {
  [key in Difficulty]: RankingEntry[]; // 難易度別トップ10
};
```

---

## 4. アルゴリズム設計

### 4.1 ジグソーピース形状生成

各ピースの各辺に対してランダムにタブ（凸）かブランク（凹）を割り当てる。  
隣接するピース同士は必ず逆の形状になるよう、行・列の走査順に確定していく。  
形状は3次ベジェ曲線で `Path2D` に描画する。

```
外周ピースの外辺 → flat（直線）
内部ピースの各辺 → tab or blank（隣接整合性あり）
突起サイズ       → ピース幅・高さの 30%
```

**生成手順:**
1. グリッドサイズ（行数 × 列数）を決定
2. 各辺の形状を 2D 配列で管理（水平辺配列・垂直辺配列）
3. 隣接ピースの辺は互いに逆形状で初期化
4. 各ピースの `Path2D` をベジェ曲線で描画・キャッシュ

### 4.2 スナップ判定ロジック

```typescript
const SNAP_THRESHOLD = pieceWidth * 0.15;

function trySnap(piece: PuzzlePiece): boolean {
  const dist = Math.hypot(
    piece.currentX - piece.correctX,
    piece.currentY - piece.correctY
  );
  if (dist < SNAP_THRESHOLD) {
    piece.currentX = piece.correctX;
    piece.currentY = piece.correctY;
    piece.isPlaced = true;
    return true;
  }
  return false;
}
```

### 4.3 クリア判定

```typescript
function isCleared(pieces: PuzzlePiece[]): boolean {
  return pieces.every(p => p.isPlaced);
}
```

### 4.4 スコア計算

```typescript
const DIFFICULTY_MULTIPLIER: Record<Difficulty, number> = {
  easy: 1.0,
  normal: 1.5,
  hard: 2.5,
  expert: 4.0,
};

function calcScore(pieceCount: number, difficulty: Difficulty, elapsedSec: number, hintCount: number): number {
  const base = pieceCount * 100;
  const diffMult = DIFFICULTY_MULTIPLIER[difficulty];
  const timeBonus = Math.max(0.5, 1.0 - elapsedSec / (pieceCount * 10));
  const hintPenalty = Math.pow(0.9, hintCount);
  return Math.floor(base * diffMult * timeBonus * hintPenalty);
}
```

---

## 5. 開発フェーズ

| フェーズ | 内容 | 優先度 | 目安工数 |
|---------|------|--------|----------|
| Phase 1 | プロジェクト初期化・写真アップロード・矩形ピースで基本動作確認 | 必須 | 1日 |
| Phase 2 | ジグソー形状生成・Canvas描画 | 必須 | 2日 |
| Phase 3 | スナップ機能・クリア判定・タイマー | 必須 | 1日 |
| Phase 4 | スコア計算・ローカルランキング | 必須 | 1日 |
| Phase 5 | ヒント機能・元画像参照パネル | 必須 | 1日 |
| Phase 6 | クリアアニメーション・UIポリッシュ | 推奨 | 1日 |
| Phase 7 | タブレット対応・キーボード操作 | 推奨 | 1日 |

---

## 6. 将来の拡張候補

| 項目 | 内容 | 優先度 |
|------|------|--------|
| ピース回転 | 90°刻りの回転を難易度オプションとして追加 | 中 |
| カスタムピース数 | スライダーで50〜300ピースを自由設定 | 低 |
| クラウドランキング | バックエンドAPI追加によるグローバルランキング | 低 |
| PWA対応 | Service Worker でオフライン化・インストール対応 | 低 |
| マルチプレイヤー | WebSocket を用いたリアルタイム協力プレイ | 低 |

---

*本計画書は実装の進捗に応じて随時更新する*
