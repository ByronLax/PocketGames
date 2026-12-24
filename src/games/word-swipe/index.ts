import type { GameSdk } from '../../sdk/gameSdk';
import { WordSwipeEngine } from './engine';

let active: WordSwipeEngine | null = null;

export function mount(container: HTMLElement, sdk: GameSdk): void {
  unmount();
  active = new WordSwipeEngine(container, sdk);
}

export function unmount(): void {
  active?.destroy();
  active = null;
}
