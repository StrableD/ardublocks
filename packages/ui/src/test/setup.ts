import { vi } from 'vitest';

/**
 * Setup DOM and browser polyfills for JSDOM environment
 */
export function setupTestEnvironment() {
    // Polyfill ResizeObserver
    if (typeof globalThis.ResizeObserver === 'undefined') {
        globalThis.ResizeObserver = class ResizeObserver {
            observe = vi.fn();
            unobserve = vi.fn();
            disconnect = vi.fn();
        };
    }

    // Polyfill matchMedia
    if (typeof window !== 'undefined' && !window.matchMedia) {
        window.matchMedia = vi.fn().mockImplementation((query: string) => ({
            matches: false,
            media: query,
            onchange: null,
            addListener: vi.fn(),
            removeListener: vi.fn(),
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            dispatchEvent: vi.fn()
        }));
    }

    // Polyfill Pointer Capture methods
    if (typeof window !== 'undefined' && window.HTMLElement) {
        if (!window.HTMLElement.prototype.hasPointerCapture) {
            window.HTMLElement.prototype.hasPointerCapture = vi.fn(() => false);
        }
        if (!window.HTMLElement.prototype.setPointerCapture) {
            window.HTMLElement.prototype.setPointerCapture = vi.fn();
        }
        if (!window.HTMLElement.prototype.releasePointerCapture) {
            window.HTMLElement.prototype.releasePointerCapture = vi.fn();
        }
        if (!window.HTMLElement.prototype.scrollIntoView) {
            window.HTMLElement.prototype.scrollIntoView = vi.fn();
        }
    }

    if (typeof window !== 'undefined' && window.HTMLCanvasElement) {
        window.HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
            fillRect: vi.fn(),
            clearRect: vi.fn(),
            getImageData: vi.fn(() => ({ data: new Array(4) })),
            putImageData: vi.fn(),
            createImageData: vi.fn(() => []),
            setTransform: vi.fn(),
            drawImage: vi.fn(),
            save: vi.fn(),
            fillText: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            closePath: vi.fn(),
            stroke: vi.fn(),
            translate: vi.fn(),
            scale: vi.fn(),
            rotate: vi.fn(),
            arc: vi.fn(),
            fill: vi.fn(),
            measureText: vi.fn(() => ({ width: 0 })),
            transform: vi.fn(),
            rect: vi.fn(),
            clip: vi.fn()
        })) as unknown as typeof window.HTMLCanvasElement.prototype.getContext;
    }

    if (typeof window !== 'undefined' && window.Range) {
        if (!window.Range.prototype.getClientRects) {
            window.Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
        }
        if (!window.Range.prototype.getBoundingClientRect) {
            window.Range.prototype.getBoundingClientRect = () =>
                ({
                    bottom: 0,
                    height: 0,
                    left: 0,
                    right: 0,
                    top: 0,
                    width: 0,
                    x: 0,
                    y: 0,
                    toJSON: () => {}
                }) as DOMRect;
        }
    }

    // Mock fetch for relative media URLs in JSDOM
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
        if (typeof input === 'string' && (input.includes('.mp3') || input.includes('media/'))) {
            return Promise.resolve(new Response('', { status: 200 }));
        }
        if (originalFetch) {
            try {
                return originalFetch(input, init);
            } catch {
                return Promise.resolve(new Response('', { status: 200 }));
            }
        }
        return Promise.resolve(new Response('', { status: 200 }));
    });

    // Polyfill Wails runtime
    const listeners = new Map<string, ((...args: unknown[]) => unknown)[]>();
    const win = window as unknown as {
        wails?: {
            Events: {
                On: (event: string, cb: (...args: unknown[]) => unknown) => () => void;
                Once: () => void;
                Emit: (event: string, data: unknown) => void;
                Off: () => void;
            };
        };
        __ARDUBLOCKS_ENV__?: Record<string, string>;
    };
    win.wails = {
        Events: {
            On: vi.fn((event: string, cb: (...args: unknown[]) => unknown) => {
                const list = listeners.get(event) || [];
                list.push(cb);
                listeners.set(event, list);
                return () => {
                    const cur = listeners.get(event) || [];
                    listeners.set(
                        event,
                        cur.filter(l => l !== cb)
                    );
                };
            }),
            Once: vi.fn(),
            Emit: vi.fn((event: string, data: unknown) => {
                listeners.get(event)?.forEach(cb => {
                    cb({ data });
                });
            }),
            Off: vi.fn()
        }
    };

    win.__ARDUBLOCKS_ENV__ = {
        NODE_ENV: 'test',
        BACKEND_API_URL: 'http://localhost:8080'
    };

    return {
        emitWailsEvent: (event: string, data: unknown) => {
            listeners.get(event)?.forEach(cb => {
                cb({ data });
            });
        },
        clearWailsListeners: () => listeners.clear()
    };
}
