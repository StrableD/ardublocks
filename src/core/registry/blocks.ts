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
     * Registers a {@link ExtensionBlock} in the registry.
     * After the registration is completed the block can be accessed by the extension ID and the block type or by the supported programming language and the block type.
     * @param block The {@link ExtensionBlock} to be registered
     * @throws {@link ExtensionError} 
     * If a block with the same type already exists for the same extension or if the block metadata is invalid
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

    /**
     * Retrieves block metadata by extension ID and block type. 
     * It returns an array of block metadata that matches the given extension ID and block type.
     * @param extensionId The ID of the extension to retrieve blocks for
     * @param blockType The type of blocks to retrieve
     * @returns An array of block metadata that matches the given extension ID and block type
     */
    getById(extensionId: string, blockType: string): BlockMetadata[] {
        const blockMetadata = this.blocksById.get(extensionId) || [];
        return blockMetadata.filter(b => b.type === blockType);
    }

    /**
     * Retrieves block metadata by programming language and block type. 
     * It returns an array of block metadata that matches the given programming language and block type.
     * @param language The programming language to retrieve blocks for
     * @param blockType The type of blocks to retrieve
     * @returns An array of block metadata that matches the given programming language and block type
     */
    getByLanguage(language: string, blockType: string): BlockMetadata[] {
        const blocks = this.blocksByLanguage.get(language) || [];
        return blocks.filter(b => b.type === blockType);
    }

    /**
     * Looks if the registry has a block of the given type. 
     * It checks all registered blocks for all extensions and returns true if at least one block of the given type is found, otherwise it returns false.
     * @param blockType The type of block to check for
     * @returns True if at least one block of the given type is found, otherwise false
     */
    hasType(blockType: string): boolean {
        for (const blockMetadataArray of this.blocksById.values()) {
            if (blockMetadataArray.some(metadata => metadata.type === blockType)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Lists all block metadata for a given extension ID. 
     * It returns an array of block metadata that belongs to the extension with the given ID. 
     * If no blocks are found for the given extension ID, it returns an empty array.
     * @param extensionId The ID of the extension to list blocks for
     * @returns An array of block metadata that belongs to the extension with the given ID, or an empty array if no blocks are found
     */
    listById(extensionId: string): BlockMetadata[] {
        const blockMetadataArray = this.blocksById.get(extensionId);
        return blockMetadataArray || [];
    }

    /**
     * Lists all block metadata for a given programming language. 
     * It returns an array of block metadata that supports the given programming language. 
     * If no blocks are found for the given programming language, it returns an empty array.
     * @param language The programming language to list blocks for
     * @returns An array of block metadata that supports the given programming language, or an empty array if no blocks are found
     */
    listByLanguage(language: string): BlockMetadata[] {
        const blocks: BlockMetadata[] = this.blocksByLanguage.get(language) || [];
        return blocks || [];
    }

    /**
     * Clears all registered blocks from the registry.
     * This method is useful for testing purposes or when the registry needs to be reset to an empty state.
     */
    clear(): void {
        this.blocksById.clear();
        this.blocksByLanguage.clear();
    }
}
