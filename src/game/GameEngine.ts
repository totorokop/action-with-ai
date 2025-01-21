import {
  Point,
  Obstacle,
  KeyState,
  GameState,
  GameConfig,
} from "../types/game";

/**
 * ゲームエンジンクラス
 *
 * ゲームの状態管理とロジックを担当する。UIレンダリングから独立した
 * ヘッドレスな実装により、テスト可能性を確保する。
 */
export class GameEngine {
  private config: GameConfig;
  private state: GameState;

  constructor(config: GameConfig) {
    this.config = config;
    this.state = {
      playerPos: { x: config.width / 2, y: config.height / 2 },
      direction: 0,
      keys: {
        ArrowUp: false,
        ArrowDown: false,
        ArrowLeft: false,
        ArrowRight: false,
        w: false,
        s: false,
        d: false,
        a: false,
        ",": false,
        o: false,
        e: false,
      },
      mousePos: { x: config.width / 2, y: config.height / 2 },
    };
  }

  /**
   * キー入力状態を更新する
   */
  setKeyState(key: keyof KeyState, isPressed: boolean): void {
    this.state.keys[key] = isPressed;
  }

  /**
   * マウス座標を更新する
   */
  setMousePosition(pos: Point): void {
    this.state.mousePos = { ...pos };
  }

  /**
   * プレイヤーの位置を直接設定する（テスト用）
   */
  setPlayerPosition(pos: Point): void {
    this.state.playerPos = { ...pos };
  }

  /**
   * 衝突判定を行う
   */
  private checkCollision(newPos: Point): boolean {
    const { playerSize } = this.config;

    // 画面端との衝突判定
    if (
      newPos.x < playerSize ||
      newPos.x > this.config.width - playerSize ||
      newPos.y < playerSize ||
      newPos.y > this.config.height - playerSize
    ) {
      return true;
    }

    // 障害物との衝突判定
    return this.config.obstacles.some((obs) => {
      const leftCollision = newPos.x + playerSize > obs.x;
      const rightCollision = newPos.x - playerSize < obs.x + obs.width;
      const topCollision = newPos.y + playerSize > obs.y;
      const bottomCollision = newPos.y - playerSize < obs.y + obs.height;

      return leftCollision && rightCollision && topCollision && bottomCollision;
    });
  }

  /**
   * プレイヤーからマウスへの角度を計算する
   */
  private calculateDirection(): number {
    const { playerPos, mousePos } = this.state;
    const dx = mousePos.x - playerPos.x;
    const dy = mousePos.y - playerPos.y;

    // マウス位置とプレイヤー位置が同じ場合は現在の向きを維持
    if (dx === 0 && dy === 0) return this.state.direction;

    // arctanを使用して角度を計算し、度数法に変換
    let angle = Math.atan2(dy, dx) * (180 / Math.PI);

    return angle;
  }

  /**
   * 移動量を計算する
   */
  private calculateMovement(): { dx: number; dy: number } {
    const { moveSpeed } = this.config;
    const { keys } = this.state;

    let dx = 0;
    let dy = 0;

    // 矢印キー
    if (keys.ArrowUp) dy -= moveSpeed;
    if (keys.ArrowDown) dy += moveSpeed;
    if (keys.ArrowLeft) dx -= moveSpeed;
    if (keys.ArrowRight) dx += moveSpeed;

    // WASDキー
    if (keys.w) dy -= moveSpeed;
    if (keys.s) dy += moveSpeed;
    if (keys.a) dx -= moveSpeed;
    if (keys.d) dx += moveSpeed;

    // Dvorakキー
    if (keys[","]) dy -= moveSpeed; // w相当
    if (keys.o) dy += moveSpeed; // s相当
    if (keys.a) dx -= moveSpeed; // a相当
    if (keys.e) dx += moveSpeed; // d相当

    // 斜め移動時の速度を正規化
    if (dx !== 0 && dy !== 0) {
      const normalize = moveSpeed / Math.sqrt(2);
      dx = dx > 0 ? normalize : -normalize;
      dy = dy > 0 ? normalize : -normalize;
    }

    return { dx, dy };
  }

  /**
   * ゲームの状態を1フレーム分更新する
   */
  update(): void {
    const { playerPos } = this.state;
    const { dx, dy } = this.calculateMovement();

    // 移動先の位置を計算
    const newPos = {
      x: playerPos.x + dx,
      y: playerPos.y + dy,
    };

    // 衝突判定
    if (!this.checkCollision(newPos)) {
      this.state.playerPos = newPos;
    } else {
      // X軸とY軸の移動を個別に試行
      const xMove = { x: playerPos.x + dx, y: playerPos.y };
      const yMove = { x: playerPos.x, y: playerPos.y + dy };

      if (!this.checkCollision(xMove)) {
        this.state.playerPos.x = xMove.x;
      }
      if (!this.checkCollision(yMove)) {
        this.state.playerPos.y = yMove.y;
      }
    }

    // 常にマウスの方向を向くように更新
    this.state.direction = this.calculateDirection();
  }

  /**
   * 現在のゲーム状態を取得する
   */
  getState(): GameState {
    return { ...this.state };
  }

  /**
   * プレイヤーの三角形の頂点を計算する
   */
  getPlayerPoints(): Point[] {
    const { playerSize } = this.config;
    const { playerPos, direction } = this.state;
    const rad = (direction * Math.PI) / 180;

    const points: Point[] = [
      { x: playerSize, y: 0 }, // 先端
      { x: -playerSize, y: playerSize }, // 左下
      { x: -playerSize, y: -playerSize }, // 左上
    ];

    return points.map((p) => ({
      x: p.x * Math.cos(rad) - p.y * Math.sin(rad) + playerPos.x,
      y: p.x * Math.sin(rad) + p.y * Math.cos(rad) + playerPos.y,
    }));
  }
}
