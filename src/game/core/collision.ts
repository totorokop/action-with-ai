import { Point, Obstacle, Enemy, Bullet, GameConfig } from "../../types/game";

/**
 * プレイヤーと障害物の衝突判定を行う純粋関数
 * @param pos プレイヤーの位置
 * @param playerSize プレイヤーのサイズ
 * @param obstacles 障害物の配列
 * @param width ゲーム画面の幅
 * @param height ゲーム画面の高さ
 * @returns 衝突している場合は true
 */
export function checkPlayerCollision(
  pos: Point,
  playerSize: number,
  obstacles: Obstacle[],
  width: number,
  height: number
): boolean {
  // 画面端との衝突判定
  if (pos.x < 0 || pos.x > width || pos.y < 0 || pos.y > height) {
    return true;
  }

  // 障害物との衝突判定
  return obstacles.some((obs) => {
    const leftCollision = pos.x + playerSize > obs.x;
    const rightCollision = pos.x - playerSize < obs.x + obs.width;
    const topCollision = pos.y + playerSize > obs.y;
    const bottomCollision = pos.y - playerSize < obs.y + obs.height;

    return leftCollision && rightCollision && topCollision && bottomCollision;
  });
}

/**
 * 敵と障害物の衝突判定を行う純粋関数
 * @param enemyPos 敵の位置
 * @param enemySize 敵のサイズ
 * @param obstacles 障害物の配列
 * @returns 衝突している場合は true
 */
export function checkEnemyObstacleCollision(
  enemyPos: Point,
  enemySize: number,
  obstacles: Obstacle[]
): boolean {
  return obstacles.some((obs) => {
    const leftCollision = enemyPos.x + enemySize / 2 > obs.x;
    const rightCollision = enemyPos.x - enemySize / 2 < obs.x + obs.width;
    const topCollision = enemyPos.y + enemySize / 2 > obs.y;
    const bottomCollision = enemyPos.y - enemySize / 2 < obs.y + obs.height;

    return leftCollision && rightCollision && topCollision && bottomCollision;
  });
}

/**
 * 敵同士の衝突判定を行う純粋関数
 * @param newPos 移動先の位置
 * @param enemies 敵の配列
 * @param currentEnemy 現在の敵（自分自身との衝突を除外）
 * @returns 衝突している場合は true
 */
export function checkEnemyCollision(
  newPos: Point,
  enemies: Enemy[],
  currentEnemy: Enemy
): boolean {
  return enemies.some((other) => {
    if (!other.alive || other === currentEnemy) return false;

    const dx = newPos.x - other.x;
    const dy = newPos.y - other.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance < currentEnemy.size;
  });
}

/**
 * 弾と敵の衝突判定を行う純粋関数
 * @param bullet 弾
 * @param enemy 敵
 * @param bulletSize 弾のサイズ
 * @returns 衝突している場合は true
 */
export function checkBulletEnemyCollision(
  bullet: Bullet,
  enemy: Enemy,
  bulletSize: number
): boolean {
  const dx = bullet.x - enemy.x;
  const dy = bullet.y - enemy.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  return distance < enemy.size / 2 + bulletSize;
}

/**
 * 弾と障害物の衝突判定を行う純粋関数
 * @param bullet 弾
 * @param obstacles 障害物の配列
 * @returns 衝突している場合は true
 */
export function checkBulletObstacleCollision(
  bullet: Bullet,
  obstacles: Obstacle[]
): boolean {
  return obstacles.some((obs) => {
    return (
      bullet.x >= obs.x &&
      bullet.x <= obs.x + obs.width &&
      bullet.y >= obs.y &&
      bullet.y <= obs.y + obs.height
    );
  });
}

// InSource Testing
if (import.meta.vitest) {
  const { describe, it, expect } = import.meta.vitest;

  describe("collision", () => {
    const obstacles: Obstacle[] = [{ x: 0, y: 0, width: 10, height: 10 }];

    it("checkPlayerCollision", () => {
      expect(
        checkPlayerCollision({ x: 20, y: 20 }, 5, obstacles, 100, 100)
      ).toBe(false);
      expect(checkPlayerCollision({ x: 5, y: 5 }, 5, obstacles, 100, 100)).toBe(
        true
      );
      expect(
        checkPlayerCollision({ x: -1, y: 0 }, 5, obstacles, 100, 100)
      ).toBe(true);
    });

    it("checkEnemyObstacleCollision", () => {
      expect(checkEnemyObstacleCollision({ x: 20, y: 20 }, 10, obstacles)).toBe(
        false
      );
      expect(checkEnemyObstacleCollision({ x: 5, y: 5 }, 10, obstacles)).toBe(
        true
      );
    });

    it("checkBulletEnemyCollision", () => {
      const bullet: Bullet = {
        x: 5,
        y: 5,
        direction: 0,
        speed: 5,
        alive: true,
      };
      const enemy: Enemy = {
        x: 5,
        y: 5,
        size: 10,
        alive: true,
        isAttacking: false,
        attackCooldown: 0,
        attackFrame: 0,
        attackDirection: 0,
        maxLife: 3,
        currentLife: 3,
      };
      expect(checkBulletEnemyCollision(bullet, enemy, 5)).toBe(true);
      expect(checkBulletEnemyCollision({ ...bullet, x: 50 }, enemy, 5)).toBe(
        false
      );
    });
  });
}
