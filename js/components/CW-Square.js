import CWBase from './CWBase.js';
import HSLAColor from '../utils/HSLAColor.js';

export default class CWSquare extends CWBase {
    constructor(containerId, options = {}) {
        super(containerId, options);
        this.init();
    }

    init() {
        this.setupContainer();
        this.renderStructure();
        this.bindHuePickerEvents();
        this.updateVisuals();
    }

    renderStructure() {
        const center = this.getCenter();
        const innerRadius = this.getInnerRadius();

        this.createHueRing();
        this.createSquare(center, innerRadius * 0.7);

        this.dom.hueThumb = this.createThumb('cw-hue-thumb');
        this.dom.pickerThumb = this.createThumb('cw-picker-thumb');

        this.dom.squareDiv = this.container.querySelector('.cw-square-layer');
    }

    createSquare(center, halfSize) {
        const div = document.createElement('div');
        div.className = 'cw-square-layer';
        const x = center - halfSize;
        const y = center - halfSize;
        div.style.top = `${y}px`;
        div.style.left = `${x}px`;
        div.style.width = `${halfSize * 2}px`;
        div.style.height = `${halfSize * 2}px`;
        div.style.background = `linear-gradient(to top, black, transparent), linear-gradient(to right, white, red)`;
        div.style.backgroundBlendMode = 'multiply';
        this.container.appendChild(div);
    }

    handlePickerStart(x, y) {
        this.handleSquare(x, y);
    }

    handlePickerMove(x, y) {
        this.handleSquare(x, y);
    }

    handleSquare(x, y) {
        const center = this.getCenter();
        const innerRadius = this.getInnerRadius();
        const halfSize = innerRadius * 0.7;
        const minX = center - halfSize, minY = center - halfSize, size = halfSize * 2;
        const px = Math.max(0, Math.min(1, (x - minX) / size));
        const py = Math.max(0, Math.min(1, (y - minY) / size));
        const s = px * 100;
        const baseL = (1 - py) * 100;
        const l = baseL * (1 - 0.5 * px);
        this.updateColor({ hue: null, saturation: s, lightness: l });
    }

    updateVisuals() {
        const center = this.getCenter();
        const outerRadius = this.getOuterRadius();
        const innerRadius = this.getInnerRadius();
        const midR = (outerRadius + innerRadius) / 2.0;

        // Hue thumb position
        if (this.dom.hueThumb) {
            const angleRad = (this.renderColor.hue - 90.0) * Math.PI / 180.0;
            const hx = center + midR * Math.cos(angleRad);
            const hy = center + midR * Math.sin(angleRad);
            this.dom.hueThumb.style.left = `${hx}px`;
            this.dom.hueThumb.style.top = `${hy}px`;
            this.dom.hueThumb.style.backgroundColor = new HSLAColor(this.renderColor.hue, 100, 50, 1).toCss();
        }

        // Picker thumb position
        if (this.dom.pickerThumb) {
            const { px, py } = this.calculatePickerThumb();
            this.dom.pickerThumb.style.left = `${px}px`;
            this.dom.pickerThumb.style.top = `${py}px`;
            this.dom.pickerThumb.style.backgroundColor = this.renderColor.toCss();
        }

        // Square gradient update
        this.updateSquare();
    }

    updateSquare() {
        if (!this.dom.squareDiv) return;
        const pureHue = new HSLAColor(this.renderColor.hue, 100, 50, 1).toCss();
        this.dom.squareDiv.style.background = `linear-gradient(to top, black, transparent), linear-gradient(to right, white, ${pureHue})`;
        this.dom.squareDiv.style.backgroundBlendMode = 'multiply';
    }

    calculatePickerThumb() {
        const center = this.getCenter();
        const innerRadius = this.getInnerRadius();
        const half = innerRadius * 0.7;
        const { saturation, lightness } = this.renderColor;
        const s = saturation / 100;
        const l = lightness / 100;
        const x = center - half + s * (half * 2);
        const effL = l / (1 - 0.5 * s);
        const y = center - half + (1 - effL) * (half * 2);
        return { px: x, py: y };
    }
}