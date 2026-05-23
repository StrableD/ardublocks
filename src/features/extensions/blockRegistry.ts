import type { ExtensionBlockDescriptor } from './manifest';

/**
 * Registry for contributed block descriptors.
 */
export class BlockRegistry {
    private static instance: BlockRegistry | null = null;
    private blocks = new Map<string, ExtensionBlockDescriptor>();

    private constructor() {}

    static getInstance(): BlockRegistry {
        if (!BlockRegistry.instance) {
            BlockRegistry.instance = new BlockRegistry();
        }
        return BlockRegistry.instance;
    }

    register(block: ExtensionBlockDescriptor): void {
        if (this.blocks.has(block.type)) {
            throw new Error(`Duplicate block type: ${block.type}`);
        }
        this.blocks.set(block.type, block);
    }

    hasId(type: string): boolean {
        return this.blocks.has(type);
    }

    getById(type: string): ExtensionBlockDescriptor | undefined {
        return this.blocks.get(type);
    }

    list(): ExtensionBlockDescriptor[] {
        return Array.from(this.blocks.values());
    }

    clear(): void {
        this.blocks.clear();
    }
}
