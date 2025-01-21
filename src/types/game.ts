/**
 * 2D座標を表す型
 * - ゲーム内の位置を表現するために使用
 * - プレイヤー、敵、弾の位置などに使用
 */
export interface Point {
  x: number;
  y: number;
}

/**
 * 固定配置の障害物を表す型
 * - 色: グレー
 * - 配置パターン:
 *   - 200,200: 50x50
 *   - 500,300: 80x30
 *   - 300,400: 40x100
 * - プレイヤーと衝突判定あり
 * - 弾と衝突判定あり（弾は消滅）
 */
export interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * 敵キャラクターを表す型
 * - サイズ: 直径30px
 * - 形状: 円形
 * - 色: 青色
 * - 配置: 3体
 *   - 左上: (100, 100)
 *   - 右上: (700, 100)
 *   - 中央下: (400, 500)
 * - 弾との衝突判定あり（当たると消滅）
 * - 攻撃システム:
 *   - プレイヤーとの距離が64px以内で攻撃モード
 *   - 攻撃中は移動停止
 *   - 30フレームの攻撃時間
 */
export interface Enemy {
  x: number;
  y: number;
  size: number;
  alive: boolean;
  isAttacking: boolean;
  attackCooldown: number;
  attackFrame: number;
  attackDirection: number; // 攻撃方向（ラジアン）
  maxLife: number;
  currentLife: number;
}

/**
 * プレイヤーの弾を表す型
 * - サイズ: 8px（円形）
 * - 速度: 5px/frame
 * - 色: 赤色
 * - 衝突判定:
 *   - 障害物に当たると消滅
 *   - 敵に当たると敵を倒して消滅
 *   - 画面外に出ると消滅
 */
export interface Bullet {
  x: number;
  y: number;
  direction: number;
  speed: number;
  alive: boolean;
}

/**
 * キー入力状態を表す型
 * - 複数の移動キー設定:
 *   - 矢印キー: 上下左右
 *   - WASD: 標準QWERTY配列用
 *   - ,aoe: Dvorak配列用
 * - 複数キー同時押し対応
 * - キーリピート防止
 */
export interface KeyState {
  ArrowUp: boolean;
  ArrowDown: boolean;
  ArrowLeft: boolean;
  ArrowRight: boolean;
  w: boolean;
  s: boolean;
  d: boolean;
  a: boolean;
  ",": boolean; // Dvorak ,
  o: boolean; // Dvorak o
  e: boolean; // Dvorak e
  mouseDown: boolean; // マウスクリック状態
}

/**
 * プレイヤーの状態を表す型
 * - ライフシステム:
 *   - 最大ライフ: 30
 *   - 現在のライフ
 *   - ダメージを受けると減少
 */
export interface PlayerState {
  pos: Point;
  direction: number;
  maxLife: number;
  currentLife: number;
}

/**
 * ゲームの状態を表す型
 * - プレイヤーの位置と向き
 * - キー入力状態
 * - マウス位置
 * - 弾の配列
 * - 敵の配列
 *
 * プレイヤーの仕様:
 * - サイズ: 20px
 * - 形状: 三角形
 * - 色: 赤色
 * - 初期位置: 画面中央
 * - マウスの方向を常に向く
 * - 移動速度: 5px/frame（斜め移動時は正規化）
 */
export interface GameState {
  player: PlayerState;
  keys: KeyState;
  mousePos: Point;
  bullets: Bullet[];
  enemies: Enemy[];
}

/**
 * ゲームの設定を表す型
 * - 画面サイズ: 800x600ピクセル
 * - プレイヤーサイズ: 20px
 * - 移動速度: 5px/frame
 * - 弾の速度: 5px/frame
 * - 弾のサイズ: 8px
 * - 敵のサイズ: 30px
 * - 障害物: 固定配置の矩形群
 */
export interface GameConfig {
  width: number;
  height: number;
  playerSize: number;
  moveSpeed: number;
  bulletSpeed: number;
  bulletSize: number;
  enemySize: number;
  obstacles: Obstacle[];
}

/**
 * ゲームエンジンの公開インターフェース
 *
 * ゲームの状態管理とロジックを担当する。UIレンダリングから独立した
 * ヘッドレスな実装により、テスト可能性を確保する。
 *
 * 主な機能:
 * - プレイヤーの移動制御（WASDキー、矢印キー、Dvorak配列対応）
 * - マウスの方向を向く
 * - 弾の発射と衝突判定
 * - 敵との衝突判定
 * - 障害物との衝突判定
 * - 画面端での衝突判定
 */
export interface IGameEngine {
  /**
   * キー入力状態を更新する
   * - 複数キー同時押し対応
   * - WASDキー、矢印キー、Dvorak配列に対応
   * @param key 更新するキー
   * @param isPressed キーが押されているかどうか
   */
  setKeyState(key: keyof KeyState, isPressed: boolean): void;

  /**
   * マウス座標を更新する
   * - プレイヤーの向きの計算に使用
   * - 画面内の座標（0,0から800,600の範囲）
   * @param pos マウスの座標
   */
  setMousePosition(pos: Point): void;

  /**
   * プレイヤーの位置を直接設定する（テスト用）
   * - 画面内の座標（プレイヤーサイズを考慮）
   * - 衝突判定は行わない
   * @param pos プレイヤーの座標
   */
  setPlayerPosition(pos: Point): void;

  /**
   * 弾を発射する
   * - プレイヤーの現在位置から発射
   * - プレイヤーの向いている方向に発射
   * - 弾の仕様:
   *   - サイズ: 8px（円形）
   *   - 速度: 5px/frame
   *   - 色: 赤色
   */
  shoot(): void;

  /**
   * ゲームの状態を1フレーム分更新する
   * - プレイヤーの移動処理
   * - 衝突判定（画面端、障害物）
   * - プレイヤーの向き更新
   * - 弾の移動と衝突判定
   * - 敵の状態更新
   */
  update(): void;

  /**
   * 現在のゲーム状態を取得する
   * - 状態のディープコピーを返す
   * - UIレンダリング用
   * @returns 現在のゲーム状態のコピー
   */
  getState(): GameState;

  /**
   * プレイヤーの三角形の頂点を計算する
   * - プレイヤーの向きに応じて頂点を回転
   * - SVGでの描画用
   * @returns プレイヤーの三角形を構成する3つの頂点座標
   */
  getPlayerPoints(): Point[];
}
