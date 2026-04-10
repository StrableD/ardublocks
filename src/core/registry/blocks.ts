import { ExtensionError, ExtensionErrorCode } from '../extensions/errors';
import { BlockMetadata, ExtensionManifest } from '../extensions/types';
import { LanguageId } from '../languages';
import { validateBlockMetadata } from './validation';

/**
 * Defines the structure of an extension block, which includes the ID of the extension it belongs to and the block metadata.
 * This structure is used to register blocks in the BlockRegistry and to associate them with their respective extensions.
 */
export type ExtensionBlock = {
    extensionId: string;
    blockMetadata: BlockMetadata;
};

/**
 * The BlockRegistry class is a singleton that manages the registration and retrieval of block metadata for extensions.
 * It maintains two maps: one for blocks by extension ID and another for blocks by programming language.
 * The registry provides methods to register new blocks, retrieve blocks by extension ID or programming language, check for the existence of block types, and list all blocks for a given extension or programming language.
 * This class is used internally by the extension system to manage the blocks defined in the extension manifests and to provide access to them when needed.
 * It also ensures that there are no duplicate block types registered for the same extension and that blocks are properly categorized by their supported programming languages.
 */
export class BlockRegistry {
    private blocksById: Map<ExtensionManifest['id'], BlockMetadata[]> = new Map();
    private blocksByLanguage: Map<LanguageId, BlockMetadata[]> = new Map();
    private static instance: BlockRegistry;

    private constructor() {}

    /**
     * Gets the singleton instance of the BlockRegistry. If the instance does not exist, it creates a new one.
     * @returns The singleton instance of the BlockRegistry
     */
    static getInstance(): BlockRegistry {
        if (!BlockRegistry.instance) {
            BlockRegistry.instance = new BlockRegistry();
        }
        return BlockRegistry.instance;
    }

    /**
     * 
     */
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
