import * as Blockly from 'blockly/core';
import { BlockStyle, CategoryStyle, ComponentStyle, FontStyle } from 'node_modules/blockly/core/theme';

const blockStyles: { [key: string]: Partial<BlockStyle> } = {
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

const categoryStyles: { [key: string]: CategoryStyle } = {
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

const componentStyles: ComponentStyle = {
    selectedGlowColour: '#fff200',
    replacementGlowColour: '#fff200'
};

const fontStyle: FontStyle = {
    family: 'Georgia, serif',
    weight: 'bold',
    size: 12
};

export const theme = Blockly.Theme.defineTheme('ardublocks', {
    base: Blockly.Themes.Zelos,
    blockStyles: blockStyles,
    categoryStyles: categoryStyles,
    componentStyles: componentStyles,
    fontStyle: fontStyle,
    startHats: true,
    name: 'ardublocks'
});
