import {
  Point,
  KeyState,
  GameState,
  GameConfig,
  IGameEngine,
} from "../types/game";
import { createInitialState, updateGameState } from "./core/state";
import { createBullet } from "./core/combat";
import { calculatePlayerPoints } from "./core/movement";

/**
 * ゲームエンジンクラス
 * - 純粋関数を組み合わせてゲームの状態を管理
 * - UIレンダリングから独立したヘッドレスな実装
 */
export class GameEngine implements IGameEngine {
  private config: GameConfig;
  private state: GameState;
  private shootCounter: number = 0;

  constructor(config: GameConfig) {
    this.config = config;
    this.state = createInitialState(this.config);
  }

  setKeyState(key: keyof KeyState, isPressed: boolean): void {
    this.state = {
      ...this.state,
      keys: {
        ...this.state.keys,
        [key]: isPressed,
      },
    };
  }

  setMousePosition(pos: Point): void {
    this.state = {
      ...this.state,
      mousePos: { ...pos },
    };
  }

  setPlayerPosition(pos: Point): void {
    this.state = {
      ...this.state,
      player: {
        ...this.state.player,
        pos: { ...pos },
      },
    };
  }

  shoot(): void {
    const bullet = createBullet(
      this.state.player.pos,
      this.state.player.direction,
      this.config.bulletSpeed
    );

    this.state = {
      ...this.state,
      bullets: [...this.state.bullets, bullet],
    };
  }

  update(): void {
    // 射撃の更新
    if (this.state.keys.mouseDown) {
      this.shootCounter++;
      if (this.shootCounter >= 24) {
        this.shoot();
        this.shootCounter = 0;
      }
    } else {
      this.shootCounter = 0;
    }

    // ゲーム状態の更新
    this.state = updateGameState(this.state, this.config);
  }

  getState(): GameState {
    return { ...this.state };
  }

  getPlayerPoints(): Point[] {
    return calculatePlayerPoints(
      this.state.player.pos,
      this.state.player.direction,
      this.config.playerSize
    );
  }

  // テスト用：敵の位置を直接設定
  setEnemyPosition(index: number, pos: Point): void {
    if (index >= 0 && index < this.state.enemies.length) {
      const enemy = this.state.enemies[index];
      this.state.enemies[index] = {
        x: pos.x,
        y: pos.y,
        size: this.config.enemySize,
        alive: true,
        isAttacking: false,
        attackCooldown: 0,
        attackFrame: 0,
        attackDirection: 0,
        maxLife: 3,
        currentLife: 3,
      };
    }
  }
}

