export interface Point {
  x: number;
  y: number;
}

export interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Enemy {
  x: number;
  y: number;
  size: number;
  alive: boolean;
}

export interface Bullet {
  x: number;
  y: number;
  direction: number;
  speed: number;
  alive: boolean;
}

export interface KeyState {
  ArrowUp: boolean;
  ArrowDown: boolean;
  ArrowLeft: boolean;
  ArrowRight: boolean;
  w: boolean;
  s: boolean;
  d: boolean;
  a: boolean;
  ",": boolean; // Dvorak ,
  o: boolean; // Dvorak o
  e: boolean; // Dvorak e
}

export interface GameState {
  playerPos: Point;
  direction: number;
  keys: KeyState;
  mousePos: Point;
  bullets: Bullet[];
  enemies: Enemy[];
}

export interface GameConfig {
  width: number;
  height: number;
  playerSize: number;
  moveSpeed: number;
  bulletSpeed: number;
  bulletSize: number;
  enemySize: number;
  obstacles: Obstacle[];
}
