import React from 'react';
import './workspace.css';

type Props = {
    blocklyRef: React.RefObject<HTMLDivElement | null>;
};

export default function Workspace({ blocklyRef }: Props) {
    return (
        <section className="workspace" aria-label="Blocks workspace">
            <div className="editor-tabs">
                <button className="tab active">Blocks</button>
                <button className="tab" disabled>
                    Assets
                </button>
            </div>
            <div className="editor-area">
                <div id="blocklyDiv" ref={blocklyRef} />
            </div>
        </section>
    );
}
