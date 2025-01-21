import { useEffect, useRef, useState } from "react";
import "./App.css";
import { GameEngine } from "../game/GameEngine";
import { GameState, KeyState } from "../types/game";

// ゲーム設定
const gameConfig = {
  width: 800,
  height: 600,
  playerSize: 20,
  moveSpeed: 5,
  bulletSpeed: 5,
  bulletSize: 8,
  enemySize: 30,
  obstacles: [
    { x: 200, y: 200, width: 50, height: 50 },
    { x: 500, y: 300, width: 80, height: 30 },
    { x: 300, y: 400, width: 40, height: 100 },
  ],
};

// 有効なキーのリスト
const validKeys: (keyof KeyState)[] = [
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "w",
  "a",
  "s",
  "d",
  ",",
  "a",
  "o",
  "e",
];

/**
 * メインのゲームコンポーネント
 *
 * GameEngineを使用してゲームロジックを管理し、
 * SVGでゲーム画面をレンダリングする
 */
function App() {
  // GameEngineのインスタンスを保持
  const engineRef = useRef<GameEngine>(new GameEngine(gameConfig));
  // SVG要素への参照
  const svgRef = useRef<SVGSVGElement>(null);
  // ゲーム状態を管理
  const [gameState, setGameState] = useState<GameState>(
    engineRef.current.getState()
  );

  useEffect(() => {
    const engine = engineRef.current;

    // キー入力ハンドラ
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (validKeys.includes(key as keyof KeyState) && !e.repeat) {
        engine.setKeyState(key as keyof KeyState, true);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (validKeys.includes(key as keyof KeyState)) {
        engine.setKeyState(key as keyof KeyState, false);
      }
    };

    // マウス移動ハンドラ
    const handleMouseMove = (e: MouseEvent) => {
      if (svgRef.current) {
        const svg = svgRef.current;
        const rect = svg.getBoundingClientRect();
        // クライアント座標をSVG座標に変換
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        engine.setMousePosition({ x, y });
      }
    };

    // クリックハンドラ
    const handleClick = () => {
      engine.shoot();
    };

    // メインループ
    let frameId: number;
    const gameLoop = () => {
      engine.update();
      setGameState(engine.getState());
      frameId = requestAnimationFrame(gameLoop);
    };

    // イベントリスナーとメインループの設定
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("click", handleClick);
    frameId = requestAnimationFrame(gameLoop);

    // クリーンアップ
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("click", handleClick);
    };
  }, []);

  // プレイヤーの三角形の頂点を取得
  const playerPoints = engineRef.current.getPlayerPoints();
  const pointsStr = playerPoints.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className="game-container">
      <svg
        ref={svgRef}
        width={gameConfig.width}
        height={gameConfig.height}
        className="game-area"
      >
        {/* 背景 */}
        <rect width={gameConfig.width} height={gameConfig.height} fill="#eee" />

        {/* 障害物 */}
        {gameConfig.obstacles.map((obs, i) => (
          <rect
            key={i}
            x={obs.x}
            y={obs.y}
            width={obs.width}
            height={obs.height}
            fill="#666"
          />
        ))}

        {/* 敵 */}
        {gameState.enemies.map(
          (enemy, i) =>
            enemy.alive && (
              <circle
                key={`enemy-${i}`}
                cx={enemy.x}
                cy={enemy.y}
                r={enemy.size / 2}
                fill="#00f"
              />
            )
        )}

        {/* 弾 */}
        {gameState.bullets.map((bullet, i) => (
          <circle
            key={`bullet-${i}`}
            cx={bullet.x}
            cy={bullet.y}
            r={gameConfig.bulletSize}
            fill="#f00"
          />
        ))}

        {/* プレイヤー（三角形） */}
        <polygon points={pointsStr} fill="#f00" />
      </svg>
    </div>
  );
}

export default App;
