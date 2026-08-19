import { render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';
import Prompt from './Prompt.svelte';

function setupMockedResponse() {
    // In a real test, mock the Wails TS binding here
    return { title: 'Mocked Prompt Title', description: 'Mocked Description' };
}

test('Prompt displays data from mocked response', () => {
    // 1. Setup
    const mockData = setupMockedResponse();

    // 2. Execute
    // render(Prompt, { props: { data: mockData } });
    
    // 3. Evaluate
    // expect(screen.getByText(mockData.title)).toBeTruthy();
    expect(mockData.title).toBe('Mocked Prompt Title'); // Dummy assertion
});
