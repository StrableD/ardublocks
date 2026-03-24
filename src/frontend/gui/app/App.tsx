import React, { useEffect, useRef, useState } from 'react';
import './app.css';
import Header from './components/Header';
import Workspace from './components/Workspace';
import RightPanel from './components/RightPanel';
import { Board, createArduinoServiceClient } from '@/frontend/link';
import type { ArduinoServiceClient } from '@/frontend/link/ArduinoServiceClient';
import { BoardInfo } from '@/shared/types/ArduinoService';
import DeviceRegistry from '@/frontend/devices/common/DeviceRegistry';
import { BlockGui } from '@/frontend/blocks';
import Prompt from './components/Prompt';

const savedInfoKey = 'ardublocksSavedInfo';

/**
 * Report an error to the backend for logging and analysis.
 * This helps track frontend-side errors that may not be visible on the backend.
 */
async function reportErrorToBackend(message: string, stack?: string, correlationId?: string) {
    try {
        const response = await fetch(`${window.__BACKEND_URL__}/api/errors`, {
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
        // Silently fail if error reporting fails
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
    const [link, setLink] = useState<ArduinoServiceClient | null>(null);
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
            console.log('loaded device' + deviceRegistry.getCurrentDevice());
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
        const loadData = async () => {
            const savedInfo = window.localStorage.getItem(savedInfoKey);
            if (savedInfo) {
                try {
                    const { fqbn, port, language } = JSON.parse(savedInfo);
                    await selectFqbn(fqbn);
                    await selectPort(port);
                    selectLanguage(language);
                } catch (e) {
                    console.warn('Failed to parse saved info:', e);
                }
            }
            console.log('reinstated saved info');
        };
        const initialize = () => {
            if (blocklyRef.current && codeRef.current) {
                guiInstance.current = BlockGui.init(blocklyRef.current, codeRef.current, { promptCallback: Prompt, language: selectedLanguage });
                console.log('initialized GUI');
            }
        };
        loadData()
            .then(initialize)
            .catch(e => {
                console.warn('Failed to load data or initialize GUI:', e);
            });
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

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const svc = await createArduinoServiceClient();
                await svc.init();
                if (cancelled) return;
                setLink(svc);
                const ready = await svc.isReady();
                setLinkReady(ready);
                if (ready) {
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
            } catch (e) {
                console.warn('Failed to initialize Arduino service:', e);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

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
            console.log('Compile succeeded');
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : String(e);
            const requestId = extractRequestId(e) || link.getLastRequestId();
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
            console.log('Upload succeeded');
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : String(e);
            const requestId = extractRequestId(e) || link.getLastRequestId();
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
                const savedInfo = window.localStorage.getItem(savedInfoKey) || '{}';
                const info = JSON.parse(savedInfo);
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
