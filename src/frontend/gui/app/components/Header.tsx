import React from 'react';
import './header.css';
import { BoardInfo } from '@/shared/types/ArduinoService';
import { Board } from '@/frontend/link';

type Props = {
    devices: Board[];
    boards: BoardInfo[];
    selectedPort?: string;
    selectedFqbn?: string;
    onRefreshBoards: () => void;
    onSelectPort: (port?: string) => void;
    onSelectFqbn: (fqbn?: string) => void;
};

export default function Header({devices, boards, selectedPort, selectedFqbn, onRefreshBoards, onSelectPort, onSelectFqbn }: Props) {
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
                <select value={selectedFqbn || ''} onChange={e => onSelectFqbn(e.target.value || undefined)} data-name='fqbn'>
                    <option value="" disabled hidden>Select Board</option>
                    {devices.map(m => (
                        <option key={m.fqbn} value={m.fqbn}>
                            {m.name}
                        </option>
                    ))}
                </select>
                <select value={selectedPort || ''} onChange={e => onSelectPort(e.target.value || undefined)} disabled={boards.length === 0 && selectedFqbn === undefined} data-name='port'>
                    <option value="" disabled hidden>Select Port</option>
                    {boards.map(b => (
                        <option key={b.hardware_id || b.port || 'unknown'} value={b.port}>
                            {b.port || 'Unknown Port'}
                        </option>
                    ))}
                </select>
            </div>
        </header>
    );
}
