import HSLAColor from '../utils/HSLAColor.js';

export default class ColorPreviewBox {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        this.color = options.initialColor || new HSLAColor(0, 100, 50, 1);
        this.oncolorchange = options.oncolorchange || (() => {});
        this.oncopy = options.oncopy || (() => {});
        this.isEditingHex = false;
        this.render();
    }

    render() {
        this.container.className = 'color-info-box';
        // Use this.container.id to ensure variable is defined
        this.container.innerHTML = `
            <div id="${this.container.id}-title-container" style="position:relative; display:inline-block;">
                <div class="info-title" id="${this.container.id}-title" title="Double click to edit">#000000</div>
            </div>
            <div class="info-subtitle" id="${this.container.id}-sub">hsla(0, 100%, 50%, 1)</div>
            <button class="copy-btn" id="${this.container.id}-copy-btn" title="Copy Hex">
                <span class="mdi mdi-content-copy"></span>
            </button>
        `;
        this.dom = {
            title: this.container.querySelector(`#${this.container.id}-title`),
            sub: this.container.querySelector(`#${this.container.id}-sub`),
            copyBtn: this.container.querySelector(`#${this.container.id}-copy-btn`),
            titleContainer: this.container.querySelector(`#${this.container.id}-title-container`)
        };
        this.bindEvents();
    }

    bindEvents() {
        this.dom.title.addEventListener('dblclick', () => this.startEditHex());
        this.dom.copyBtn.addEventListener('click', () => this.copyHex());
    }

    updateColor(color) {
        // Accept HSLAColor or plain object
        if (color instanceof HSLAColor) {
            this.color = color;
        } else {
            this.color = new HSLAColor(color.hue, color.saturation, color.lightness, color.alpha);
        }

        const hex = this.color.toHex();
        const css = this.color.toCss();
        
        if (!this.isEditingHex) this.dom.title.textContent = hex;
        this.dom.sub.textContent = `hsla(${Math.round(this.color.hue)}, ${Math.round(this.color.saturation)}%, ${Math.round(this.color.lightness)}%, ${this.color.alpha.toFixed(2)})`;

        this.container.style.backgroundColor = css;
        this.container.style.color = this.color.getContrastColor();
    }

    startEditHex() {
        if (this.isEditingHex) return;
        this.isEditingHex = true;
        const currentHex = this.dom.title.textContent;
        
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'info-input';
        input.value = currentHex;
        
        const commit = () => {
            const val = input.value.trim();
            if (/^#([0-9A-F]{3}|[0-9A-F]{6}|[0-9A-F]{8})$/i.test(val)) {
                const newColor = HSLAColor.fromHex(val);
                if (newColor) {
                    this.color = newColor;
                    this.updateColor(this.color);
                    this.oncolorchange(this.color);
                }
            }
            this.isEditingHex = false;
            this.restoreTitleUI();
        };

        input.addEventListener('blur', commit);
        input.addEventListener('keydown', (e) => { 
            if (e.key === 'Enter') commit();
            if (e.key === 'Escape') {
                this.isEditingHex = false;
                this.restoreTitleUI();
            }
        });
        
        const originalContent = this.dom.title.textContent;
        this.dom.title.replaceWith(input);
        input.focus();
        input.select();
    }

    restoreTitleUI() {
        this.dom.titleContainer.innerHTML = `<div class="info-title" id="${this.container.id}-title" title="Double click to edit">${this.color.toHex()}</div>`;
        this.dom.title = this.dom.titleContainer.querySelector('.info-title');
        this.dom.title.addEventListener('dblclick', () => this.startEditHex());
    }

    async copyHex() {
        const btn = this.dom.copyBtn;
        const icon = btn.querySelector('span');
        icon.className = 'mdi mdi-check';
        btn.style.background = '#22c55e';
        btn.style.borderRadius = '2px';
        btn.style.color = '#fff';
        setTimeout(() => {
            icon.className = 'mdi mdi-content-copy';
            btn.style.background = '';
            btn.style.borderRadius = '';
            btn.style.color = '';
        }, 1500);
        try {
            await navigator.clipboard.writeText(this.color.toHex());
            this.oncopy(this.color.toHex());
        } catch (err) {
            console.error('Copy failed:', err);
        }
    }
}