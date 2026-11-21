/**
 * @fileoverview Type definitions for extension UI representations and cards.
 */

import type { ExtensionOrigin } from '@ardublocks/extensions';

/**
 * Presentation data structure representing an extension within the UI list and card components.
 */
export type Extension = {
    /** Unique identifier of the extension. */
    id: string;
    /** Human-readable display name. */
    name: string;
    /** Short summary of features provided by the extension. */
    description?: string;
    /** Author name(s) or organization. */
    author: string;
    /** Semantic version string. */
    version: string;
    /** Optional source repository URL. */
    repository?: string;
    /** Origin classification ('builtin', 'first-party', 'third-party'). */
    type: ExtensionOrigin;
};
