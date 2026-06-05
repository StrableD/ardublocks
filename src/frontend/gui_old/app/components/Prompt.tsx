import React, { useEffect, useRef, useState } from 'react';
import { Root, createRoot } from 'react-dom/client';
import './prompt.css';

type PromptCallback = (result: string | null) => void;

type PromptRequest = {
    message: string;
    defaultValue: string;
    callback: PromptCallback;
};

let promptRoot: Root | null = null;
let promptHost: HTMLDivElement | null = null;
let activeRequest: PromptRequest | null = null;
const queue: PromptRequest[] = [];

function ensurePromptRoot(): Root {
    if (!promptHost) {
        promptHost = document.createElement('div');
        promptHost.id = 'blockly-prompt-root';
        document.body.appendChild(promptHost);
    }
    if (!promptRoot) {
        promptRoot = createRoot(promptHost);
    }
    return promptRoot;
}

function PromptModal(props: { request: PromptRequest | null; onResolve: PromptCallback }) {
    const { request, onResolve } = props;
    const [value, setValue] = useState(request?.defaultValue ?? '');
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!request) return;
        setValue(request.defaultValue);
    }, [request]);

    useEffect(() => {
        if (!request) return;
        
        const frame = requestAnimationFrame(() => {
            const input = inputRef.current;
            if (!input) return;
            input.focus();
            input.select();
        });

        return () => cancelAnimationFrame(frame);
    }, [request]);

    if (!request) {
        return null;
    }

    return (
        <div className="prompt-overlay" role="presentation" onClick={() => onResolve(null)}>
            <div className="prompt-dialog" role="dialog" aria-modal="true" aria-label="Blockly prompt" onClick={event => event.stopPropagation()}>
                <p className="prompt-message">{request.message}</p>
                <input
                    ref={inputRef}
                    className="prompt-input"
                    type="text"
                    value={value}
                    onChange={event => setValue(event.target.value)}
                    onKeyDown={event => {
                        if (event.key === 'Enter') {
                            onResolve(value);
                        }
                        if (event.key === 'Escape') {
                            onResolve(null);
                        }
                    }}
                />
                <div className="prompt-actions">
                    <button type="button" className="prompt-button" onClick={() => onResolve(null)}>
                        Cancel
                    </button>
                    <button type="button" className="prompt-button prompt-button-primary" onClick={() => onResolve(value)}>
                        OK
                    </button>
                </div>
            </div>
        </div>
    );
}

function renderPrompt(request: PromptRequest | null, onResolve: PromptCallback) {
    const root = ensurePromptRoot();
    root.render(<PromptModal request={request} onResolve={onResolve} />);
}

function resolveActiveRequest(result: string | null) {
    const completed = activeRequest;
    if (!completed) return;

    activeRequest = null;
    try {
        setTimeout(() => completed.callback(result), 0);
    } finally {
        if (!activeRequest && queue.length > 0) {
            activeRequest = queue.shift() ?? null;
        }
        renderPrompt(activeRequest, resolveActiveRequest);
    }
}

export default function Prompt(message: string, defaultValue: string, callback: PromptCallback) {
    queue.push({ message, defaultValue, callback });
    if (!activeRequest) {
        activeRequest = queue.shift() ?? null;
    }
    renderPrompt(activeRequest, resolveActiveRequest);
}