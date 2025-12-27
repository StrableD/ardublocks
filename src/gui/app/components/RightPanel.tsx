import React, { useEffect, useRef } from 'react';
import MonacoEditor from 'react-monaco-editor';
import './right-panel.css';

type Props = {
    codeRef: React.RefObject<HTMLPreElement | null>;
    onCompile: () => void;
    onUpload: () => void;
    canUpload?: boolean;
};

export default function RightPanel({ codeRef, onCompile, onUpload, canUpload }: Props) {
    const editorRef = useRef<import('monaco-editor').editor.IStandaloneCodeEditor | null>(null);

    useEffect(() => {
        const el = codeRef.current;
        if (!el) return;
        const observer = new MutationObserver(() => {
            const value = el.textContent || '';
            if (editorRef.current && value !== editorRef.current.getValue()) {
                editorRef.current.setValue(value);
            }
        });
        observer.observe(el, { childList: true, characterData: true, subtree: true });
        return () => observer.disconnect();
    }, [codeRef]);

    return (
        <aside className="right-panel" aria-label="Code and Serial">
            <div className="button-tray">
                <button className="btn small" onClick={onCompile}>
                    Compile
                </button>
                <button className="btn small" onClick={onUpload} disabled={!canUpload}>
                    Upload
                </button>
            </div>

            <div className="panel-section code">
                <div className="section-header">Generated Code</div>
                <div className="code-view" aria-label="Generated code">
                    {/* Hidden sink for initGui to write textContent; Monaco mirrors it via MutationObserver */}
                    <pre ref={codeRef} style={{ display: 'none' }} />
                    <MonacoEditor
                        language="cpp"
                        value={'// Generated code will appear here'}
                        theme="readOnlyTheme"
                        options={{
                            readOnly: true,
                            minimap: { enabled: false },
                            fontSize: 13,
                            cursorSmoothCaretAnimation: 'on',
                            contextmenu: false
                        }}
                        editorDidMount={editor => {
                            editorRef.current = editor;
                        }}
                    />
                </div>
            </div>

            <div className="panel-section serial">
                <div className="section-header">Serial Monitor</div>
                <div className="serial-body">
                    <div className="serial-log" aria-label="Serial log" />
                    <div className="serial-input-row">
                        <input className="serial-input" placeholder="Type a command" />
                        <button className="btn small">Send</button>
                    </div>
                </div>
            </div>
        </aside>
    );
}
