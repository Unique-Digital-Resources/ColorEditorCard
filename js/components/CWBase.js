import HSLAColor from '../utils/HSLAColor.js';

export default class CWBase {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        if (!this.container) throw new Error(`Container #${containerId} not found`);
        this.options = options;
        this.size = options.size || 300;
        this.onchange = options.onchange || null;
        this.disabled = options.disabled || false;
        this.renderColor = new HSLAColor(
            options.value?.hue ?? 0,
            options.value?.saturation ?? 100,
            options.value?.lightness ?? 50,
            options.value?.alpha ?? 1.0
        );
        this.isDraggingHue = false;
        this.isDraggingPicker = false;
        this.dom = {};
        this._onMouseMove = null;
        this._onMouseUp = null;
        this._onTouchMove = null;
        this._onTouchEnd = null;
        this._resizeObserver = null;
    }

    setupContainer() {
        this.container.className = 'color-wheel-container';
        this.container.style.width = '100%';
        this.container.style.height = '100%';
        this.container.setAttribute('aria-disabled', this.disabled);
        this.container.setAttribute('tabindex', this.disabled ? -1 : 0);
        if (this.disabled) this.container.classList.add('disabled');

        this._updateSize();

        if (this.container.parentElement) {
            this._resizeObserver = new ResizeObserver(() => this._onResize());
            this._resizeObserver.observe(this.container.parentElement);
        }
    }

    _updateSize() {
        const parent = this.container.parentElement;
        let newSize = this.options?.size || 300;
        if (parent) {
            const w = parent.clientWidth;
            const h = parent.clientHeight;
            if (w > 0 && h > 0) {
                newSize = Math.max(100, Math.floor(Math.min(w, h)));
            }
        }
        this.size = newSize;
        this.container.style.width = `${this.size}px`;
        this.container.style.height = `${this.size}px`;
    }

    _onResize() {
        const parent = this.container.parentElement;
        if (!parent) return;
        const w = parent.clientWidth;
        const h = parent.clientHeight;
        if (w <= 0 || h <= 0) return;
        const newSize = Math.max(100, Math.floor(Math.min(w, h)));
        if (newSize !== this.size) {
            const oldSize = this.size;
            this.size = newSize;
            this.container.style.width = `${this.size}px`;
            this.container.style.height = `${this.size}px`;
            this._rerender(oldSize);
        }
    }

    /**
     * Hook for subclasses to rescale internal state before DOM rebuild.
     * @param {number} oldSize - The size before this resize.
     */
    _beforeRerender(oldSize) {
        // Override in subclass (e.g. CW-Circle to rescale harmony thumbs)
    }

    _rerender(oldSize) {
        this._beforeRerender(oldSize);
        this.container.innerHTML = '';
        this.dom = {};
        this.renderStructure();
        this.updateVisuals();
    }

    getCenter() { return this.size / 2; }
    getOuterRadius() { return this.getCenter() - 10; }
    getWheelThickness() { return Math.max(this.size * 0.08, 15); }
    getInnerRadius() { return this.getOuterRadius() - this.getWheelThickness(); }

    getRelativeCoords(cx, cy) {
        const r = this.container.getBoundingClientRect();
        return { x: cx - r.left, y: cy - r.top };
    }

    createThumb(className) {
        const thumb = document.createElement('div');
        thumb.className = `cw-thumb ${className} color-wheel-thumb`;
        this.container.appendChild(thumb);
        return thumb;
    }

    createHueRing() {
        const center = this.getCenter();
        const outerRadius = this.getOuterRadius();
        const innerRadius = this.getInnerRadius();

        const ring = document.createElement('div');
        ring.className = 'cw-hue-ring';
        ring.style.top = `${center - outerRadius}px`;
        ring.style.left = `${center - outerRadius}px`;
        ring.style.width = `${outerRadius * 2}px`;
        ring.style.height = `${outerRadius * 2}px`;
        ring.style.background = `conic-gradient(hsl(0,100%,50%), hsl(60,100%,50%), hsl(120,100%,50%), hsl(180,100%,50%), hsl(240,100%,50%), hsl(300,100%,50%), hsl(360,100%,50%))`;
        this.container.appendChild(ring);

        const mask = document.createElement('div');
        mask.className = 'cw-hue-inner-mask';
        mask.style.width = `${innerRadius * 2}px`;
        mask.style.height = `${innerRadius * 2}px`;
        this.container.appendChild(mask);
    }

    bindHuePickerEvents() {
        this.container.addEventListener('mousedown', (e) => {
            if (this.disabled) return;
            this.handleStart(e.clientX, e.clientY);
        });

        this._onMouseMove = (e) => this.handleMove(e.clientX, e.clientY);
        this._onMouseUp = () => this.handleEnd();
        window.addEventListener('mousemove', this._onMouseMove);
        window.addEventListener('mouseup', this._onMouseUp);

        this.container.addEventListener('touchstart', (e) => {
            if (this.disabled) return;
            e.preventDefault();
            this.handleStart(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: false });

        this._onTouchMove = (e) => {
            if (this.isDraggingHue || this.isDraggingPicker) {
                e.preventDefault();
                this.handleMove(e.touches[0].clientX, e.touches[0].clientY);
            }
        };
        this._onTouchEnd = () => this.handleEnd();
        window.addEventListener('touchmove', this._onTouchMove, { passive: false });
        window.addEventListener('touchend', this._onTouchEnd);
    }

    handleStart(cx, cy) {
        const { x, y } = this.getRelativeCoords(cx, cy);
        const center = this.getCenter();
        const outerR = this.getOuterRadius();
        const innerR = this.getInnerRadius();
        const d = Math.sqrt((x - center) ** 2 + (y - center) ** 2);

        if (d >= innerR && d <= outerR) {
            this.isDraggingHue = true;
            this.handleHue(x, y, center);
        } else if (d < innerR) {
            this.isDraggingPicker = true;
            this.handlePickerStart(x, y);
        }
    }

    handleMove(cx, cy) {
        if (this.disabled) return;
        const { x, y } = this.getRelativeCoords(cx, cy);
        if (this.isDraggingHue) {
            this.handleHue(x, y, this.getCenter());
        } else if (this.isDraggingPicker) {
            this.handlePickerMove(x, y);
        }
    }

    handleEnd() {
        this.isDraggingHue = false;
        this.isDraggingPicker = false;
    }

    handleHue(x, y, center) {
        const a = Math.atan2(y - center, x - center);
        const h = (a * 180 / Math.PI + 90 + 360) % 360;
        this.updateColor({ hue: h, saturation: null, lightness: null });
    }

    updateColor(newColor) {
        const h = (newColor.hue != null) ? newColor.hue : this.renderColor.hue;
        const s = (newColor.saturation != null) ? newColor.saturation : this.renderColor.saturation;
        const l = (newColor.lightness != null) ? newColor.lightness : this.renderColor.lightness;
        this.renderColor = new HSLAColor(h, s, l, this.renderColor.alpha);
        this.updateVisuals();
        if (this.onchange) this.onchange(this.renderColor);
    }

    handlePickerStart(x, y) { throw new Error('Not implemented'); }
    handlePickerMove(x, y) { throw new Error('Not implemented'); }
    updateVisuals() { throw new Error('Not implemented'); }

    setColor(c) {
        this.renderColor = new HSLAColor(c.hue, c.saturation, c.lightness, c.alpha);
        this.updateVisuals();
    }

    polarToCartesian(cx, cy, radius, angleDeg) {
        const angleInRadians = (angleDeg - 90) * Math.PI / 180.0;
        return {
            x: cx + (radius * Math.cos(angleInRadians)),
            y: cy + (radius * Math.sin(angleInRadians))
        };
    }

    clampToCircle(x, y, cx, cy, r) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > r) {
            const ratio = r / dist;
            return { x: cx + dx * ratio, y: cy + dy * ratio };
        }
        return { x, y };
    }

    uid() {
        return Math.random().toString(36).substr(2, 9);
    }

    destroy() {
        if (this._resizeObserver) {
            this._resizeObserver.disconnect();
            this._resizeObserver = null;
        }
        if (this._onMouseMove) window.removeEventListener('mousemove', this._onMouseMove);
        if (this._onMouseUp) window.removeEventListener('mouseup', this._onMouseUp);
        if (this._onTouchMove) window.removeEventListener('touchmove', this._onTouchMove);
        if (this._onTouchEnd) window.removeEventListener('touchend', this._onTouchEnd);
        this.container.innerHTML = '';
        this.container.className = '';
        this.container.style.width = '';
        this.container.style.height = '';
        this.dom = {};
    }
}