// InSource Testing
if (import.meta.vitest) {
  const { describe, it, expect } = import.meta.vitest;

  const defaultConfig: GameConfig = {
    width: 800,
    height: 600,
    playerSize: 20,
    moveSpeed: 5,
    bulletSpeed: 5,
    bulletSize: 8,
    enemySize: 30,
    obstacles: [{ x: 200, y: 200, width: 50, height: 50 }],
  };

  const config: GameConfig = {
    width: 800,
    height: 600,
    playerSize: 20,
    moveSpeed: 5,
    bulletSpeed: 5,
    bulletSize: 8,
    enemySize: 30,
    obstacles: [],
  };

  it("constructor", () => {
    const engine = new GameEngine(config);
    const state = engine.getState();
    expect(state.player.pos.x).toBe(400);
    expect(state.player.pos.y).toBe(300);
  });

  it("setKeyState", () => {
    const engine = new GameEngine(config);
    engine.setKeyState("ArrowRight", true);
    const state = engine.getState();
    expect(state.keys.ArrowRight).toBe(true);
  });

  it("setMousePosition", () => {
    const engine = new GameEngine(config);
    const pos = { x: 100, y: 100 };
    engine.setMousePosition(pos);
    const state = engine.getState();
    expect(state.mousePos).toEqual(pos);
  });

  it("shoot", () => {
    const engine = new GameEngine(config);
    engine.shoot();
    const state = engine.getState();
    expect(state.bullets).toHaveLength(1);
  });

  it("getPlayerPoints", () => {
    const engine = new GameEngine(config);
    const points = engine.getPlayerPoints();
    expect(points).toHaveLength(3);
  });

  it("初期状態でプレイヤーが中央に配置される", () => {
    const engine = new GameEngine(defaultConfig);
    const state = engine.getState();
    expect(state.player.pos).toEqual({
      x: defaultConfig.width / 2,
      y: defaultConfig.height / 2,
    });
  });

  it("初期状態でプレイヤーの向きは0度", () => {
    const engine = new GameEngine(defaultConfig);
    const state = engine.getState();
    expect(state.player.direction).toBe(0);
  });

  it("右キーで右に移動する", () => {
    const engine = new GameEngine(defaultConfig);
    const initialX = engine.getState().player.pos.x;
    engine.setKeyState("ArrowRight", true);
    engine.update();
    const newX = engine.getState().player.pos.x;
    expect(newX).toBe(initialX + defaultConfig.moveSpeed);
  });

  it("左キーで左に移動する", () => {
    const engine = new GameEngine(defaultConfig);
    const initialX = engine.getState().player.pos.x;
    engine.setKeyState("ArrowLeft", true);
    engine.update();
    const newX = engine.getState().player.pos.x;
    expect(newX).toBe(initialX - defaultConfig.moveSpeed);
  });

  it("上キーで上に移動する", () => {
    const engine = new GameEngine(defaultConfig);
    const initialY = engine.getState().player.pos.y;
    engine.setKeyState("ArrowUp", true);
    engine.update();
    const newY = engine.getState().player.pos.y;
    expect(newY).toBe(initialY - defaultConfig.moveSpeed);
  });

  it("下キーで下に移動する", () => {
    const engine = new GameEngine(defaultConfig);
    const initialY = engine.getState().player.pos.y;
    engine.setKeyState("ArrowDown", true);
    engine.update();
    const newY = engine.getState().player.pos.y;
    expect(newY).toBe(initialY + defaultConfig.moveSpeed);
  });

  it("画面左端で衝突判定が機能する", () => {
    const engine = new GameEngine({
      ...defaultConfig,
      obstacles: [],
    });

    // プレイヤーを左端近くに配置
    engine.setPlayerPosition({
      x: defaultConfig.playerSize + defaultConfig.moveSpeed,
      y: defaultConfig.height / 2,
    });

    // 左に移動を試みる
    engine.setKeyState("ArrowLeft", true);
    engine.update();

    // プレイヤーサイズの位置で停止することを確認
    expect(engine.getState().player.pos.x).toBe(defaultConfig.playerSize);
  });

  it("障害物との衝突判定が機能する", () => {
    const obstacle = { x: 300, y: 300, width: 50, height: 50 };
    const engine = new GameEngine({
      ...defaultConfig,
      obstacles: [obstacle],
    });

    // 障害物の左側にプレイヤーを配置
    engine.setPlayerPosition({
      x: obstacle.x - defaultConfig.playerSize - defaultConfig.moveSpeed,
      y: obstacle.y,
    });

    // 右に移動を試みる
    engine.setKeyState("ArrowRight", true);
    engine.update();

    // 障害物の手前で停止することを確認
    expect(engine.getState().player.pos.x).toBe(
      obstacle.x - defaultConfig.playerSize
    );
  });

  it("マウス位置に応じてプレイヤーが正しい方向を向く", () => {
    const engine = new GameEngine(defaultConfig);

    // プレイヤーを中央に配置
    const centerX = defaultConfig.width / 2;
    const centerY = defaultConfig.height / 2;
    engine.setPlayerPosition({ x: centerX, y: centerY });

    // マウスを右に設定
    engine.setMousePosition({ x: centerX + 100, y: centerY });
    engine.update();
    expect(engine.getState().player.direction).toBe(0);

    // マウスを左に設定
    engine.setMousePosition({ x: centerX - 100, y: centerY });
    engine.update();
    expect(engine.getState().player.direction).toBe(180);

    // マウスを上に設定
    engine.setMousePosition({ x: centerX, y: centerY - 100 });
    engine.update();
    expect(engine.getState().player.direction).toBe(-90);

    // マウスを下に設定
    engine.setMousePosition({ x: centerX, y: centerY + 100 });
    engine.update();
    expect(engine.getState().player.direction).toBe(90);
  });

  it.skip("弾が敵に当たると敵が消滅する", () => {
    const engine = new GameEngine(defaultConfig);

    // プレイヤーを左側に配置
    engine.setPlayerPosition({ x: 100, y: 300 });

    // 敵を弾の軌道上に配置
    engine.setEnemyPosition(0, { x: 200, y: 300 });

    // 敵の方向に弾を発射
    engine.setMousePosition({ x: 200, y: 300 });
    engine.shoot();

    // 弾が敵に当たるまで更新
    for (let i = 0; i < 20; i++) {
      engine.update();
    }

    // 敵が消滅していることを確認
    const state = engine.getState();
    const aliveEnemies = state.enemies.filter((enemy) => enemy.alive);
    expect(aliveEnemies.length).toBeLessThan(state.enemies.length);
  });

  it("弾が敵から外れた場合は敵が消滅しない", () => {
    const engine = new GameEngine(defaultConfig);
    const initialState = engine.getState();
    const initialEnemyCount = initialState.enemies.length;

    // プレイヤーを左下に配置
    engine.setPlayerPosition({ x: 50, y: defaultConfig.height - 50 });

    // 画面外に向けて弾を発射（左下から左上へ）
    engine.setMousePosition({ x: 0, y: 0 });
    engine.shoot();

    // 数フレーム更新
    for (let i = 0; i < 20; i++) {
      engine.update();
    }

    // 敵が全て生存していることを確認
    const state = engine.getState();
    const aliveEnemies = state.enemies.filter((enemy) => enemy.alive);
    expect(aliveEnemies.length).toBe(initialEnemyCount);
  });

  it.skip("複数の敵がいる場合、当たった敵のみが消滅する", () => {
    const engine = new GameEngine(defaultConfig);

    // プレイヤーを左側に配置
    engine.setPlayerPosition({ x: 100, y: 300 });

    // 敵を配置：1体を弾の軌道上に、他は外側に
    engine.setEnemyPosition(0, { x: 200, y: 300 }); // 弾の軌道上
    engine.setEnemyPosition(1, { x: 200, y: 400 }); // 軌道外
    engine.setEnemyPosition(2, { x: 300, y: 200 }); // 軌道外
    engine.setEnemyPosition(3, { x: 400, y: 300 }); // 軌道外
    engine.setEnemyPosition(4, { x: 300, y: 400 }); // 軌道外

    // 最初の敵に向けて弾を発射
    engine.setMousePosition({ x: 200, y: 300 });
    engine.shoot();

    // 弾が敵に当たるまで更新
    for (let i = 0; i < 20; i++) {
      engine.update();
    }

    // 一部の敵のみが消滅していることを確認
    const state = engine.getState();
    const aliveEnemies = state.enemies.filter((enemy) => enemy.alive);
    expect(aliveEnemies.length).toBe(state.enemies.length - 1);
  });
}
