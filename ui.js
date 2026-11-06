// for the panel on the right
// click card to call onAdd(item)

import { CATALOG, CATEGORIES } from "./catalog.js";
import { getThumbnail } from './thumbnails.js';

export function initCatalogUI(onAdd){
    const grid = document.getElementById('catalog-grid');
    const chipBar = document.getElementById('category-chips');
    const search = document.getElementById('catalog-search');
    const emptyMessage = document.getElementById('catalog-empty');
    

    let activeCategory = 'All';
    let query = '';

    // category chips i.e the categorty buttons
    CATEGORIES.forEach((name) => {
        const chip = document.createElement('button');
        let className = 'chip';
        if (name === activeCategory){
            className += ' active'; 
        }
        chip.className = className;
        chip.textContent = name;

        chip.addEventListener('click', () => {
            activeCategory = name;
            chipBar.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
            renderCards();    
        });
        chipBar.appendChild(chip);
    });

    // search box
    search.addEventListener('input', () => {
        query = search.value.trim().toLowerCase();
        renderCards();
    });

    function renderCards(){
        grid.innerHTML = '';

        const matches = CATALOG.filter((item) => (activeCategory === 'All' || item.category === activeCategory) &&
            item.name.toLowerCase().includes(query));
        emptyMessage.classList.toggle('hidden', matches.length > 0);

        matches.forEach((item) => {
            const card = document.createElement('button');
            card.className = 'card';
            card.title = 'Add ' + item.name + ' to the room';
 
            const img = document.createElement('img');
            img.className = 'thumb loading';
            img.alt = item.name;
 
            const name = document.createElement('strong');
            name.textContent = item.name;
 
            const dims = document.createElement('small');
            dims.textContent = item.dims;
 
            card.append(img, name, dims);
            card.addEventListener('click', () => onAdd(item));
            grid.appendChild(card);

            // thmbnl render in back

            getThumbnail(item).then((url) => {
                img.src = url;
                img.classList.remove('loading');
            })
            .catch(() => {
                img.classList.remove('loading');
            });
        });
    }

    renderCards();

    //tabs
    const tabs = document.querySelectorAll('.tab');
    const panels = document.querySelectorAll('.tab-panel');
 
    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            tabs.forEach((t) => t.classList.toggle('active', t === tab));
            panels.forEach((panel) =>
                panel.classList.toggle(
                    'hidden',
                    panel.id !== 'tab-' + tab.dataset.tab
                )
            );
        });
    });
}