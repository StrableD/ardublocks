import { get } from 'svelte/store';
import { beforeEach, describe, expect, it } from 'vitest';
import { workspaceNode } from './workspaceStore';

describe('workspaceStore Unit Tests', () => {
    beforeEach(() => {
        workspaceNode.set(null);
    });

    it('defaults to null', () => {
        expect(get(workspaceNode)).toBeNull();
    });

    it('sets and clears workspace DOM element', () => {
        const div = document.createElement('div');
        div.id = 'blockly-workspace-container';

        workspaceNode.set(div);
        expect(get(workspaceNode)).toBe(div);
        expect(get(workspaceNode)?.id).toBe('blockly-workspace-container');

        workspaceNode.set(null);
        expect(get(workspaceNode)).toBeNull();
    });

    it('emits updates to active subscribers', () => {
        const history: (HTMLElement | null)[] = [];
        const unsubscribe = workspaceNode.subscribe(node => history.push(node));

        const el1 = document.createElement('div');
        const el2 = document.createElement('section');

        workspaceNode.set(el1);
        workspaceNode.set(el2);
        workspaceNode.set(null);

        unsubscribe();

        expect(history).toEqual([null, el1, el2, null]);
    });
});
