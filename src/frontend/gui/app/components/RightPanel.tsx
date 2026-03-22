import React, { useEffect, useRef, useState } from 'react';
import MonacoEditor from 'react-monaco-editor';
import './right-panel.css';

type Props = {
    codeRef: React.RefObject<HTMLPreElement | null>;
    onCompile: () => void;
    onUpload: () => void;
    hasBoard?: boolean;
    isCompiled?: boolean;
    serialConsole: React.RefObject<HTMLDivElement | null>;
    isSerialAvailable?: boolean;
    sendSerialData: (data: string) => void;
};

export default function RightPanel({ codeRef, onCompile, onUpload, hasBoard, isCompiled, serialConsole, isSerialAvailable, sendSerialData }: Props) {
    const [codeValue, setCodeValue] = useState('// Generated code will appear here');
    const serialFormRef = useRef<HTMLFormElement | null>(null);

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

    const sendSerial = (data: FormData) => {
        const input = data.get('serialInput') as string | null;
        if (input && serialConsole.current) {
            const serialLogContainer = serialConsole.current.parentElement;
            const shouldAutoScroll = serialLogContainer
                ? serialLogContainer.scrollHeight - serialLogContainer.scrollTop - serialLogContainer.clientHeight < 16
                : true;
            sendSerialData(input);
            if (serialConsole.current.innerText && !serialConsole.current.innerText.endsWith('\n')) {
                serialConsole.current.innerText += '\n';
            }
            serialConsole.current.innerText += `> ${input}\n`;
            if (serialLogContainer && shouldAutoScroll) {
                serialLogContainer.scrollTop = serialLogContainer.scrollHeight;
            }
            serialFormRef.current?.reset();
        }
    }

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
                    <div className="serial-log" aria-label="Serial log">
                        <div className="serial-log-content" ref={serialConsole} />
                    </div>
                    <form className="serial-input-row" action={sendSerial} ref={serialFormRef}>
                        <input className="serial-input" placeholder="Type a command" disabled={!isSerialAvailable} name="serialInput" />
                        <button className="btn small" disabled={!isSerialAvailable} type="submit">
                            Send
                        </button>
                    </form>
                </div>
            </div>
        </aside>
    );
}
