import React, { useEffect, useRef } from 'react';
import './app.css';
import initGui from './initGui';

export default function App() {
  const blocklyRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    if (blocklyRef.current && codeRef.current) {
      initGui({ blocklyEl: blocklyRef.current, codeEl: codeRef.current });
    }
  }, []);

  return (
    <div className="layout">
      <div id="blocklyDiv" ref={blocklyRef} />
      <pre id="generatedCode">
        <code ref={codeRef} />
      </pre>
    </div>
  );
}
