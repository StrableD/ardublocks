import type { FrontendExtension, FrontendExtensionContribution } from './types';

/**
 * Loader for frontend extension contributions.
 */
export function loadExtensions(extensions: FrontendExtension[]): FrontendExtensionContribution {
    return extensions.reduce<FrontendExtensionContribution>((result, extension) => {
        result.blockDefinitions = {
            ...(result.blockDefinitions ?? {}),
            ...(extension.contribution.blockDefinitions ?? {})
        };
        result.toolboxCategories = [
            ...(result.toolboxCategories ?? []),
            ...(extension.contribution.toolboxCategories ?? [])
        ];
        result.generatorHandlers = {
            ...(result.generatorHandlers ?? {}),
            ...(extension.contribution.generatorHandlers ?? {})
        };
        return result;
    }, {});
}