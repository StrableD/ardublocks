import React, { useEffect, useRef, useState } from 'react';
import './app.css';
import Header from './components/Header';
import Workspace from './components/Workspace';
import RightPanel from './components/RightPanel';
import { BoardInfo } from '@/contracts/types/ArduinoService';
import DeviceRegistry from '@/features/devices/frontend/DeviceRegistry';
import { BlockGui } from '@/platform/frontend/blockGui';
import Prompt from './components/Prompt';
import { Board } from '@/features';
import { createRuntimes } from '@/features/link/frontend';
import { ArduinoRuntime } from '@/features/arduino-cli/frontend';

const savedInfoKey = 'ardublocksSavedInfo';
const backendProbeAttempts = 30;
const backendProbeDelayMs = 500;

function readSavedInfo(): { fqbn?: string; port?: string; language?: string } {
    const raw = window.localStorage.getItem(savedInfoKey);
    if (!raw || raw.trim().length === 0) {
        return {};
    }

    try {
        return JSON.parse(raw) as { fqbn?: string; port?: string; language?: string };
    } catch (error) {
        console.warn('Ignoring invalid saved info in localStorage:', error);
        window.localStorage.removeItem(savedInfoKey);
        return {};
    }
}

async function sleep(milliseconds: number) {
    return await new Promise<void>(resolve => setTimeout(resolve, milliseconds));
}

async function waitForBackend(clients: { device: { list: () => Promise<unknown[]> }; extension: { list: () => Promise<unknown[]> } }) {
    let lastError: unknown;

    for (let attempt = 0; attempt < backendProbeAttempts; attempt++) {
        try {
            await Promise.all([clients.device.list(), clients.extension.list()]);
            return;
        } catch (error) {
            lastError = error;
            await sleep(backendProbeDelayMs);
        }
    }

    throw lastError instanceof Error ? lastError : new Error('Backend did not become ready in time');
}

async function waitForArduinoReady(checkReady: () => Promise<boolean>) {
    for (let attempt = 0; attempt < backendProbeAttempts; attempt++) {
        try {
            if (await checkReady()) {
                return;
            }
        } catch {
            // Keep retrying until the backend is ready.
        }

        await sleep(backendProbeDelayMs);
    }

    throw new Error('Arduino backend did not become ready in time');
}

/**
 * Report an error to the backend for logging and analysis.
 * This helps track frontend-side errors that may not be visible on the backend.
 */
async function reportErrorToBackend(message: string, stack?: string, correlationId?: string) {
    try {
        const backendUrl = window.__BACKEND_URL__ || 'http://localhost:3001';
        const response = await fetch(`${backendUrl}/api/errors`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                message,
                stack,
                correlationId,
                timestamp: Date.now(),
            }),
        });
        return response.ok;
    } catch {
        return false;
    }
}

function extractRequestId(error: unknown): string | undefined {
    if (error && typeof error === 'object' && 'requestId' in error) {
        const maybeRequestId = (error as { requestId?: unknown }).requestId;
        if (typeof maybeRequestId === 'string') {
            return maybeRequestId;
        }
    }
    return undefined;
}

