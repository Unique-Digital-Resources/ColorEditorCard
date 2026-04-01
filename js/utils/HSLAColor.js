export default class HSLAColor {
    constructor(hue, saturation, lightness, alpha = 1.0) {
        this.hue = Math.max(0.0, Math.min(360.0, hue));
        this.saturation = Math.max(0.0, Math.min(100.0, saturation));
        this.lightness = Math.max(0.0, Math.min(100.0, lightness));
        this.alpha = Math.max(0.0, Math.min(1.0, alpha));
    }

    getContrastColor() {
        const [r, g, b] = this.toRgb();
        const bgR = 255, bgG = 255, bgB = 255;
        const blendedR = r * this.alpha + bgR * (1 - this.alpha);
        const blendedG = g * this.alpha + bgG * (1 - this.alpha);
        const blendedB = b * this.alpha + bgB * (1 - this.alpha);
        const lum = 0.2126 * blendedR + 0.7152 * blendedG + 0.0722 * blendedB;
        return lum > 128 ? '#000000' : '#ffffff';
    }

    toHex() {
        const [r, g, b] = this.toRgb();
        const toHex = (c) => {
            const hex = Math.round(c).toString(16);
            return hex.length === 1 ? "0" + hex : hex;
        };
        const aHex = Math.round(this.alpha * 255).toString(16).padStart(2, '0');
        return `#${toHex(r)}${toHex(g)}${toHex(b)}${aHex === 'ff' ? '' : aHex}`.toUpperCase();
    }

    toRgb() {
        const h = this.hue / 360.0;
        const s = this.saturation / 100.0;
        const l = this.lightness / 100.0;
        const c = (1.0 - Math.abs(2.0 * l - 1.0)) * s;
        const x = c * (1.0 - Math.abs((h * 6.0) % 2.0 - 1.0));
        const m = l - c / 2.0;
        let r, g, b;
        const sector = Math.floor(h * 6.0);
        switch (sector) {
            case 0: r = c; g = x; b = 0; break;
            case 1: r = x; g = c; b = 0; break;
            case 2: r = 0; g = c; b = x; break;
            case 3: r = 0; g = x; b = c; break;
            case 4: r = x; g = 0; b = c; break;
            default: r = c; g = 0; b = x; break;
        }
        return [(r + m) * 255.0, (g + m) * 255.0, (b + m) * 255.0];
    }

    toCss() {
        return `hsla(${this.hue}, ${this.saturation}%, ${this.lightness}%, ${this.alpha.toFixed(2)})`;
    }

    static fromHex(hex) {
        hex = hex.trim();
        if (!hex.startsWith('#')) return null;
        let c = hex.substring(1);
        if (c.length === 3) c = c.split('').map(char => char + char).join('');
        if (c.length !== 6 && c.length !== 8) return null;
        const num = parseInt(c, 16);
        if (isNaN(num)) return null;
        let r, g, b, a = 1.0;
        if (c.length === 8) {
            r = (num >> 24) & 255; g = (num >> 16) & 255; b = (num >> 8) & 255; a = (num & 255) / 255;
        } else {
            r = (num >> 16) & 255; g = (num >> 8) & 255; b = num & 255;
        }
        let rNorm = r / 255, gNorm = g / 255, bNorm = b / 255;
        let max = Math.max(rNorm, gNorm, bNorm), min = Math.min(rNorm, gNorm, bNorm);
        let h, s, l = (max + min) / 2;
        if (max == min) { h = s = 0; } else {
            let d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case rNorm: h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0); break;
                case gNorm: h = (bNorm - rNorm) / d + 2; break;
                case bNorm: h = (rNorm - gNorm) / d + 4; break;
            }
            h /= 6;
        }
        return new HSLAColor(h * 360, s * 100, l * 100, a);
    }
}