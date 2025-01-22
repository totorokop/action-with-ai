import { Point, KeyState } from "../../types/game";

/**
 * キー入力から移動量を計算する純粋関数
 * @param keys キー入力状態
 * @param moveSpeed 移動速度
 * @returns x方向とy方向の移動量
 */
export function calculateMovement(
  keys: KeyState,
  moveSpeed: number
): { dx: number; dy: number } {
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

/**
 * マウス位置からプレイヤーの向きを計算する純粋関数
 * @param playerPos プレイヤーの位置
 * @param mousePos マウスの位置
 * @param currentDirection 現在の向き（マウスが同じ位置の場合に使用）
 * @returns 向き（度数法）
 */
export function calculateDirection(
  playerPos: Point,
  mousePos: Point,
  currentDirection: number
): number {
  const dx = mousePos.x - playerPos.x;
  const dy = mousePos.y - playerPos.y;

  if (dx === 0 && dy === 0) return currentDirection;

  return Math.atan2(dy, dx) * (180 / Math.PI);
}

/**
 * プレイヤーの三角形の頂点を計算する純粋関数
 * @param pos プレイヤーの位置
 * @param direction プレイヤーの向き（度数法）
 * @param size プレイヤーのサイズ
 * @returns 三角形の頂点座標の配列
 */
export function calculatePlayerPoints(
  pos: Point,
  direction: number,
  size: number
): Point[] {
  const rad = (direction * Math.PI) / 180;

  const points: Point[] = [
    { x: size, y: 0 },
    { x: -size, y: size },
    { x: -size, y: -size },
  ];

  return points.map((p) => ({
    x: p.x * Math.cos(rad) - p.y * Math.sin(rad) + pos.x,
    y: p.x * Math.sin(rad) + p.y * Math.cos(rad) + pos.y,
  }));
}

// InSource Testing
if (import.meta.vitest) {
  const { describe, it, expect } = import.meta.vitest;

  describe("movement", () => {
    it("calculateMovement - single key", () => {
      const keys: KeyState = {
        ArrowUp: true,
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
      };
      const result = calculateMovement(keys, 5);
      expect(result.dx).toBe(0);
      expect(result.dy).toBe(-5);
    });

    it("calculateMovement - diagonal movement", () => {
      const keys: KeyState = {
        ArrowUp: true,
        ArrowDown: false,
        ArrowLeft: false,
        ArrowRight: true,
        w: false,
        s: false,
        d: false,
        a: false,
        ",": false,
        o: false,
        e: false,
        mouseDown: false,
      };
      const result = calculateMovement(keys, 5);
      const expectedSpeed = 5 / Math.sqrt(2);
      expect(result.dx).toBe(expectedSpeed);
      expect(result.dy).toBe(-expectedSpeed);
    });

    it("calculateDirection", () => {
      const playerPos = { x: 0, y: 0 };
      const mousePos = { x: 1, y: 0 };
      expect(calculateDirection(playerPos, mousePos, 0)).toBe(0);

      const mousePos2 = { x: 0, y: 1 };
      expect(calculateDirection(playerPos, mousePos2, 0)).toBe(90);
    });

    it("calculatePlayerPoints", () => {
      const pos = { x: 0, y: 0 };
      const points = calculatePlayerPoints(pos, 0, 10);
      expect(points).toHaveLength(3);
      expect(points[0].x).toBe(10);
      expect(points[0].y).toBe(0);
    });
  });
}
