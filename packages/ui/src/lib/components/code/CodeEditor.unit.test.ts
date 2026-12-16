import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import CodeEditor from './CodeEditor.svelte';

describe('CodeEditor.svelte Component', () => {
    it('renders editor container without crashing', () => {
        const { container } = render(CodeEditor, {
            props: {
                language: 'cpp',
                code: 'void setup() {\n  pinMode(13, OUTPUT);\n}\nvoid loop() {\n  digitalWrite(13, HIGH);\n}'
            }
        });

        expect(container.querySelector('.editor-wrapper')).toBeTruthy();
    });

    it('handles empty code string by rendering exactly one empty line (with number 1)', () => {
        const { container } = render(CodeEditor, {
            props: {
                language: 'cpp',
                code: ''
            }
        });

        expect(container.querySelector('.editor-wrapper')).toBeTruthy();

        // In CodeMirror 6, the gutter elements contain the line numbers.
        // We expect exactly one line number, which should be '1'.
        // And we expect exactly one `.cm-line`.
        const lineNumbers = container.querySelectorAll('.cm-gutterElement');
        const hasLine1 = Array.from(lineNumbers).some(el => el.textContent === '1');
        expect(hasLine1).toBe(true);

        const lines = container.querySelectorAll('.cm-line');
        expect(lines.length).toBe(1);
        expect(lines[0].textContent).toBe('');
    });
});
