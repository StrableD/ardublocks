import { Names } from '@/platform/frontend/blocks/names';

export const eventToolbox = {
    kind: 'category',
    name: 'Events',
    categorystyle: 'event_category',
    contents: [
        {
            kind: 'block',
            type: Names.Common.Events.SETUP
        },
        {
            kind: 'block',
            type: Names.Common.Events.LOOP
        }
    ]
};
