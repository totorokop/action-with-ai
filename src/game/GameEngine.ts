import {
  Point,
  Obstacle,
  KeyState,
  GameState,
  GameConfig,
  Bullet,
  Enemy,
  IGameEngine,
} from "../types/game";

/**
 * ゲームエンジンクラス
 */
export class GameEngine implements IGameEngine {
  private config: GameConfig;
  private state: GameState;
  private shootCounter: number = 0;

  constructor(config: GameConfig) {
    this.config = {
      ...config,
      bulletSpeed: 5,
      bulletSize: 16, // 弾のサイズを大きく
      enemySize: 30,
    };
    this.state = {
      player: {
        pos: { x: 2500, y: 2500 },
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
      mousePos: { x: 2500, y: 2500 },
      bullets: [],
      enemies: Array.from({ length: 5 }, () => ({
        x: Math.random() * config.width,
        y: Math.random() * config.height,
        size: config.enemySize,
        alive: true,
        isAttacking: false,
        attackCooldown: 0,
        attackFrame: 0,
        attackDirection: 0,
        maxLife: 3,
        currentLife: 3,
      })),
    };
  }

  setKeyState(key: keyof KeyState, isPressed: boolean): void {
    this.state.keys[key] = isPressed;
  }

  setMousePosition(pos: Point): void {
    this.state.mousePos = { ...pos };
  }

  setPlayerPosition(pos: Point): void {
    this.state.player.pos = { ...pos };
  }

  shoot(): void {
    const { pos, direction } = this.state.player;
    const { bulletSpeed } = this.config;

    const bullet: Bullet = {
      x: pos.x,
      y: pos.y,
      direction: direction,
      speed: bulletSpeed,
      alive: true,
    };

    this.state.bullets.push(bullet);
  }

  /**
   * 敵と障害物の衝突判定
   */
  private checkEnemyObstacleCollision(enemyPos: Point): boolean {
    return this.config.obstacles.some((obs) => {
      const leftCollision = enemyPos.x + this.config.enemySize / 2 > obs.x;
      const rightCollision =
        enemyPos.x - this.config.enemySize / 2 < obs.x + obs.width;
      const topCollision = enemyPos.y + this.config.enemySize / 2 > obs.y;
      const bottomCollision =
        enemyPos.y - this.config.enemySize / 2 < obs.y + obs.height;

      return leftCollision && rightCollision && topCollision && bottomCollision;
    });
  }

  /**
   * 敵同士の衝突判定
   */
  private checkEnemyCollision(enemy: Enemy, newPos: Point): boolean {
    return this.state.enemies.some((other) => {
      if (!other.alive || other === enemy) return false;

      const dx = newPos.x - other.x;
      const dy = newPos.y - other.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      return distance < this.config.enemySize;
    });
  }

  /**
   * 弾と敵の衝突判定
   */
  private checkBulletEnemyCollision(bullet: Bullet, enemy: Enemy): boolean {
    const dx = bullet.x - enemy.x;
    const dy = bullet.y - enemy.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance < enemy.size / 2 + this.config.bulletSize;
  }

  /**
   * プレイヤーから離れた位置に新しい敵を生成する
   */
  private spawnNewEnemy(): Enemy {
    const { pos } = this.state.player;
    const minDistance = 800;
    let x: number;
    let y: number;

    do {
      x = Math.random() * this.config.width;
      y = Math.random() * this.config.height;
      const dx = x - pos.x;
      const dy = y - pos.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (
        distance >= minDistance &&
        !this.checkEnemyObstacleCollision({ x, y })
      )
        break;
    } while (true);

    return {
      x,
      y,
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

  private updateEnemies(): void {
    const { pos } = this.state.player;
    const enemySpeed = 2;
    const maxEnemyCount = 8;
    const attackRange = 64;
    const attackDuration = 30;
    const attackCooldownTime = 60;

    // 死んでいる敵を配列から削除
    this.state.enemies = this.state.enemies.filter((enemy) => enemy.alive);

    // 生存している敵の数が最大数より少なければ新しい敵を1体だけ追加
    if (this.state.enemies.length < maxEnemyCount) {
      this.state.enemies.push(this.spawnNewEnemy());
    }

    // 敵の移動と攻撃を更新
    this.state.enemies = this.state.enemies.map((enemy) => {
      if (!enemy.alive) return enemy;

      // プレイヤーへの方向を計算
      const dx = pos.x - enemy.x;
      const dy = pos.y - enemy.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // 攻撃クールダウンの更新
      if (enemy.attackCooldown > 0) {
        enemy.attackCooldown--;
      }

      // プレイヤーへの角度を計算
      const angleToPlayer = Math.atan2(dy, dx);

      // 攻撃範囲内かつクールダウンが0の場合、攻撃開始
      if (
        distance <= attackRange &&
        enemy.attackCooldown === 0 &&
        !enemy.isAttacking
      ) {
        enemy.isAttacking = true;
        enemy.attackFrame = attackDuration;
        enemy.attackDirection = angleToPlayer; // 攻撃開始時の方向を記録
      }

      // 攻撃中の処理
      if (enemy.isAttacking) {
        enemy.attackFrame--;

        // 攻撃判定（attackFrame === 20のとき）
        if (enemy.attackFrame === 20) {
          if (distance <= attackRange) {
            // 扇形の角度（60度）をラジアンに変換
            const sectorAngle = (60 * Math.PI) / 180;
            // プレイヤーが扇形の範囲内にいるか確認
            const angleDiff = Math.abs(angleToPlayer - enemy.attackDirection);
            const normalizedAngleDiff =
              angleDiff > Math.PI ? 2 * Math.PI - angleDiff : angleDiff;

            if (normalizedAngleDiff <= sectorAngle / 2) {
              this.state.player.currentLife = Math.max(
                0,
                this.state.player.currentLife - 1
              );
            }
          }
        }

        if (enemy.attackFrame <= 0) {
          enemy.isAttacking = false;
          enemy.attackCooldown = attackCooldownTime;
        }
        return enemy;
      }

      // 攻撃中でない場合は移動
      if (distance > 0 && !enemy.isAttacking) {
        // 移動先の位置を計算
        const newPos = {
          x: enemy.x + (dx / distance) * enemySpeed,
          y: enemy.y + (dy / distance) * enemySpeed,
        };

        // 障害物と他の敵との衝突判定
        if (
          !this.checkEnemyObstacleCollision(newPos) &&
          !this.checkEnemyCollision(enemy, newPos)
        ) {
          enemy.x = newPos.x;
          enemy.y = newPos.y;
        }
      }

      return enemy;
    });
  }

  private updateBullets(): void {
    const { width, height } = this.config;

    this.state.bullets = this.state.bullets.filter((bullet) => {
      if (!bullet.alive) return false;

      // 弾の移動
      const rad = (bullet.direction * Math.PI) / 180;
      bullet.x += Math.cos(rad) * bullet.speed;
      bullet.y += Math.sin(rad) * bullet.speed;

      // 画面外判定
      if (
        bullet.x < 0 ||
        bullet.x > width ||
        bullet.y < 0 ||
        bullet.y > height
      ) {
        return false;
      }

      // 障害物との衝突判定
      const hitObstacle = this.config.obstacles.some((obs) => {
        return (
          bullet.x >= obs.x &&
          bullet.x <= obs.x + obs.width &&
          bullet.y >= obs.y &&
          bullet.y <= obs.y + obs.height
        );
      });

      if (hitObstacle) return false;

      // 敵との衝突判定
      for (const enemy of this.state.enemies) {
        if (enemy.alive && this.checkBulletEnemyCollision(bullet, enemy)) {
          enemy.currentLife--;
          if (enemy.currentLife <= 0) {
            enemy.alive = false;
          }
          return false;
        }
      }

      return true;
    });
  }

  private checkCollision(newPos: Point): boolean {
    const { playerSize } = this.config;

    // 画面端との衝突判定
    if (
      newPos.x < 0 ||
      newPos.x > this.config.width ||
      newPos.y < 0 ||
      newPos.y > this.config.height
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

  private calculateDirection(): number {
    const { pos } = this.state.player;
    const { mousePos } = this.state;
    const dx = mousePos.x - pos.x;
    const dy = mousePos.y - pos.y;

    if (dx === 0 && dy === 0) return this.state.player.direction;

    return Math.atan2(dy, dx) * (180 / Math.PI);
  }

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
    if (keys[","]) dy -= moveSpeed;
    if (keys.o) dy += moveSpeed;
    if (keys.a) dx -= moveSpeed;
    if (keys.e) dx += moveSpeed;

    // 斜め移動時の速度を正規化
    if (dx !== 0 && dy !== 0) {
      const normalize = moveSpeed / Math.sqrt(2);
      dx = dx > 0 ? normalize : -normalize;
      dy = dy > 0 ? normalize : -normalize;
    }

    return { dx, dy };
  }

  update(): void {
    const { pos } = this.state.player;
    const { dx, dy } = this.calculateMovement();

    // 移動先の位置を計算
    const newPos = {
      x: pos.x + dx,
      y: pos.y + dy,
    };

    // 衝突判定
    if (!this.checkCollision(newPos)) {
      this.state.player.pos = newPos;
    } else {
      // X軸とY軸の移動を個別に試行
      const xMove = { x: pos.x + dx, y: pos.y };
      const yMove = { x: pos.x, y: pos.y + dy };

      if (!this.checkCollision(xMove)) {
        this.state.player.pos.x = xMove.x;
      }
      if (!this.checkCollision(yMove)) {
        this.state.player.pos.y = yMove.y;
      }
    }

    // 常にマウスの方向を向くように更新
    this.state.player.direction = this.calculateDirection();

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

    // 弾の更新
    this.updateBullets();

    // 敵の更新
    this.updateEnemies();
  }

  getState(): GameState {
    return { ...this.state };
  }

  getPlayerPoints(): Point[] {
    const { playerSize } = this.config;
    const { pos, direction } = this.state.player;
    const rad = (direction * Math.PI) / 180;

    const points: Point[] = [
      { x: playerSize, y: 0 },
      { x: -playerSize, y: playerSize },
      { x: -playerSize, y: -playerSize },
    ];

    return points.map((p) => ({
      x: p.x * Math.cos(rad) - p.y * Math.sin(rad) + pos.x,
      y: p.x * Math.sin(rad) + p.y * Math.cos(rad) + pos.y,
    }));
  }
}
