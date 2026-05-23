/**
 * @jest-environment jsdom
 */

import React from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import Palette from '@/platform/frontend/gui/app/components/Palette';

describe('Palette', () => {
    test('renders default categories and search input', () => {
        const container = document.createElement('div');
        document.body.appendChild(container);
        (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
        const root = createRoot(container);

        act(() => {
            root.render(<Palette />);
        });

        expect(container.querySelector('.palette-search input')).not.toBeNull();
        const items = container.querySelectorAll('.palette-item');
        expect(items.length).toBeGreaterThan(0);

        act(() => {
            root.unmount();
        });
        document.body.removeChild(container);
    });
});
