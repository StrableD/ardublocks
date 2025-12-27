import React from 'react';
import './header.css';

type BoardEntry = { port?: string; matching: { name: string; fqbn: string }[] };
type Props = {
    boards: BoardEntry[];
    selectedPort?: string;
    selectedFqbn?: string;
    onRefreshBoards: () => void;
    onSelectPort: (port?: string) => void;
    onSelectFqbn: (fqbn?: string) => void;
};

export default function Header({ boards, selectedPort, selectedFqbn, onRefreshBoards, onSelectPort, onSelectFqbn }: Props) {
    return (
        <header className="app-header">
            <div className="brand">ArduBlocks</div>
            <div className="project">
                <input className="project-title" placeholder="Untitled Project" />
                <div className="project-actions">
                    <button className="btn small">File</button>
                    <button className="btn small">Edit</button>
                    <button className="btn small">Save</button>
                </div>
            </div>
            <div className="device-select">
                <button className="btn small" onClick={onRefreshBoards}>
                    Refresh Boards
                </button>
                <select value={selectedPort || ''} onChange={e => onSelectPort(e.target.value || undefined)}>
                    <option value="">Select Port</option>
                    {boards.map(b => (
                        <option key={b.port || 'unknown'} value={b.port}>
                            {b.port || 'Unknown Port'}
                        </option>
                    ))}
                </select>
                <select value={selectedFqbn || ''} onChange={e => onSelectFqbn(e.target.value || undefined)}>
                    <option value="">Board Type</option>
                    {(boards.find(b => b.port === selectedPort)?.matching || []).map(m => (
                        <option key={m.fqbn} value={m.fqbn}>
                            {m.name}
                        </option>
                    ))}
                </select>
            </div>
        </header>
    );
}
