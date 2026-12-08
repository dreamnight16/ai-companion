/**
 * DNDL 3.0 runtime is loaded from vendor/dndl3/js/dndl.js as a deferred classic script.
 * Keep the surface minimal: product code only relies on motion and init.
 */
interface DndlMotionApi {
  press(el: Element | null): Animation | null;
}

interface DndlApi {
  motion: DndlMotionApi;
  init(): void;
}

interface Window {
  DNDL?: DndlApi;
}
