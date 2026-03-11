import React, { useEffect, useState } from 'react';
import MonacoEditor from 'react-monaco-editor';
import './right-panel.css';

type Props = {
    codeRef: React.RefObject<HTMLPreElement | null>;
    onCompile: () => void;
    onUpload: () => void;
    hasBoard?: boolean;
    isCompiled?: boolean;
    isSerialAvailable?: boolean;
};

export default function RightPanel({ codeRef, onCompile, onUpload, hasBoard, isCompiled, isSerialAvailable }: Props) {
    const [codeValue, setCodeValue] = useState('// Generated code will appear here');

    useEffect(() => {
        const el = codeRef.current;
        if (!el) return;
        const observer = new MutationObserver(() => {
            const value = el.textContent || '';
            if (value !== codeValue) {
                setCodeValue(value);
            }
        });
        observer.observe(el, { childList: true, characterData: true, subtree: true });
        return () => observer.disconnect();
    }, [codeRef]);

    return (
        <aside className="right-panel" aria-label="Code and Serial">
            <div className="button-tray">
                <button className="btn small" onClick={onCompile} disabled={!hasBoard}>
                    Compile
                </button>
                <button className="btn small" onClick={onUpload} disabled={!isCompiled}>
                    Upload
                </button>
            </div>

            <div className="panel-section code">
                <div className="section-header">Generated Code</div>
                <div className="code-view" aria-label="Generated code">
                    <pre ref={codeRef} style={{ display: 'none' }} />
                    <MonacoEditor
                        language="cpp"
                        value={codeValue}
                        theme="readOnlyTheme"
                        options={{
                            readOnly: true,
                            minimap: { enabled: false },
                            fontSize: 13,
                            cursorSmoothCaretAnimation: 'on',
                            contextmenu: false
                        }}
                    />
                </div>
            </div>

            <div className="panel-section serial">
                <div className="section-header">Serial Monitor</div>
                <div className="serial-body">
                    {!isSerialAvailable && 
                    <div className="serial-status">
                        <p>Serial not available</p>
                    </div>}
                    <div className="serial-log" aria-label="Serial log" />
                    <div className="serial-input-row">
                        <input className="serial-input" placeholder="Type a command" disabled={!isSerialAvailable} />
                        <button className="btn small" disabled={!isSerialAvailable}>
                            Send
                        </button>
                    </div>
                </div>
            </div>
        </aside>
    );
}
