import React from 'react';
import './header.css';
import { BoardInfo } from '@/contracts/types/ArduinoService';
import { Board } from '@/features';

type Props = {
    devices: Board[];
    boards: BoardInfo[];
    selectedPort?: string;
    selectedFqbn?: string;
    selectedLanguage?: string;
    onRefreshBoards: () => void;
    onSelectPort: (port?: string) => void;
    onSelectFqbn: (fqbn?: string) => void;
    onSelectLanguage: (language?: string) => void;
};

export default function Header({ devices, boards, selectedPort, selectedFqbn, selectedLanguage, onRefreshBoards, onSelectPort, onSelectFqbn, onSelectLanguage }: Props) {
    const deviceOptions = Array.isArray(devices) ? devices : [];
    const boardOptions = Array.isArray(boards) ? boards : [];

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
            <select className="language-select" value={selectedLanguage || ''} onChange={e => onSelectLanguage(e.target.value || undefined)} data-name="language">
                <option value="" disabled hidden>
                    Select Language
                </option>
                <option value="arduino">Arduino</option> {/* TODO: No static language options. Base this on implemented languages and their code generators. */}
            </select>

            <button className="btn small refresh-button" onClick={onRefreshBoards}>
                Refresh Boards
            </button>

            <select className="board-select" value={selectedFqbn || ''} onChange={e => onSelectFqbn(e.target.value || undefined)} data-name="fqbn">
                <option value="" disabled hidden>
                    Select Board
                </option>
                {deviceOptions.map(m => (
                    <option key={m.fqbn} value={m.fqbn}>
                        {m.name}
                    </option>
                ))}
            </select>

            <select
                className="port-select"
                value={selectedPort || ''}
                onChange={e => onSelectPort(e.target.value || undefined)}
                disabled={boardOptions.length === 0 && selectedFqbn === undefined}
                data-name="port"
            >
                <option value="" disabled hidden>
                    Select Port
                </option>
                {boardOptions.map(b => (
                    <option key={b.hardware_id || b.port || 'unknown'} value={b.port}>
                        {b.port || 'Unknown Port'}
                    </option>
                ))}
            </select>
        </header>
    );
}
