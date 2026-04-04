import { Registry } from './index';
import { ExtensionError, ExtensionErrorCode } from '../extensions/errors';
import { BlockMetadata } from '../extensions/types';
import { validateBlockMetadata } from './validation';

export class BlockRegistry implements Registry<BlockMetadata> {
    private blocks: Map<string, BlockMetadata> = new Map();
    private static instance: BlockRegistry;

    private constructor() {}

    static getInstance(): BlockRegistry {
        if (!BlockRegistry.instance) {
            BlockRegistry.instance = new BlockRegistry();
        }
        return BlockRegistry.instance;
    }

    register(block: BlockMetadata): void {
        if (this.blocks.has(block.type)) {
            throw new ExtensionError(ExtensionErrorCode.DuplicateBlockType);
        }
        validateBlockMetadata(block);
        this.blocks.set(block.type, block);
    }

    get(type: string): BlockMetadata | undefined {
        return this.blocks.get(type);
    }

    getByLanguage(language: string): BlockMetadata[] {
        return Array.from(this.blocks.values()).filter(block => block.supportedLanguages.includes(language));
    }

    has(type: string): boolean {
        return this.blocks.has(type);
    }

    list(): BlockMetadata[] {
        return Array.from(this.blocks.values());
    }

    clear(): void {
        this.blocks.clear();
    }
}
