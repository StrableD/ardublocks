import React, { useEffect, useRef, useState } from 'react';
import './app.css';
import Header from './components/Header';
import Workspace from './components/Workspace';
import RightPanel from './components/RightPanel';
import initGui from './initGui';
import LinkController from '../link/LinkController';

export default function App() {
    const blocklyRef = useRef<HTMLDivElement>(null);
    const codeRef = useRef<HTMLPreElement>(null);
    const [link] = useState(() => new LinkController());
    const [boards, setBoards] = useState<Array<{ port?: string; matching: { name: string; fqbn: string }[] }>>([]);
    const [selectedPort, setSelectedPort] = useState<string | undefined>(undefined);
    const [selectedFqbn, setSelectedFqbn] = useState<string | undefined>(undefined);
    const [lastBuildPath, setLastBuildPath] = useState<string | undefined>(undefined);

    useEffect(() => {
        if (blocklyRef.current && codeRef.current) {
            initGui({ blocklyEl: blocklyRef.current, codeEl: codeRef.current });
        }
    }, []);

    useEffect(() => {
        (async () => {
            await link.init();
            if (link.isReady()) {
                try {
                    const list = await link.listBoards();
                    setBoards(list.map(b => ({ port: b.port, matching: b.matching })));
                } catch (e) {
                    console.warn('Failed to list boards:', e);
                }
            }
        })();
    }, [link]);

    const refreshBoards = async () => {
        if (!link.isReady()) return;
        const list = await link.listBoards();
        setBoards(list.map(b => ({ port: b.port, matching: b.matching })));
    };

    const compile = async () => {
        if (!link.isReady() || !selectedFqbn) return;
        const code = codeRef.current?.textContent || '';
        try {
            const buildPath = await link.compile(code, { fqbn: selectedFqbn });
            setLastBuildPath(buildPath);
        } catch (e) {
            console.error('Compile failed:', e);
        }
    };

    const upload = async () => {
        if (!link.isReady() || !selectedFqbn || !selectedPort || !lastBuildPath) return;
        try {
            await link.upload(lastBuildPath, { fqbn: selectedFqbn, address: selectedPort });
        } catch (e) {
            console.error('Upload failed:', e);
        }
    };

    return (
        <div className="app-root">
            <Header
                boards={boards}
                selectedPort={selectedPort}
                selectedFqbn={selectedFqbn}
                onRefreshBoards={refreshBoards}
                onSelectPort={setSelectedPort}
                onSelectFqbn={setSelectedFqbn}
            />
            <main className="app-main two-column">
                <Workspace blocklyRef={blocklyRef} />
                <RightPanel codeRef={codeRef} onCompile={compile} onUpload={upload} canUpload={!!(selectedPort && selectedFqbn && lastBuildPath)} />
            </main>
        </div>
    );
}
