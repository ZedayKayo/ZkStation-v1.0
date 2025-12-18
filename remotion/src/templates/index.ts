import React from 'react';
import { TemplateProps } from '../types';
import { CaptionVisualsTemplate } from './CaptionVisualsTemplate';

/**
 * Template Registry
 * Maps template IDs to their corresponding React components
 */

export interface TemplateDefinition {
    id: string;
    name: string;
    description: string;
    component: React.FC<TemplateProps>;
}

export const TEMPLATES: Record<string, TemplateDefinition> = {
    'caption-visuals-v1': {
        id: 'caption-visuals-v1',
        name: 'Caption + Visuals',
        description: 'Displays captions with synchronized stickers/GIFs as backgrounds',
        component: CaptionVisualsTemplate,
    },
    // Future templates can be added here:
    // 'split-screen-v1': { ... },
    // 'vertical-shorts-v1': { ... },
    // 'podcast-waveform-v1': { ... },
};

/**
 * Get template component by ID
 */
export const getTemplate = (templateId: string): React.FC<TemplateProps> => {
    const template = TEMPLATES[templateId];
    if (!template) {
        console.warn(`Template "${templateId}" not found, using default`);
        return TEMPLATES['caption-visuals-v1'].component;
    }
    return template.component;
};

/**
 * Get all available templates
 */
export const getAllTemplates = (): TemplateDefinition[] => {
    return Object.values(TEMPLATES);
};
