/**
 * @fileoverview Blockly visual theme definitions for ArduBlocks, configuring color palettes, category colors, and component styles for light and dark modes based on the Zelos renderer.
 */

import { Theme, Themes } from 'blockly/core';

/**
 * Custom visual styling configuration for blocks organized by functional categories.
 */
const blockStyles: { [key: string]: Partial<Theme.BlockStyle> } = {
    event_blocks: {
        colourPrimary: '#5CB1D6',
        colourSecondary: '#47A8D1',
        colourTertiary: '#2E8EB8',
        hat: 'cap'
    },
    logic_blocks: {
        colourPrimary: '#FFBF00',
        colourSecondary: '#E6AC00',
        colourTertiary: '#CC9900'
    },
    math_blocks: {
        colourPrimary: '#59C059',
        colourSecondary: '#46B946',
        colourTertiary: '#389438'
    },
    loop_blocks: {
        colourPrimary: '#FFAB19',
        colourSecondary: '#EC9C13',
        colourTertiary: '#CF8B17'
    },
    text_blocks: {
        colourPrimary: '#0fBD8C',
        colourSecondary: '#0DA57A',
        colourTertiary: '#0B8E69'
    },
    list_blocks: {
        colourPrimary: '#FF661A',
        colourSecondary: '#FF5500',
        colourTertiary: '#E64D00'
    },
    procedure_blocks: {
        colourPrimary: '#FF6680',
        colourSecondary: '#FF4D6A',
        colourTertiary: '#FF3355'
    },
    variable_block: {
        colourPrimary: '#FF8C1A',
        colourSecondary: '#FF8000',
        colourTertiary: '#DB6E00'
    },
    variable_dynamic_blocks: {
        colourPrimary: '#FF8C1A',
        colourSecondary: '#FF8000',
        colourTertiary: '#DB6E00'
    },
    arduino_block: {
        colourPrimary: '#0670ae',
        colourSecondary: '#05609e',
        colourTertiary: '#04508e'
    }
};

/**
 * Styling configuration for the Blockly toolbox category tree.
 */
const categoryStyles: { [key: string]: Theme.CategoryStyle } = {
    event_category: { colour: '#5CB1D6' },
    list_category: { colour: '#FF661A' },
    logic_category: { colour: '#FFBF00' },
    loop_category: { colour: '#FFAB19' },
    math_category: { colour: '#59C059' },
    procedure_category: { colour: '#FF6680' },
    text_category: { colour: '#0fBD8C' },
    variable_category: { colour: '#FF8C1A' },
    variable_dynamic_category: { colour: '#FF8C1A' },
    arduino_category: { colour: '#0670ae' }
};

/**
 * Styling options for workspace component highlights in light theme.
 */
const componentStyles: Theme.ComponentStyle = {
    selectedGlowColour: '#fff200',
    replacementGlowColour: '#fff200'
};

/**
 * Styling options for workspace background, toolbox, flyout, and scrollbars in dark theme.
 */
const darkComponentStyles: Theme.ComponentStyle = {
    workspaceBackgroundColour: '#1e1e24',
    toolboxBackgroundColour: '#111115',
    toolboxForegroundColour: '#e4e4e7',
    flyoutBackgroundColour: '#111115',
    flyoutForegroundColour: '#e4e4e7',
    flyoutOpacity: 0.8,
    scrollbarColour: '#52525b',
    scrollbarOpacity: 0.4,
    insertionMarkerColour: '#ffffff',
    insertionMarkerOpacity: 0.3,
    selectedGlowColour: '#fff200',
    replacementGlowColour: '#fff200'
};

/**
 * Default typography settings for block text labels.
 */
const fontStyle: Theme.FontStyle = {
    family: 'Georgia, serif',
    weight: 'bold',
    size: 12
};

/**
 * Light theme definition for the ArduBlocks Blockly workspace based on Zelos.
 */
export const lightTheme = Theme.defineTheme('ardublocks-light', {
    base: Themes.Zelos,
    blockStyles: blockStyles,
    categoryStyles: categoryStyles,
    componentStyles: componentStyles,
    fontStyle: fontStyle,
    startHats: true,
    name: 'ardublocks-light'
});

/**
 * Dark theme definition for the ArduBlocks Blockly workspace based on Zelos.
 */
export const darkTheme = Theme.defineTheme('ardublocks-dark', {
    base: Themes.Zelos,
    blockStyles: blockStyles,
    categoryStyles: categoryStyles,
    componentStyles: darkComponentStyles,
    fontStyle: fontStyle,
    startHats: true,
    name: 'ardublocks-dark'
});

/**
 * Default fallback theme for the workspace.
 */
export const theme = lightTheme;

