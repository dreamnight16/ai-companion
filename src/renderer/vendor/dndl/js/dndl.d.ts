interface DndlMotion {
  pop(el: Element | null, opts?: KeyframeAnimationOptions): Animation | null;
  press(el: Element | null): Animation | null;
  reduced(): boolean;
}

interface DndlRuntime {
  init(): void;
  toast(message: string, ms?: number): void;
  motion: DndlMotion;
}

declare global {
  interface Window {
    DNDL?: DndlRuntime;
  }
}

export {};
