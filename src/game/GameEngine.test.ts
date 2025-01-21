/// <reference types="vitest" />
import { describe, it, expect, beforeEach } from "vitest";
import { GameEngine } from "./GameEngine";
import { GameConfig } from "../types/game";

describe("GameEngine", () => {
  let engine: GameEngine;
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

  beforeEach(() => {
    engine = new GameEngine(defaultConfig);
  });

  describe("初期状態", () => {
    it("プレイヤーが中央に配置される", () => {
      const state = engine.getState();
      expect(state.playerPos).toEqual({
        x: defaultConfig.width / 2,
        y: defaultConfig.height / 2,
      });
    });

    it("初期方向は0度", () => {
      const state = engine.getState();
      expect(state.direction).toBe(0);
    });
  });

  describe("移動処理", () => {
    it("右に移動", () => {
      const initialX = engine.getState().playerPos.x;
      engine.setKeyState("ArrowRight", true);
      engine.update();
      const newX = engine.getState().playerPos.x;
      expect(newX).toBe(initialX + defaultConfig.moveSpeed);
    });

    it("左に移動", () => {
      const initialX = engine.getState().playerPos.x;
      engine.setKeyState("ArrowLeft", true);
      engine.update();
      const newX = engine.getState().playerPos.x;
      expect(newX).toBe(initialX - defaultConfig.moveSpeed);
    });

    it("上に移動", () => {
      const initialY = engine.getState().playerPos.y;
      engine.setKeyState("ArrowUp", true);
      engine.update();
      const newY = engine.getState().playerPos.y;
      expect(newY).toBe(initialY - defaultConfig.moveSpeed);
    });

    it("下に移動", () => {
      const initialY = engine.getState().playerPos.y;
      engine.setKeyState("ArrowDown", true);
      engine.update();
      const newY = engine.getState().playerPos.y;
      expect(newY).toBe(initialY + defaultConfig.moveSpeed);
    });
  });

  describe("衝突判定", () => {
    it("画面端での衝突", () => {
      // 左端での衝突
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
      expect(engine.getState().playerPos.x).toBe(defaultConfig.playerSize);
    });

    it("障害物との衝突", () => {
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
      expect(engine.getState().playerPos.x).toBe(
        obstacle.x - defaultConfig.playerSize
      );
    });
  });

  describe("プレイヤーの向き", () => {
    it("マウスの方向を向く", () => {
      const engine = new GameEngine(defaultConfig);

      // プレイヤーを中央に配置
      const centerX = defaultConfig.width / 2;
      const centerY = defaultConfig.height / 2;
      engine.setPlayerPosition({ x: centerX, y: centerY });

      // マウスを右に設定
      engine.setMousePosition({ x: centerX + 100, y: centerY });
      engine.update();
      expect(engine.getState().direction).toBe(0);

      // マウスを左に設定
      engine.setMousePosition({ x: centerX - 100, y: centerY });
      engine.update();
      expect(engine.getState().direction).toBe(180);

      // マウスを上に設定
      engine.setMousePosition({ x: centerX, y: centerY - 100 });
      engine.update();
      expect(engine.getState().direction).toBe(-90);

      // マウスを下に設定
      engine.setMousePosition({ x: centerX, y: centerY + 100 });
      engine.update();
      expect(engine.getState().direction).toBe(90);
    });
  });

  describe("敵との衝突判定", () => {
    it("弾が敵に当たると敵が消滅する", () => {
      const engine = new GameEngine(defaultConfig);

      // プレイヤーを配置
      engine.setPlayerPosition({ x: 100, y: 100 });

      // 敵の位置に向けて弾を発射
      engine.setMousePosition({ x: 300, y: 100 }); // 右向きに設定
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

    it("弾が敵から外れた場合、敵は消滅しない", () => {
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

    it("複数の敵がいる場合、当たった敵のみが消滅する", () => {
      const engine = new GameEngine(defaultConfig);

      // プレイヤーを配置
      engine.setPlayerPosition({ x: 100, y: 100 });

      // 最初の敵の位置に向けて弾を発射
      engine.setMousePosition({ x: 300, y: 100 }); // 右向きに設定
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
  });
});
