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
    it("右向き（0度）", () => {
      engine.setKeyState("ArrowRight", true);
      engine.update();
      expect(engine.getState().direction).toBe(0);
    });

    it("左向き（180度）", () => {
      engine.setKeyState("ArrowLeft", true);
      engine.update();
      expect(engine.getState().direction).toBe(180);
    });

    it("上向き（-90度）", () => {
      engine.setKeyState("ArrowUp", true);
      engine.update();
      expect(engine.getState().direction).toBe(-90);
    });

    it("下向き（90度）", () => {
      engine.setKeyState("ArrowDown", true);
      engine.update();
      expect(engine.getState().direction).toBe(90);
    });
  });
});
