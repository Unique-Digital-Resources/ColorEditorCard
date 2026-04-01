import CWBase from './CWBase.js';
import HSLAColor from '../utils/HSLAColor.js';

export default class CWTriangle extends CWBase {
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
        this.createTriangle(center, innerRadius * 0.85);

        this.dom.hueThumb = this.createThumb('cw-hue-thumb');
        this.dom.pickerThumb = this.createThumb('cw-picker-thumb');

        // Fetch triangle SVG elements
        this.dom.triSvg = this.container.querySelector('.cw-triangle-layer');
        if (this.dom.triSvg) {
            const polygons = this.dom.triSvg.querySelectorAll('polygon');
            this.dom.triPoly1 = polygons[0];
            this.dom.triPoly2 = polygons[1];
            const gradients = this.dom.triSvg.querySelectorAll('linearGradient');
            this.dom.triSatGrad = gradients[0];
            this.dom.triLightGrad = gradients[1];
            const satStops = this.dom.triSatGrad.querySelectorAll('stop');
            this.dom.triSatStop = satStops[0];
            const lightStops = this.dom.triLightGrad.querySelectorAll('stop');
            this.dom.triLightStop = lightStops[0];
        }
    }

    createTriangle(center, radius) {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("width", "100%");
        svg.setAttribute("height", "100%");
        svg.setAttribute("class", "cw-triangle-layer");
        svg.style.position = "absolute";

        const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
        const satId = `tri-sat-${Date.now()}`;
        const lightId = `tri-light-${Date.now()}`;

        const satGrad = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
        satGrad.setAttribute("id", satId);
        satGrad.setAttribute("gradientUnits", "userSpaceOnUse");
        const stop1 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
        stop1.setAttribute("offset", "0%");
        stop1.setAttribute("stop-color", "red");
        stop1.setAttribute("class", "cw-sat-stop");
        const stop2 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
        stop2.setAttribute("offset", "100%");
        stop2.setAttribute("stop-color", "white");
        satGrad.appendChild(stop1);
        satGrad.appendChild(stop2);

        const lightGrad = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
        lightGrad.setAttribute("id", lightId);
        lightGrad.setAttribute("gradientUnits", "userSpaceOnUse");
        const stop3 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
        stop3.setAttribute("offset", "0%");
        stop3.setAttribute("stop-color", "black");
        const stop4 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
        stop4.setAttribute("offset", "100%");
        stop4.setAttribute("stop-color", "transparent");
        lightGrad.appendChild(stop3);
        lightGrad.appendChild(stop4);

        defs.appendChild(satGrad);
        defs.appendChild(lightGrad);
        svg.appendChild(defs);

        const poly1 = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
        poly1.setAttribute("fill", `url(#${satId})`);
        poly1.setAttribute("class", "cw-tri-poly-1");
        const poly2 = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
        poly2.setAttribute("fill", `url(#${lightId})`);
        poly2.setAttribute("opacity", "1.0");
        poly2.setAttribute("class", "cw-tri-poly-2");

        svg.appendChild(poly1);
        svg.appendChild(poly2);
        this.container.appendChild(svg);
    }

    handlePickerStart(x, y) {
        this.handleTriangle(x, y);
    }

    handlePickerMove(x, y) {
        this.handleTriangle(x, y);
    }

    handleTriangle(x, y) {
        const center = this.getCenter();
        const innerRadius = this.getInnerRadius();
        const radius = innerRadius * 0.85;
        const hue = this.renderColor.hue;
        const angle = (hue - 90) * Math.PI / 180;
        const x1 = center + radius * Math.cos(angle), y1 = center + radius * Math.sin(angle);
        const x2 = center + radius * Math.cos(angle + 2 * Math.PI / 3), y2 = center + radius * Math.sin(angle + 2 * Math.PI / 3);
        const x3 = center + radius * Math.cos(angle + 4 * Math.PI / 3), y3 = center + radius * Math.sin(angle + 4 * Math.PI / 3);
        const denom = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
        if (Math.abs(denom) < 0.0001) return;
        let a = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / denom;
        let b = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / denom;
        let c = 1 - a - b;
        a = Math.max(0, a); b = Math.max(0, b); c = Math.max(0, c);
        let sum = a + b + c;
        if (sum > 0) { a /= sum; b /= sum; c /= sum; } else { a = 1; }
        const s = 100 * a;
        const l = 50 * a + 100 * b;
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

        // Triangle gradient update
        this.updateTriangle(center, innerRadius * 0.85);
    }

    updateTriangle(center, radius) {
        if (!this.dom.triSvg) return;
        const angle = (this.renderColor.hue - 90.0) * Math.PI / 180.0;
        const x1 = center + radius * Math.cos(angle);
        const y1 = center + radius * Math.sin(angle);
        const x2 = center + radius * Math.cos(angle + 2.0 * Math.PI / 3.0);
        const y2 = center + radius * Math.sin(angle + 2.0 * Math.PI / 3.0);
        const x3 = center + radius * Math.cos(angle + 4.0 * Math.PI / 3.0);
        const y3 = center + radius * Math.sin(angle + 4.0 * Math.PI / 3.0);
        const pointsStr = `${x1},${y1} ${x2},${y2} ${x3},${y3}`;

        this.dom.triPoly1.setAttribute("points", pointsStr);
        this.dom.triPoly2.setAttribute("points", pointsStr);
        const pureHue = new HSLAColor(this.renderColor.hue, 100, 50, 1).toCss();
        this.dom.triSatStop.setAttribute("stop-color", pureHue);

        this.dom.triSatGrad.setAttribute("x1", x1); this.dom.triSatGrad.setAttribute("y1", y1);
        this.dom.triSatGrad.setAttribute("x2", x2); this.dom.triSatGrad.setAttribute("y2", y2);
        this.dom.triLightGrad.setAttribute("x1", x3); this.dom.triLightGrad.setAttribute("y1", y3);
        this.dom.triLightGrad.setAttribute("x2", (x1 + x2) / 2.0); this.dom.triLightGrad.setAttribute("y2", (y1 + y2) / 2.0);
    }

    calculatePickerThumb() {
        const center = this.getCenter();
        const innerRadius = this.getInnerRadius();
        const radius = innerRadius * 0.85;
        const { hue, saturation, lightness } = this.renderColor;

        const angle = (hue - 90.0) * Math.PI / 180.0;
        const x1 = center + radius * Math.cos(angle), y1 = center + radius * Math.sin(angle);
        const x2 = center + radius * Math.cos(angle + 2.0 * Math.PI / 3.0), y2 = center + radius * Math.sin(angle + 2.0 * Math.PI / 3.0);
        const x3 = center + radius * Math.cos(angle + 4.0 * Math.PI / 3.0), y3 = center + radius * Math.sin(angle + 4.0 * Math.PI / 3.0);
        let s = saturation / 100, l = lightness / 100;
        let a = s, b = l - 0.5 * s, c = 1 - a - b;
        a = Math.max(0, a); b = Math.max(0, b); c = Math.max(0, c);
        let sum = a + b + c;
        if (sum > 0) { a /= sum; b /= sum; c /= sum; } else { a = 1; }
        return { px: a * x1 + b * x2 + c * x3, py: a * y1 + b * y2 + c * y3 };
    }
}