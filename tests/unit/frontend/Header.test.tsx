/**
 * @jest-environment jsdom
 */

import React from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import Header from '@/platform/frontend/gui/app/components/Header';

describe('Header', () => {
    test('renders devices and emits selection changes', () => {
        (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
        const container = document.createElement('div');
        document.body.appendChild(container);
        const root = createRoot(container);

        const onRefreshBoards = jest.fn();
        const onSelectPort = jest.fn();
        const onSelectFqbn = jest.fn();
        const onSelectLanguage = jest.fn();

        act(() => {
            root.render(
                <Header
                    devices={[{ fqbn: 'arduino:avr:uno', name: 'Arduino Uno' } as any]}
                    boards={[{ port: '/dev/ttyACM0', hardware_id: 'usb-uno' } as any]}
                    selectedPort={undefined}
                    selectedFqbn={undefined}
                    selectedLanguage={undefined}
                    onRefreshBoards={onRefreshBoards}
                    onSelectPort={onSelectPort}
                    onSelectFqbn={onSelectFqbn}
                    onSelectLanguage={onSelectLanguage}
                />
            );
        });

        expect(container.textContent).toContain('ArduBlocks');
        expect(container.textContent).toContain('Arduino Uno');

        const refreshButton = container.querySelector('button.refresh-button') as HTMLButtonElement;
        act(() => refreshButton.click());
        expect(onRefreshBoards).toHaveBeenCalledTimes(1);

        const languageSelect = container.querySelector('select.language-select') as HTMLSelectElement;
        act(() => {
            languageSelect.value = 'arduino';
            languageSelect.dispatchEvent(new Event('change', { bubbles: true }));
        });
        expect(onSelectLanguage).toHaveBeenCalledWith('arduino');

        const boardSelect = container.querySelector('select.board-select') as HTMLSelectElement;
        act(() => {
            boardSelect.value = 'arduino:avr:uno';
            boardSelect.dispatchEvent(new Event('change', { bubbles: true }));
        });
        expect(onSelectFqbn).toHaveBeenCalledWith('arduino:avr:uno');

        const portSelect = container.querySelector('select.port-select') as HTMLSelectElement;
        act(() => {
            portSelect.value = '/dev/ttyACM0';
            portSelect.dispatchEvent(new Event('change', { bubbles: true }));
        });
        expect(onSelectPort).toHaveBeenCalledWith('/dev/ttyACM0');

        act(() => {
            root.unmount();
        });
        document.body.removeChild(container);
    });
});