export default function App() {
    const blocklyRef = useRef<HTMLDivElement>(null);
    const codeRef = useRef<HTMLPreElement>(null);
    const guiInstance = useRef<BlockGui | null>(null);
    const serialConsoleRef = useRef<HTMLDivElement>(null);
    const [link, setLink] = useState<ArduinoClient | null>(null);
    const [linkReady, setLinkReady] = useState(false);
    const [boards, setBoards] = useState<Array<BoardInfo>>([]);
    const [devices, setDevices] = useState<Array<Board>>([]);
    const [selectedPort, setSelectedPort] = useState<string | undefined>(undefined);
    const [selectedFqbn, setSelectedFqbn] = useState<string | undefined>(undefined);
    const [selectedLanguage, setSelectedLanguage] = useState<string | undefined>(undefined);
    const [lastBuildPath, setLastBuildPath] = useState<string | undefined>(undefined);
    const [serialOpen, setSerialOpen] = useState(false);

    const writeData = (data: string) => {
        if (serialConsoleRef.current) {
            const serialLogContainer = serialConsoleRef.current.parentElement;
            const shouldAutoScroll = serialLogContainer ? serialLogContainer.scrollHeight - serialLogContainer.scrollTop - serialLogContainer.clientHeight < 16 : true;
            serialConsoleRef.current.innerText += data;
            if (serialLogContainer && shouldAutoScroll) {
                serialLogContainer.scrollTop = serialLogContainer.scrollHeight;
            }
            console.log('Serial data received:', data);
        }
    };

    const sendSerial = async (data: string) => {
        if (!link || !linkReady) return;
        try {
            await link.sendSerial(data);
            console.log('Sent serial data:', data);
        } catch (e) {
            console.warn('Failed to send serial data:', e);
        }
    };

    const selectFqbn = async (fqbn?: string) => {
        if (!link || !linkReady) return;
        setSelectedFqbn(fqbn);
        if (fqbn) {
            const deviceRegistry = DeviceRegistry.getInstance();
            try {
                deviceRegistry.setCurrentDevice(fqbn);
            } catch (error) {
                console.warn(`Failed to load device for ${fqbn}:`, error);
            }
            console.log('loaded device' + deviceRegistry.peekCurrentDevice());
        }
    };

    const selectPort = async (port?: string) => {
        if (!link || !linkReady) return;
        setSelectedPort(port);
        if (await link.isSerialOpen()) {
            await link.closeSerial();
        }
        if (port) {
            await link.openSerial(
                data => {
                    writeData(data);
                },
                { serialPort: port }
            );
            setSerialOpen((await link.isSerialOpen()) || false);
        } else {
            setSerialOpen(false);
        }
    };

    const selectLanguage = (language?: string) => {
        setSelectedLanguage(language);
        if (guiInstance.current) {
            guiInstance.current.changeLanguage(language || '');
        }
    };

    useEffect(() => {
        let cancelled = false;

        const initialize = async () => {
            if (blocklyRef.current && codeRef.current) {
                const clients = await createClients();
                await waitForBackend(clients);

                const svc = clients.arduino;
                await svc.init();
                if (!cancelled) {
                    setLink(svc);
                    setLinkReady(true);
                }

                const deviceDefinitions = await clients.device.list();
                DeviceRegistry.getInstance().loadDevices(deviceDefinitions);

                const { fqbn, port, language } = readSavedInfo();
                if (fqbn) {
                    try {
                        DeviceRegistry.getInstance().setCurrentDevice(fqbn);
                        setSelectedFqbn(fqbn);
                    } catch (error) {
                        console.warn(`Failed to restore saved device ${fqbn}:`, error);
                    }
                }

                if (port) {
                    try {
                        if (await svc.isSerialOpen()) {
                            await svc.closeSerial();
                        }
                        await svc.openSerial(() => undefined, { serialPort: port });
                        setSelectedPort(port);
                        setSerialOpen((await svc.isSerialOpen()) || false);
                    } catch (error) {
                        console.warn(`Failed to restore saved serial port ${port}:`, error);
                    }
                }

                setSelectedLanguage(language);

                guiInstance.current = await BlockGui.init(blocklyRef.current, codeRef.current, {
                    promptCallback: Prompt,
                    language,
                    clients
                });
                console.log('initialized GUI');

                void waitForArduinoReady(() => svc.isReady()).catch(error => {
                    console.warn('Arduino backend did not become ready in time, continuing without blocking GUI:', error);
                });

                try {
                    const list = await svc.listBoards();
                    if (!cancelled) setBoards(list);
                } catch (e) {
                    console.warn('Failed to list boards:', e);
                }
                try {
                    const list = await svc.listInstalledDevices();
                    if (!cancelled) setDevices(list);
                } catch (e) {
                    console.warn('Failed to list devices:', e);
                }
            }
        };

        initialize().catch(e => {
            console.warn('Failed to load data or initialize GUI:', e);
        });

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            if (!link || !linkReady) return;
            try {
                const open = await link.isSerialOpen();
                if (!cancelled) setSerialOpen(open);
            } catch (e) {
                console.warn('Failed to check serial status:', e);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [link, linkReady]);

    const refreshBoards = async () => {
        if (!link || !linkReady) return;
        const list = await link.listBoards();
        setBoards(list);
    };

    const compile = async () => {
        if (!link || !linkReady || !selectedFqbn) return;
        const code = codeRef.current?.textContent || '';
        try {
            const buildPath = await link.compileCode(code, { fqbn: selectedFqbn });
            setLastBuildPath(buildPath);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : String(e);
            const requestId = extractRequestId(e);
            console.error('Compile failed:', errorMessage);
            // Report error to backend for debugging
            await reportErrorToBackend(
                `Compile failed: ${errorMessage}`,
                e instanceof Error ? e.stack : undefined,
                requestId
            );
            // TODO: Show error alert to user
        }
    };

    const upload = async () => {
        if (!link || !linkReady || !selectedFqbn || !selectedPort || !lastBuildPath) return;
        try {
            await link.uploadCode(lastBuildPath, { fqbn: selectedFqbn, address: selectedPort });
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : String(e);
            const requestId = extractRequestId(e);
            console.error('Upload failed:', errorMessage);
            // Report error to backend for debugging
            await reportErrorToBackend(
                `Upload failed: ${errorMessage}`,
                e instanceof Error ? e.stack : undefined,
                requestId
            );
            // TODO: Show error alert to user
        }
    };

    useEffect(() => {
        const handleStorageChange = (event: Event) => {
            if (event.target instanceof HTMLSelectElement) {
                const info = readSavedInfo();
                switch (event.target.dataset.name) {
                    case 'fqbn':
                        info.fqbn = event.target.value || undefined;
                        window.localStorage.setItem(savedInfoKey, JSON.stringify(info));
                        break;
                    case 'port':
                        info.port = event.target.value || undefined;
                        window.localStorage.setItem(savedInfoKey, JSON.stringify(info));
                        break;
                    case 'language':
                        info.language = event.target.value || undefined;
                        window.localStorage.setItem(savedInfoKey, JSON.stringify(info));
                        break;
                }
            }
        };

        window.addEventListener('input', handleStorageChange);
        return () => {
            window.removeEventListener('input', handleStorageChange);
        };
    }, []);

    return (
        <div className="app-root">
            <Header
                boards={boards}
                devices={devices}
                selectedPort={selectedPort}
                selectedFqbn={selectedFqbn}
                selectedLanguage={selectedLanguage}
                onRefreshBoards={refreshBoards}
                onSelectPort={selectPort}
                onSelectFqbn={selectFqbn}
                onSelectLanguage={selectLanguage}
            />
            <main className="app-main two-column">
                <Workspace blocklyRef={blocklyRef} />
                <RightPanel
                    codeRef={codeRef}
                    onCompile={compile}
                    onUpload={upload}
                    hasBoard={!!selectedFqbn}
                    isCompiled={!!(lastBuildPath && selectedPort)}
                    serialConsole={serialConsoleRef}
                    isSerialAvailable={serialOpen}
                    sendSerialData={sendSerial}
                />
            </main>
        </div>
    );
}
