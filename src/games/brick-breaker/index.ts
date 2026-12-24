import type { GameSdk } from '../../sdk/gameSdk';
import { BrickBreakerEngine } from './engine';

let active: BrickBreakerEngine | null = null;

export function mount(container: HTMLElement, sdk: GameSdk): void {
  unmount();
  active = new BrickBreakerEngine(container, sdk);
}

export function unmount(): void {
  active?.destroy();
  active = null;
}
