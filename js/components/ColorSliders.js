import HSLAColor from '../utils/HSLAColor.js';

export default class ColorSliders {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        if (!this.container) return;
        this.oninput = options.oninput || (() => {});
        this._visibleKeys = new Set(['hue', 'sat', 'light', 'alpha']);
        this.dom = {};
        this.render();
    }

    render() {
        this.container.className = 'ranges-area';
        this.container.innerHTML = `
            <div class="range-group" data-key="hue">
                <span class="range-label">H</span>
                <input type="range" min="0" max="360" step="1" value="0">
            </div>
            <div class="range-group" data-key="sat">
                <span class="range-label">S</span>
                <input type="range" min="0" max="100" step="1" value="100">
            </div>
            <div class="range-group" data-key="light">
                <span class="range-label">L</span>
                <input type="range" min="0" max="100" step="1" value="50">
            </div>
            <div class="range-group" data-key="alpha">
                <span class="range-label">A</span>
                <div class="alpha-wrapper">
                    <div class="checkerboard"></div>
                    <div class="alpha-gradient"></div>
                    <input type="range" min="0" max="100" step="1" value="100">
                </div>
            </div>
        `;

        this.dom.groups = {};
        this.dom.inputs = {};
        this.container.querySelectorAll('.range-group').forEach(group => {
            const key = group.dataset.key;
            this.dom.groups[key] = group;
            this.dom.inputs[key] = group.querySelector('input[type="range"]');
        });
        this.dom.alphaGradient = this.container.querySelector('.alpha-gradient');

        this.bindEvents();
        this.setVisibleKeys(this._visibleKeys);
    }

    bindEvents() {
        this.dom.inputs.hue.addEventListener('input', (e) => this.oninput('hue', e.target.value));
        this.dom.inputs.sat.addEventListener('input', (e) => this.oninput('sat', e.target.value));
        this.dom.inputs.light.addEventListener('input', (e) => this.oninput('light', e.target.value));
        this.dom.inputs.alpha.addEventListener('input', (e) => this.oninput('alpha', e.target.value));
    }

    /**
     * Update slider values and gradient backgrounds from an HSLAColor.
     * @param {HSLAColor} color
     */
    updateColor(color) {
        this.dom.inputs.hue.value = color.hue;
        this.dom.inputs.sat.value = color.saturation;
        this.dom.inputs.light.value = color.lightness;
        this.dom.inputs.alpha.value = color.alpha * 100;
        this.updateBackgrounds(color);
    }

    /**
     * Only update gradient backgrounds (no value change).
     * @param {HSLAColor} color
     */
    updateBackgrounds(color) {
        const { hue, saturation, lightness, alpha } = color;
        const rgb = color.toRgb();
        this.dom.inputs.hue.style.background =
            `linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)`;
        this.dom.inputs.sat.style.background =
            `linear-gradient(to right, hsl(${hue}, 0%, ${lightness}%), hsl(${hue}, 100%, ${lightness}%))`;
        this.dom.inputs.light.style.background =
            `linear-gradient(to right, #000, hsl(${hue}, ${saturation}%, 50%), #fff)`;
        if (this.dom.alphaGradient) {
            this.dom.alphaGradient.style.background =
                `linear-gradient(to right, rgba(${rgb[0]},${rgb[1]},${rgb[2]}, 0), rgba(${rgb[0]},${rgb[1]},${rgb[2]}, 1))`;
        }
    }

    /**
     * Show only the specified slider keys. Others get hidden.
     * @param {string[]} keys - e.g. ['hue','sat','light','alpha'] or ['alpha']
     */
    setVisibleKeys(keys) {
        this._visibleKeys = new Set(keys);
        Object.entries(this.dom.groups).forEach(([key, el]) => {
            el.classList.toggle('hidden', !this._visibleKeys.has(key));
        });
    }
}