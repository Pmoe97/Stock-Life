import type { UIToEngine, EngineToUI, EngineBatch, Order } from '../shared/types';

// This file is the proxy between the main UI thread and the engine worker.
// It abstracts away the `postMessage` complexities.

let worker: Worker | null = null;
let onBatch: ((batch: EngineBatch) => void) | null = null;
let onInitialized: (() => void) | null = null;
let onOrderFilled: ((order: any) => void) | null = null;

export function initEngine() {
  if (worker) return;

  // The `?worker` suffix is a Vite-specific feature that bundles the worker
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });

  worker.onmessage = (e: MessageEvent<EngineToUI>) => {
    const { type, payload } = e.data;

    switch (type) {
      case 'INITIALIZED':
        onInitialized?.();
        break;
      case 'BATCH':
        onBatch?.(payload);
        break;
      case 'ORDER_FILLED':
        onOrderFilled?.(payload);
        break;
    }
  };
}

export function sendToEngine(message: UIToEngine) {
  if (!worker) {
    console.error("Engine not initialized. Call initEngine() first.");
    return;
  }
  worker.postMessage(message);
}

// --- Handler setters ---

export function setOnBatch(handler: (batch: EngineBatch) => void) {
  onBatch = handler;
}

export function setOnInitialized(handler: () => void) {
  onInitialized = handler;
}

export function setOnOrderFilled(handler: (order: any) => void) {
  onOrderFilled = handler;
}
