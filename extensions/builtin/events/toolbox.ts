import { EventNames } from './names';

export const eventToolbox = {
    kind: 'category',
    name: 'Events',
    categorystyle: 'event_category',
    contents: [
        {
            kind: 'block',
            type: EventNames.SETUP
        },
        {
            kind: 'block',
            type: EventNames.LOOP
        }
    ]
};
