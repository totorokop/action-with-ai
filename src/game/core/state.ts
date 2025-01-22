import {
  GameState,
  GameConfig,
  Point,
  KeyState,
  Enemy,
} from "../../types/game";
import { calculateMovement, calculateDirection } from "./movement";
import { checkPlayerCollision } from "./collision";
import { updateBullets, createEnemy } from "./combat";

/**
 * 新しいゲーム状態を作成する純粋関数
 * @param config ゲーム設定
 * @returns 初期状態のゲーム状態
 */
export function createInitialState(config: GameConfig): GameState {
  return {
    player: {
      pos: { x: config.width / 2, y: config.height / 2 },
      direction: 0,
      maxLife: 3,
      currentLife: 3,
    },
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
      mouseDown: false,
    },
    mousePos: { x: config.width / 2, y: config.height / 2 },
    bullets: [],
    enemies: Array.from({ length: 5 }, () =>
      createEnemy(config, { x: config.width / 2, y: config.height / 2 })
    ),
  };
}

/**
 * プレイヤーの移動を計算する純粋関数
 * @param state 現在のゲーム状態
 * @param config ゲーム設定
 * @returns 更新されたゲーム状態
 */
export function updatePlayerMovement(
  state: GameState,
  config: GameConfig
): GameState {
  const { dx, dy } = calculateMovement(state.keys, config.moveSpeed);
  const { pos } = state.player;

  // 移動先の位置を計算
  const newPos = {
    x: pos.x + dx,
    y: pos.y + dy,
  };

  // 衝突判定
  if (
    !checkPlayerCollision(
      newPos,
      config.playerSize,
      config.obstacles,
      config.width,
      config.height
    )
  ) {
    return {
      ...state,
      player: {
        ...state.player,
        pos: newPos,
      },
    };
  }

  // 衝突した場合、X軸とY軸の移動を個別に試行
  const xMove = { x: pos.x + dx, y: pos.y };
  const yMove = { x: pos.x, y: pos.y + dy };
  const canMoveX = !checkPlayerCollision(
    xMove,
    config.playerSize,
    config.obstacles,
    config.width,
    config.height
  );
  const canMoveY = !checkPlayerCollision(
    yMove,
    config.playerSize,
    config.obstacles,
    config.width,
    config.height
  );

  return {
    ...state,
    player: {
      ...state.player,
      pos: {
        x: canMoveX ? xMove.x : pos.x,
        y: canMoveY ? yMove.y : pos.y,
      },
    },
  };
}

/**
 * プレイヤーの向きを更新する純粋関数
 * @param state 現在のゲーム状態
 * @returns 更新されたゲーム状態
 */
export function updatePlayerDirection(state: GameState): GameState {
  const direction = calculateDirection(
    state.player.pos,
    state.mousePos,
    state.player.direction
  );

  return {
    ...state,
    player: {
      ...state.player,
      direction,
    },
  };
}

/**
 * 敵の状態を更新する純粋関数
 * @param state 現在のゲーム状態
 * @param config ゲーム設定
 * @returns 更新されたゲーム状態
 */
export function updateEnemyStates(
  state: GameState,
  config: GameConfig
): GameState {
  const maxEnemyCount = 5;
  const enemySpeed = 2;
  const attackRange = 64;
  const attackDuration = 30;
  const attackCooldownTime = 60;

  // 生存している敵のみを残す
  let enemies = state.enemies.filter((enemy) => enemy.alive);

  // 必要に応じて新しい敵を追加
  if (enemies.length < maxEnemyCount) {
    enemies.push(createEnemy(config, state.player.pos));
  }

  // 各敵の状態を更新
  enemies = enemies.map((enemy) => {
    if (!enemy.alive) return enemy;

    const dx = state.player.pos.x - enemy.x;
    const dy = state.player.pos.y - enemy.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const angleToPlayer = Math.atan2(dy, dx);

    // 攻撃クールダウンの更新
    let attackCooldown =
      enemy.attackCooldown > 0 ? enemy.attackCooldown - 1 : 0;

    // 攻撃状態の更新
    let { isAttacking, attackFrame, attackDirection } = enemy;
    let playerLife = state.player.currentLife;

    if (distance <= attackRange && attackCooldown === 0 && !isAttacking) {
      isAttacking = true;
      attackFrame = attackDuration;
      attackDirection = angleToPlayer;
    }

    if (isAttacking) {
      attackFrame--;

      // 攻撃判定
      if (attackFrame === 20 && distance <= attackRange) {
        const sectorAngle = (60 * Math.PI) / 180;
        const angleDiff = Math.abs(angleToPlayer - attackDirection);
        const normalizedAngleDiff =
          angleDiff > Math.PI ? 2 * Math.PI - angleDiff : angleDiff;

        if (normalizedAngleDiff <= sectorAngle / 2) {
          playerLife = Math.max(0, state.player.currentLife - 1);
        }
      }

      if (attackFrame <= 0) {
        isAttacking = false;
        attackCooldown = attackCooldownTime;
      }
    }

    // 攻撃中でない場合は移動
    let newX = enemy.x;
    let newY = enemy.y;
    if (distance > 0 && !isAttacking) {
      newX = enemy.x + (dx / distance) * enemySpeed;
      newY = enemy.y + (dy / distance) * enemySpeed;
    }

    return {
      ...enemy,
      x: newX,
      y: newY,
      isAttacking,
      attackFrame,
      attackDirection,
      attackCooldown,
    };
  });

  return {
    ...state,
    enemies,
    player: {
      ...state.player,
      currentLife: state.player.currentLife,
    },
  };
}

/**
 * ゲームの状態を1フレーム分更新する純粋関数
 * @param state 現在のゲーム状態
 * @param config ゲーム設定
 * @returns 更新されたゲーム状態
 */
export function updateGameState(
  state: GameState,
  config: GameConfig
): GameState {
  let updatedState = state;

  // プレイヤーの移動を更新
  updatedState = updatePlayerMovement(updatedState, config);

  // プレイヤーの向きを更新
  updatedState = updatePlayerDirection(updatedState);

  // 弾の更新
  const { bullets, enemies } = updateBullets(
    updatedState.bullets,
    updatedState.enemies,
    config
  );
  updatedState = {
    ...updatedState,
    bullets,
    enemies,
  };

  // 敵の更新
  updatedState = updateEnemyStates(updatedState, config);

  return updatedState;
}

// InSource Testing
if (import.meta.vitest) {
  const { describe, it, expect } = import.meta.vitest;

  describe("state", () => {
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

    it("createInitialState", () => {
      const state = createInitialState(config);
      expect(state.player.pos.x).toBe(400);
      expect(state.player.pos.y).toBe(300);
      expect(state.enemies).toHaveLength(5);
    });

    it("updatePlayerMovement", () => {
      const state = createInitialState(config);
      state.keys.ArrowRight = true;
      const updated = updatePlayerMovement(state, config);
      expect(updated.player.pos.x).toBe(400 + config.moveSpeed);
    });

    it("updatePlayerDirection", () => {
      const state = createInitialState(config);
      state.mousePos = { x: state.player.pos.x + 1, y: state.player.pos.y };
      const updated = updatePlayerDirection(state);
      expect(updated.player.direction).toBe(0);
    });
  });
}
