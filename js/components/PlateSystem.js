import HSLAColor from '../utils/HSLAColor.js';

export default class PlateSystem {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        if (!this.container) return;

        this.colorCard = options.colorCard || null;

        // Data Structure
        this.plates = [
            { id: 'plate-1', name: 'Palette 1', colors: [], harmonies: [] },
            { id: 'plate-2', name: 'Favorites', colors: [], harmonies: [] }
        ];
        this.activePlateId = 'plate-1';
        this.selectedSwatchIndex = -1;
        this.selectedSwatchType = null;
        this.dragSrcType = null;
        this.dragSrcIndex = null;

        // Tooltip state
        this.tooltipEl = null;
        this.tooltipTimer = null;
        this.tooltipVisible = false;
        this.activeTooltipSwatch = null;
        this.TOOLTIP_DELAY = 700;

        this.dom = {};
        this.init();
    }

    init() {
        this.render();
        this.renderActions();
        this.renderTabs();
        this.renderContent();
        this.createTooltip();
    }

    // --- Tooltip ---
    createTooltip() {
        this.tooltipEl = document.createElement('div');
        this.tooltipEl.className = 'swatch-tooltip';
        this.tooltipEl.style.display = 'none';
        document.body.appendChild(this.tooltipEl);
    }

    showTooltip(swatch, content) {
				this.tooltipEl.innerHTML = content;
				this.tooltipEl.classList.remove('tt-visible');

				// Temporarily show to measure, but invisible via opacity: 0
				this.tooltipEl.style.display = 'flex';

				const rect = swatch.getBoundingClientRect();
				const ttRect = this.tooltipEl.getBoundingClientRect();

				let left = rect.left + rect.width / 2 - ttRect.width / 2;
				let top = rect.top - ttRect.height - 6;

				if (left < 4) left = 4;
				if (left + ttRect.width > window.innerWidth - 4) {
				    left = window.innerWidth - ttRect.width - 4;
				}
				if (top < 4) {
				    top = rect.bottom + 6;
				}

				this.tooltipEl.style.left = `${left}px`;
				this.tooltipEl.style.top = `${top}px`;

				// Trigger fade-in
				requestAnimationFrame(() => {
				    this.tooltipEl.classList.add('tt-visible');
				});
				this.tooltipVisible = true;
		}

    hideTooltip() {
				if (this.tooltipEl) {
				    this.tooltipEl.classList.remove('tt-visible');
				    // Wait for fade-out before hiding
				    setTimeout(() => {
				        if (!this.tooltipVisible) {
				            this.tooltipEl.style.display = 'none';
				        }
				    }, 160);
				}
				this.tooltipVisible = false;
				clearTimeout(this.tooltipTimer);
				this.tooltipTimer = null;
				this.activeTooltipSwatch = null;
		}

    scheduleTooltip(swatch, contentFn) {
        this.activeTooltipSwatch = swatch;
        clearTimeout(this.tooltipTimer);
        this.tooltipTimer = setTimeout(() => {
            if (this.activeTooltipSwatch === swatch) {
                this.showTooltip(swatch, contentFn());
            }
        }, this.TOOLTIP_DELAY);
    }

    getSwatchTooltipContent(type, data) {
        if (type === 'color') {
            return `<span class="tt-hex">${data.toHex()}</span>`;
        } else if (type === 'harmony') {
            const dots = data.thumbs.slice(-4).map(t => {
                const c = new HSLAColor(t.h, t.s, t.l, 1);
                return `<span class="tt-dot" style="background:${c.toCss()}"></span><span class="tt-hex">${c.toHex()}</span>`;
            }).join('');
            return dots;
        }
        return '';
    }

    bindSwatchTooltip(swatch, type, data) {
        const contentFn = () => this.getSwatchTooltipContent(type, data);

        swatch.addEventListener('mouseenter', () => {
            this.scheduleTooltip(swatch, contentFn);
        });
        swatch.addEventListener('mousemove', () => {
            if (this.activeTooltipSwatch === swatch && !this.tooltipVisible) {
                this.scheduleTooltip(swatch, contentFn);
            }
        });
        swatch.addEventListener('mouseleave', () => {
            this.hideTooltip();
        });
    }

    // --- Core ---
    getActivePlate() {
        return this.plates.find(p => p.id === this.activePlateId);
    }

    getSwatchBorderColors(h, s, l) {
        const lum = (0.299 * (s/100) * 255 + 0.587 * (l/100) * 255 + 0.114 * (l/100) * 255);
        const isLight = l > 55;
        if (isLight) {
            return { hover: '#4338ca', focus: '#b45309', selected: '#047857' };
        }
        return { hover: '#a5b4fc', focus: '#fcd34d', selected: '#6ee7b7' };
    }



    render() {
        this.container.className = 'plate-system';
        this.container.innerHTML = `
            <div class="plate-content" id="${this.container.id}-content"></div>
            
            <div class="plate-left-section">
                <div class="quick-actions-box" id="${this.container.id}-quick-actions"></div>
                <div class="tabs-box" id="${this.container.id}-tabs"></div>
            </div>
        `;
        
        this.dom.tabsBox = this.container.querySelector(`#${this.container.id}-tabs`);
        this.dom.contentBox = this.container.querySelector(`#${this.container.id}-content`);
        this.dom.quickActions = this.container.querySelector(`#${this.container.id}-quick-actions`);
    }

    renderActions() {
        if (this.dom.quickActions && this.dom.quickActions.children.length > 0) return;

        const newTabBtn = document.createElement('button');
        newTabBtn.className = 'plate-action-btn';
        newTabBtn.innerHTML = '<span class="mdi mdi-plus"></span>';
        newTabBtn.title = "New Palette";
        newTabBtn.addEventListener('click', () => this.addPlate());
        this.dom.quickActions.appendChild(newTabBtn);

        const removeTabBtn = document.createElement('button');
        removeTabBtn.className = 'plate-action-btn danger';
        removeTabBtn.innerHTML = '<span class="mdi mdi-tab-remove"></span>';
        removeTabBtn.title = "Remove Palette";
        removeTabBtn.id = `${this.container.id}-remove-tab-btn`;
        removeTabBtn.disabled = this.plates.length <= 1;
        removeTabBtn.addEventListener('click', () => this.removeActivePlate());
        this.dom.quickActions.appendChild(removeTabBtn);

        const removeSwatchBtn = document.createElement('button');
        removeSwatchBtn.className = 'plate-action-btn danger';
        removeSwatchBtn.innerHTML = '<span class="mdi mdi-delete"></span>';
        removeSwatchBtn.title = "Remove Selected Color";
        removeSwatchBtn.id = `${this.container.id}-remove-swatch-btn`;
        removeSwatchBtn.disabled = this.selectedSwatchIndex === -1;
        removeSwatchBtn.addEventListener('click', () => this.removeSelectedSwatch());
        this.dom.quickActions.appendChild(removeSwatchBtn);
    }

    updateActionsState() {
        if (!this.dom.quickActions) return;

        const removeTabBtn = document.getElementById(`${this.container.id}-remove-tab-btn`);
        const removeSwatchBtn = document.getElementById(`${this.container.id}-remove-swatch-btn`);

        if (removeTabBtn) removeTabBtn.disabled = this.plates.length <= 1;
        if (removeSwatchBtn) removeSwatchBtn.disabled = this.selectedSwatchIndex === -1;
    }

    renderTabs() {
        this.dom.tabsBox.innerHTML = '';

        this.plates.forEach((plate, index) => {
            const tab = document.createElement('div');
            tab.className = `plate-tab ${plate.id === this.activePlateId ? 'active' : ''}`;
            tab.draggable = true;
            tab.dataset.index = index;
            tab.dataset.id = plate.id;

            const nameSpan = document.createElement('span');
            nameSpan.className = 'plate-tab-name';
            nameSpan.textContent = plate.name;

            tab.appendChild(nameSpan);

            tab.addEventListener('dragstart', (e) => {
                this.dragSrcType = 'tab';
                this.dragSrcIndex = index;
                tab.classList.add('dragging');
            });
            tab.addEventListener('dragend', () => {
                tab.classList.remove('dragging');
                this.dragSrcType = null;
                this.dragSrcIndex = null;
            });
            tab.addEventListener('dragover', (e) => e.preventDefault());
            tab.addEventListener('drop', (e) => {
                e.preventDefault();
                const targetIndex = parseInt(tab.dataset.index);
                this.reorderTabs(this.dragSrcIndex, targetIndex);
            });

            tab.addEventListener('click', (e) => {
                if (e.target === nameSpan) {
                    this.editTabName(plate, nameSpan);
                    return;
                }
                this.activePlateId = plate.id;
                this.selectedSwatchIndex = -1;
                this.selectedSwatchType = null;
                this.hideTooltip();
                this.renderTabs();
                this.renderContent();
                this.updateActionsState();

                if (this.colorCard && this.colorCard.harmonyMode) {
                    this.colorCard.deactivateHarmonyMode();
                }
            });

            this.dom.tabsBox.appendChild(tab);
        });
    }

    renderContent() {
        const plate = this.getActivePlate();
        this.dom.contentBox.innerHTML = '';

        const grid = document.createElement('div');
        grid.className = 'plate-colors-grid';

        // Add Swatch Button
        const addBtn = document.createElement('div');
        addBtn.className = 'plate-swatch plate-add-btn';
        addBtn.innerHTML = '<span class="mdi mdi-plus"></span>';
        addBtn.draggable = false;
        addBtn.addEventListener('click', () => {
            if (this.colorCard) {
                if (this.colorCard.harmonyMode) {
                    this.addHarmony();
                } else {
                    this.addColor(this.colorCard.color);
                }
            }
        });
        grid.appendChild(addBtn);

        // Render color swatches
        plate.colors.forEach((color, index) => {
            const swatch = document.createElement('div');
            const isSelected = this.selectedSwatchIndex === index && this.selectedSwatchType === 'color';
            swatch.className = `plate-swatch ${isSelected ? 'selected' : ''}`;
            swatch.draggable = true;
            swatch.tabIndex = -1;
            swatch.dataset.index = index;
            swatch.dataset.type = 'color';
            swatch.style.backgroundColor = color.toCss();

            // Contrast border colors
            const bColors = this.getSwatchBorderColors(color.hue, color.saturation, color.lightness);
            swatch.style.setProperty('--swatch-hover', bColors.hover);
            swatch.style.setProperty('--swatch-focus', bColors.focus);
            swatch.style.setProperty('--swatch-selected', bColors.selected);

            // Tooltip
            this.bindSwatchTooltip(swatch, 'color', color);

            // Click to select
            swatch.addEventListener('click', (e) => {
                this.hideTooltip();
                this.selectedSwatchIndex = index;
                this.selectedSwatchType = 'color';
                this.renderContent();
                this.updateActionsState();

                if (this.colorCard) {
                    if (this.colorCard.harmonyMode) {
                        this.colorCard.deactivateHarmonyMode();
                    }
                    this.colorCard.color = new HSLAColor(color.hue, color.saturation, color.lightness, color.alpha);
                    this.colorCard.updateUI(true);
                }
            });

            // Drag
            swatch.addEventListener('dragstart', (e) => {
                this.hideTooltip();
                this.dragSrcType = 'color';
                this.dragSrcIndex = index;
                swatch.style.opacity = '0.5';
            });
            swatch.addEventListener('dragend', () => {
                swatch.style.opacity = '1';
                this.dragSrcType = null;
                this.dragSrcIndex = null;
            });
            swatch.addEventListener('dragover', (e) => e.preventDefault());
            swatch.addEventListener('drop', (e) => {
                e.preventDefault();
                if (this.dragSrcType === 'color') {
                    this.reorderSwatches(this.dragSrcIndex, index, 'color');
                }
            });

            grid.appendChild(swatch);
        });

        // Render harmony swatches
        plate.harmonies.forEach((harmony, index) => {
            const swatch = document.createElement('div');
            const isSelected = this.selectedSwatchIndex === index && this.selectedSwatchType === 'harmony';
            swatch.className = `plate-swatch harmony-swatch ${isSelected ? 'selected' : ''}`;
            swatch.draggable = true;
            swatch.tabIndex = -1;
            swatch.dataset.index = index;
            swatch.dataset.type = 'harmony';

            // Background = base thumb color
            const baseThumb = harmony.thumbs.find(t => t.isBase);
            if (baseThumb) {
                swatch.style.backgroundColor = `hsl(${baseThumb.h}, ${baseThumb.s}%, ${baseThumb.l}%)`;
                const hbColors = this.getSwatchBorderColors(baseThumb.h, baseThumb.s, baseThumb.l);
                swatch.style.setProperty('--swatch-hover', hbColors.hover);
                swatch.style.setProperty('--swatch-focus', hbColors.focus);
                swatch.style.setProperty('--swatch-selected', hbColors.selected);
            } else {
                swatch.style.backgroundColor = '#e5e7eb';
            }

            // 4 small circles from last 4 thumbs
            const dotsGrid = document.createElement('div');
            dotsGrid.className = 'harmony-dots-grid';

            const lastThumbs = harmony.thumbs.slice(-4);
            for (let i = 0; i < 4; i++) {
                const dot = document.createElement('div');
                dot.className = 'harmony-color-dot';
                if (i < lastThumbs.length) {
                    const thumb = lastThumbs[i];
                    dot.style.backgroundColor = `hsl(${thumb.h}, ${thumb.s}%, ${thumb.l}%)`;
                }
                dotsGrid.appendChild(dot);
            }

            swatch.appendChild(dotsGrid);

            // Tooltip
            this.bindSwatchTooltip(swatch, 'harmony', harmony);

            // Click to select
            swatch.addEventListener('click', (e) => {
                this.hideTooltip();
                this.selectedSwatchIndex = index;
                this.selectedSwatchType = 'harmony';
                this.renderContent();
                this.updateActionsState();

                if (this.colorCard) {
                    this.colorCard.loadHarmonyFromSwatch(harmony);
                }
            });

            // Drag
            swatch.addEventListener('dragstart', (e) => {
                this.hideTooltip();
                this.dragSrcType = 'harmony';
                this.dragSrcIndex = index;
                swatch.style.opacity = '0.5';
            });
            swatch.addEventListener('dragend', () => {
                swatch.style.opacity = '1';
                this.dragSrcType = null;
                this.dragSrcIndex = null;
            });
            swatch.addEventListener('dragover', (e) => e.preventDefault());
            swatch.addEventListener('drop', (e) => {
                e.preventDefault();
                if (this.dragSrcType === 'harmony') {
                    this.reorderSwatches(this.dragSrcIndex, index, 'harmony');
                }
            });

            grid.appendChild(swatch);
        });

        this.dom.contentBox.appendChild(grid);
    }

    addPlate() {
        const newId = `plate-${Date.now()}`;
        const newPlate = { id: newId, name: 'New Plate', colors: [], harmonies: [] };
        this.plates.push(newPlate);
        this.activePlateId = newId;
        this.selectedSwatchIndex = -1;
        this.selectedSwatchType = null;
        this.hideTooltip();
        this.renderTabs();
        this.renderContent();
        this.updateActionsState();

        setTimeout(() => {
            const newTab = this.dom.tabsBox.lastElementChild;
            const nameSpan = newTab.querySelector('.plate-tab-name');
            if (nameSpan) {
                this.editTabName(newPlate, nameSpan);
            }
        }, 50);
    }

    addColor(color) {
        const plate = this.getActivePlate();
        if (plate) {
            const hex = color.toHex();
            const existingIndex = plate.colors.findIndex(c => c.toHex() === hex);
            if (existingIndex !== -1) {
                const existing = plate.colors.splice(existingIndex, 1)[0];
                plate.colors.unshift(existing);
                this.selectedSwatchIndex = 0;
            } else {
                plate.colors.push(new HSLAColor(color.hue, color.saturation, color.lightness, color.alpha));
                this.selectedSwatchIndex = plate.colors.length - 1;
            }
            this.selectedSwatchType = 'color';
            this.renderContent();
            this.updateActionsState();
        }
    }

    addHarmony() {
        const plate = this.getActivePlate();
        if (plate && this.colorCard) {
            const harmonyData = this.colorCard.getHarmonyData();
            if (harmonyData) {
                const newHexes = harmonyData.thumbs.map(t => {
                    const c = new HSLAColor(t.h, t.s, t.l, t.a || 1);
                    return c.toHex();
                }).sort().join(',');
                const existingIndex = plate.harmonies.findIndex(h => {
                    const hHexes = h.thumbs.map(t => {
                        const c = new HSLAColor(t.h, t.s, t.l, t.a || 1);
                        return c.toHex();
                    }).sort().join(',');
                    return hHexes === newHexes;
                });
                if (existingIndex !== -1) {
                    const existing = plate.harmonies.splice(existingIndex, 1)[0];
                    plate.harmonies.unshift(existing);
                    this.selectedSwatchIndex = 0;
                } else {
                    plate.harmonies.push(harmonyData);
                    this.selectedSwatchIndex = plate.harmonies.length - 1;
                }
                this.selectedSwatchType = 'harmony';
                this.renderContent();
                this.updateActionsState();
            }
        }
    }

    removeActivePlate() {
        if (this.plates.length <= 1) return;
        const index = this.plates.findIndex(p => p.id === this.activePlateId);
        if (index !== -1) {
            this.plates.splice(index, 1);
            this.activePlateId = this.plates[0].id;
            this.selectedSwatchIndex = -1;
            this.selectedSwatchType = null;
            this.hideTooltip();
            this.renderTabs();
            this.renderContent();
            this.updateActionsState();
        }
    }

    removeSelectedSwatch() {
        if (this.selectedSwatchIndex === -1 || !this.selectedSwatchType) return;
        const plate = this.getActivePlate();
        if (plate) {
            if (this.selectedSwatchType === 'color') {
                plate.colors.splice(this.selectedSwatchIndex, 1);
            } else if (this.selectedSwatchType === 'harmony') {
                plate.harmonies.splice(this.selectedSwatchIndex, 1);
            }
            this.selectedSwatchIndex = -1;
            this.selectedSwatchType = null;
            this.hideTooltip();
            this.renderContent();
            this.updateActionsState();
        }
    }

    reorderTabs(fromIndex, toIndex) {
        if (fromIndex === null || fromIndex === toIndex) return;
        const item = this.plates.splice(fromIndex, 1)[0];
        this.plates.splice(toIndex, 0, item);
        const movedTab = this.plates[toIndex];
        if (movedTab.id === this.activePlateId) {
            this.activePlateId = movedTab.id;
        }
        this.renderTabs();
    }

    reorderSwatches(fromIndex, toIndex, type) {
        if (fromIndex === null || fromIndex === toIndex) return;
        const plate = this.getActivePlate();
        if (!plate) return;

        const array = type === 'color' ? plate.colors : plate.harmonies;
        const item = array.splice(fromIndex, 1)[0];
        array.splice(toIndex, 0, item);

        if (this.selectedSwatchIndex === fromIndex && this.selectedSwatchType === type) {
            this.selectedSwatchIndex = toIndex;
        } else if (fromIndex < this.selectedSwatchIndex && toIndex >= this.selectedSwatchIndex && this.selectedSwatchType === type) {
            this.selectedSwatchIndex--;
        } else if (fromIndex > this.selectedSwatchIndex && toIndex <= this.selectedSwatchIndex && this.selectedSwatchType === type) {
            this.selectedSwatchIndex++;
        }

        this.hideTooltip();
        this.renderContent();
    }

    editTabName(plate, nameSpan) {
        const currentName = nameSpan.textContent;
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'editable-input';
        input.value = currentName;

        const commit = () => {
            plate.name = input.value.trim() || 'New Plate';
            this.renderTabs();
        };

        input.addEventListener('blur', commit);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') commit();
            if (e.key === 'Escape') this.renderTabs();
        });

        nameSpan.replaceWith(input);
        input.focus();
        input.select();
    }
}