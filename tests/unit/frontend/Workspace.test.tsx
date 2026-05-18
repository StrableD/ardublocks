/**
 * @jest-environment jsdom
 */

import React from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import Workspace from '@/platform/frontend/gui/app/components/Workspace';

describe('Workspace', () => {
    test('renders tabs and blockly div', () => {
        const container = document.createElement('div');
        document.body.appendChild(container);
        (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
        const root = createRoot(container);

        const ref = React.createRef<HTMLDivElement>();
        act(() => {
            root.render(<Workspace blocklyRef={ref} />);
        });

        expect(container.querySelector('.editor-tabs')).not.toBeNull();
        expect(container.querySelector('#blocklyDiv')).not.toBeNull();

        act(() => {
            root.unmount();
        });
        document.body.removeChild(container);
    });
});
