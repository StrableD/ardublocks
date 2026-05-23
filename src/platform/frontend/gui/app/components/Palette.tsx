import React from 'react';

const DEFAULT_CATEGORIES = ['Motion', 'Looks', 'Sound', 'Events', 'Control', 'Sensing', 'Operators', 'Variables', 'My Blocks'];

export default function Palette({ categories = DEFAULT_CATEGORIES }: { categories?: string[] }) {
    return (
        <aside className="palette" aria-label="Blocks Palette">
            <div className="palette-search">
                <input placeholder="Search blocks" />
            </div>
            <nav className="palette-categories">
                {categories.map(cat => (
                    <button key={cat} className="palette-item">
                        {cat}
                    </button>
                ))}
            </nav>
        </aside>
    );
}
