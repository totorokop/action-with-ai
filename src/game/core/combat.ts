import { Point, Bullet, Enemy, GameConfig } from "../../types/game";
import {
  checkBulletEnemyCollision,
  checkBulletObstacleCollision,
} from "./collision";

/**
 * 新しい弾を生成する純粋関数
 * @param pos 発射位置
 * @param direction 発射方向（度数法）
 * @param speed 弾の速度
 * @returns 新しい弾のオブジェクト
 */
export function createBullet(
  pos: Point,
  direction: number,
  speed: number
): Bullet {
  return {
    x: pos.x,
    y: pos.y,
    direction,
    speed,
    alive: true,
  };
}

/**
 * 弾の位置を更新する純粋関数
 * @param bullet 弾
 * @returns 新しい位置の弾
 */
export function updateBulletPosition(bullet: Bullet): Bullet {
  const rad = (bullet.direction * Math.PI) / 180;
  return {
    ...bullet,
    x: bullet.x + Math.cos(rad) * bullet.speed,
    y: bullet.y + Math.sin(rad) * bullet.speed,
  };
}

/**
 * 弾が画面内にあるかチェックする純粋関数
 * @param bullet 弾
 * @param width 画面幅
 * @param height 画面高さ
 * @returns 画面内にある場合は true
 */
export function isBulletInScreen(
  bullet: Bullet,
  width: number,
  height: number
): boolean {
  return (
    bullet.x >= 0 && bullet.x <= width && bullet.y >= 0 && bullet.y <= height
  );
}

/**
 * 弾の配列を更新する純粋関数
 * @param bullets 弾の配列
 * @param enemies 敵の配列
 * @param config ゲーム設定
 * @returns 更新された弾の配列と敵の配列
 */
export function updateBullets(
  bullets: Bullet[],
  enemies: Enemy[],
  config: GameConfig
): { bullets: Bullet[]; enemies: Enemy[] } {
  const updatedEnemies = [...enemies];
  const updatedBullets = bullets
    .filter((bullet) => bullet.alive)
    .map(updateBulletPosition)
    .filter((bullet) => {
      // 画面外判定
      if (!isBulletInScreen(bullet, config.width, config.height)) {
        return false;
      }

      // 障害物との衝突判定
      if (checkBulletObstacleCollision(bullet, config.obstacles)) {
        return false;
      }

      // 敵との衝突判定
      for (const enemy of updatedEnemies) {
        if (
          enemy.alive &&
          checkBulletEnemyCollision(bullet, enemy, 8) // 弾のサイズを固定値として使用
        ) {
          enemy.currentLife--;
          if (enemy.currentLife <= 0) {
            enemy.alive = false;
          }
          return false;
        }
      }

      return true;
    });

  return { bullets: updatedBullets, enemies: updatedEnemies };
}

/**
 * 新しい敵を生成する純粋関数
 * @param config ゲーム設定
 * @param playerPos プレイヤーの位置
 * @returns 新しい敵のオブジェクト
 */
export function createEnemy(config: GameConfig, playerPos: Point): Enemy {
  const minDistance = 200; // プレイヤーからの最小距離を200に設定
  const maxAttempts = 100; // 最大試行回数を設定
  let attempts = 0;
  let x = 0;
  let y = 0;
  let validPosition = false;

  while (attempts < maxAttempts && !validPosition) {
    x = Math.random() * config.width;
    y = Math.random() * config.height;
    const dx = x - playerPos.x;
    const dy = y - playerPos.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance >= minDistance) {
      validPosition = true;
    }
    attempts++;
  }

  // 適切な位置が見つからない場合は、画面の端に配置
  if (!validPosition) {
    const angle = Math.random() * Math.PI * 2;
    x = playerPos.x + Math.cos(angle) * minDistance;
    y = playerPos.y + Math.sin(angle) * minDistance;

    // 画面内に収める
    x = Math.max(0, Math.min(config.width, x));
    y = Math.max(0, Math.min(config.height, y));
  }

  return {
    x,
    y,
    size: config.enemySize,
    alive: true,
    isAttacking: false,
    attackCooldown: 0,
    attackFrame: 0,
    attackDirection: 0,
    maxLife: 3,
    currentLife: 3,
  };
}

// InSource Testing
if (import.meta.vitest) {
  const { describe, it, expect } = import.meta.vitest;

  describe("combat", () => {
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

    it("createBullet", () => {
      const bullet = createBullet({ x: 0, y: 0 }, 90, 5);
      expect(bullet.direction).toBe(90);
      expect(bullet.speed).toBe(5);
      expect(bullet.alive).toBe(true);
    });

    it("updateBulletPosition", () => {
      const bullet = createBullet({ x: 0, y: 0 }, 0, 5);
      const updated = updateBulletPosition(bullet);
      expect(updated.x).toBe(5);
      expect(updated.y).toBe(0);
    });

    it("isBulletInScreen", () => {
      const bullet = createBullet({ x: -1, y: 0 }, 0, 5);
      expect(isBulletInScreen(bullet, 800, 600)).toBe(false);

      const bullet2 = createBullet({ x: 400, y: 300 }, 0, 5);
      expect(isBulletInScreen(bullet2, 800, 600)).toBe(true);
    });

    it("createEnemy", () => {
      const enemy = createEnemy(config, { x: 0, y: 0 });
      expect(enemy.size).toBe(config.enemySize);
      expect(enemy.alive).toBe(true);
      expect(enemy.currentLife).toBe(3);

      // 敵がプレイヤーから最小距離以上離れていることを確認
      const dx = enemy.x - 0;
      const dy = enemy.y - 0;
      const distance = Math.sqrt(dx * dx + dy * dy);
      expect(distance).toBeGreaterThanOrEqual(200);
    });
  });
}
