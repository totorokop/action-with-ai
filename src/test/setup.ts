import "@testing-library/jest-dom";

// Vitestのグローバル型定義
declare global {
  namespace Vi {
    interface Assertion extends jest.Matchers<void> {}
    interface AsymmetricMatchersContaining extends jest.Matchers<void> {}
  }
}
