import { useEffect, useRef, useState } from "react";
import "./App.css";
import { GameEngine } from "../game/GameEngine";
import { GameState, KeyState } from "../types/game";

// throttle関数の実装
function throttle<T extends (...args: any[]) => void>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  return function (this: any, ...args: Parameters<T>) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

// ゲーム設定
const gameConfig = {
  width: 5000,
  height: 5000,
  playerSize: 20,
  moveSpeed: 5,
  bulletSpeed: 5,
  bulletSize: 8,
  enemySize: 30,
  obstacles: [
    { x: 1000, y: 1000, width: 200, height: 200 },
    { x: 3000, y: 2000, width: 300, height: 150 },
    { x: 2000, y: 3000, width: 250, height: 250 },
    { x: 4000, y: 4000, width: 200, height: 200 },
    { x: 500, y: 4500, width: 300, height: 300 },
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
 */
function App() {
  const engineRef = useRef<GameEngine>(new GameEngine(gameConfig));
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [gameState, setGameState] = useState<GameState>(
    engineRef.current.getState()
  );
  const [viewport, setViewport] = useState({ width: 800, height: 600 });

  useEffect(() => {
    const engine = engineRef.current;

    // ResizeObserverの設定
    const updateViewport = throttle(() => {
      if (containerRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect();
        // アスペクト比を維持しながらビューポートを更新
        const aspectRatio = 4 / 3; // 800:600のアスペクト比
        let newWidth = width;
        let newHeight = width / aspectRatio;

        if (newHeight > height) {
          newHeight = height;
          newWidth = height * aspectRatio;
        }

        setViewport({
          width: Math.floor(newWidth),
          height: Math.floor(newHeight),
        });
      }
    }, 100); // 100msでthrottle

    const resizeObserver = new ResizeObserver(updateViewport);
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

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

    const handleMouseMove = (e: MouseEvent) => {
      if (svgRef.current) {
        const svg = svgRef.current;
        const rect = svg.getBoundingClientRect();
        const viewBox = svg.viewBox.baseVal;

        // クライアント座標をSVG座標に変換
        const x =
          (e.clientX - rect.left) * (viewBox.width / rect.width) + viewBox.x;
        const y =
          (e.clientY - rect.top) * (viewBox.height / rect.height) + viewBox.y;
        engine.setMousePosition({ x, y });
      }
    };

    const handleClick = () => {
      engine.shoot();
    };

    let frameId: number;
    const gameLoop = () => {
      engine.update();
      setGameState(engine.getState());
      frameId = requestAnimationFrame(gameLoop);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("click", handleClick);
    frameId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("click", handleClick);
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="game-container"
      style={{ width: "100%", height: "100vh" }}
    >
      <svg
        ref={svgRef}
        width={viewport.width}
        height={viewport.height}
        className="game-area"
        viewBox={`${gameState.playerPos.x - viewport.width / 2} ${
          gameState.playerPos.y - viewport.height / 2
        } ${viewport.width} ${viewport.height}`}
      >
        <defs>
          <clipPath id="viewArea">
            <rect
              x={gameState.playerPos.x - viewport.width / 2}
              y={gameState.playerPos.y - viewport.height / 2}
              width={viewport.width}
              height={viewport.height}
            />
          </clipPath>
        </defs>
        <g clipPath="url(#viewArea)">
          {/* 背景 */}
          <rect
            x={0}
            y={0}
            width={gameConfig.width}
            height={gameConfig.height}
            fill="#eee"
          />

          {/* グリッド */}
          {Array.from({ length: Math.ceil(gameConfig.width / 64) }).map(
            (_, i) => (
              <line
                key={`vertical-${i}`}
                x1={i * 64}
                y1={0}
                x2={i * 64}
                y2={gameConfig.height}
                stroke="#ddd"
                strokeWidth="1"
              />
            )
          )}
          {Array.from({ length: Math.ceil(gameConfig.height / 64) }).map(
            (_, i) => (
              <line
                key={`horizontal-${i}`}
                x1={0}
                y1={i * 64}
                x2={gameConfig.width}
                y2={i * 64}
                stroke="#ddd"
                strokeWidth="1"
              />
            )
          )}

          {/* 移動可能範囲の境界線 */}
          <rect
            x={0}
            y={0}
            width={gameConfig.width}
            height={gameConfig.height}
            fill="none"
            stroke="#f00"
            strokeWidth="4"
            strokeDasharray="20,20"
          />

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

          {/* プレイヤー（円形） */}
          <circle
            cx={gameState.playerPos.x}
            cy={gameState.playerPos.y}
            r={gameConfig.playerSize}
            fill="#f00"
          />
          {/* プレイヤーの向きを示す矢印 */}
          <line
            x1={gameState.playerPos.x}
            y1={gameState.playerPos.y}
            x2={
              gameState.playerPos.x +
              Math.cos((gameState.direction * Math.PI) / 180) *
                gameConfig.playerSize *
                1.5
            }
            y2={
              gameState.playerPos.y +
              Math.sin((gameState.direction * Math.PI) / 180) *
                gameConfig.playerSize *
                1.5
            }
            stroke="#fff"
            strokeWidth="3"
          />
        </g>
      </svg>
    </div>
  );
}

export default App;
