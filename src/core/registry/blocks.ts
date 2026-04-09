import { ExtensionError, ExtensionErrorCode } from '../extensions/errors';
import { BlockMetadata, ExtensionManifest } from '../extensions/types';
import { LanguageId } from '../languages';
import { validateBlockMetadata } from './validation';

export type ExtensionBlock = {
    extensionId: string;
    blockMetadata: BlockMetadata;
};

export class BlockRegistry {
    private blocksById: Map<ExtensionManifest['id'], BlockMetadata[]> = new Map();
    private blocksByLanguage: Map<LanguageId, BlockMetadata[]> = new Map();
    private static instance: BlockRegistry;

    private constructor() {}

    static getInstance(): BlockRegistry {
        if (!BlockRegistry.instance) {
            BlockRegistry.instance = new BlockRegistry();
        }
        return BlockRegistry.instance;
    }

    register(block: ExtensionBlock): void {
        const { extensionId, blockMetadata } = block;
        validateBlockMetadata(blockMetadata);
        const existingBlocks = this.blocksById.get(extensionId) || [];
        if (existingBlocks.some(existingBlock => existingBlock.type === blockMetadata.type)) {
            throw new ExtensionError(ExtensionErrorCode.DuplicateBlockType);
        }
        this.blocksById.set(extensionId, [...existingBlocks, blockMetadata]);

        blockMetadata.supportedLanguages.forEach(language => {
            const existingLanguageBlocks = this.blocksByLanguage.get(language) || [];
            this.blocksByLanguage.set(language, [...existingLanguageBlocks, blockMetadata]);
        });
    }

    getById(extensionId: string, blockType: string): BlockMetadata[] {
        const blockMetadata = this.blocksById.get(extensionId) || [];
        return blockMetadata.filter(b => b.type === blockType);
    }

    getByLanguage(language: string, blockType: string): BlockMetadata[] {
        const blocks = this.blocksByLanguage.get(language) || [];
        return blocks.filter(b => b.type === blockType);
    }

    hasType(blockType: string): boolean {
        for (const blockMetadataArray of this.blocksById.values()) {
            if (blockMetadataArray.some(metadata => metadata.type === blockType)) {
                return true;
            }
        }
        return false;
    }

    listById(extensionId: string): BlockMetadata[] {
        const blockMetadataArray = this.blocksById.get(extensionId);
        return blockMetadataArray || [];
    }

    listByLanguage(language: string): BlockMetadata[] {
        const blocks: BlockMetadata[] = this.blocksByLanguage.get(language) || [];
        return blocks || [];
    }

    clear(): void {
        this.blocksById.clear();
    }
}
