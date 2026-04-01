import HSLAColor from '../utils/HSLAColor.js';

export default class Harmony {
    constructor(wheelContainerId, options = {}) {
        this.container = document.getElementById(wheelContainerId);
        this.onUpdateBaseColor = options.onUpdateBaseColor || (() => {}); 
        this.onSelectSecondaryColor = options.onSelectSecondaryColor || (() => {});

        // Geometry constants
        this.wheelRadius = 130; 
        this.circleRadius = 108;
        this.centerPos = { x: 130, y: 130 };

        // State
        this.isEnabled = false;
        this.thumbs = [];
        this.selectedThumbId = null;
        this.currentRule = 'none';
        this.isDragging = false;
        this.draggedThumbId = null;
        this.rulerEnabled = false;
        this.rulerMode = 'lines';

        // Ruler Config
        this.RULER_ANGLE_STEP = 10; 
        this.RULER_MAIN_ANGLE_STEP = 30; 
        this.RULER_RADIUS_STEPS = 5; 
        this.NUMBER_RADIUS = 120; 

        // DOM
        this.dom = {
            rulerSvg: null,
            linesSvg: null,
            harmonyContainer: null
        };

        this.init();
    }

    init() {
        // Wait for enable call to create DOM
    }

    setHarmonyContainer(el) {
        this.dom.harmonyContainer = el;
        if(this.isEnabled) this.renderHarmonyStrip();
    }

    enable() {
        if (this.isEnabled) return;
        this.isEnabled = true;
        this.createOverlays();

        if (this.thumbs.length === 0) {
            // Start with Base thumb at bottom (Hue 0, Sat ~15%)
            this.addThumb(130, 242, true); 
        } else {
            const base = this.thumbs.find(t => t.isBase);
            if (!base && this.thumbs.length > 0) this.thumbs[0].isBase = true;
        }
        
        this.render();
        this.renderRuler();
    }

    disable() {
        this.isEnabled = false;
        this.clearOverlays();
    }

    createOverlays() {
        // 1. Ruler SVG
        const svgRuler = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svgRuler.setAttribute("id", "ruler-svg");
        svgRuler.setAttribute("width", "260");
        svgRuler.setAttribute("height", "260");
        svgRuler.setAttribute("viewBox", "0 0 260 260");
        svgRuler.style.position = "absolute";
        svgRuler.style.top = "0";
        svgRuler.style.left = "0";
        svgRuler.style.pointerEvents = "none";
        svgRuler.style.zIndex = "3";
        this.container.appendChild(svgRuler);
        this.dom.rulerSvg = svgRuler;

        // 2. Lines SVG
        const svgLines = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svgLines.setAttribute("id", "wheel-lines");
        svgLines.setAttribute("width", "260");
        svgLines.setAttribute("height", "260");
        svgLines.setAttribute("viewBox", "0 0 260 260");
        svgLines.style.position = "absolute";
        svgLines.style.top = "0";
        svgLines.style.left = "0";
        svgLines.style.pointerEvents = "none";
        svgLines.style.zIndex = "4";
        this.container.appendChild(svgLines);
        this.dom.linesSvg = svgLines;

        this.bindEvents();
    }

    clearOverlays() {
        if (this.dom.rulerSvg) this.dom.rulerSvg.remove();
        if (this.dom.linesSvg) this.dom.linesSvg.remove();
        const thumbs = this.container.querySelectorAll('.harmony-thumb');
        thumbs.forEach(t => t.remove());

        window.removeEventListener('mousemove', this.onDragBind);
        window.removeEventListener('mouseup', this.stopDragBind);
        window.removeEventListener('touchmove', this.onTouchDragBind);
        window.removeEventListener('touchend', this.stopDragBind);
    }

    bindEvents() {
        this.container.addEventListener('mousedown', (e) => {
            if (e.target.classList.contains('harmony-thumb')) return;
            this.handleWheelClick(e);
        });

        this.onDragBind = (e) => this.onDrag(e);
        this.onTouchDragBind = (e) => this.onTouchDrag(e);
        this.stopDragBind = () => this.stopDrag();

        window.addEventListener('mousemove', this.onDragBind);
        window.addEventListener('mouseup', this.stopDragBind);
        window.addEventListener('touchmove', this.onTouchDragBind, { passive: false });
        window.addEventListener('touchend', this.stopDragBind);
    }

    // --- Color & Geometry Logic (from ColoHarmony.html) ---
    getHsl(x, y) {
        const dx = x - this.centerPos.x;
        const dy = y - this.centerPos.y;
        let theta = Math.atan2(dy, dx); 
        theta += Math.PI / 2; 
        let degrees = theta * 180 / Math.PI;
        if (degrees < 0) degrees += 360;
        
        const dist = Math.sqrt(dx*dx + dy*dy);
        const effectiveDist = Math.min(dist, this.circleRadius);
        
        let sat = (dist / this.circleRadius) * 100;
        if (sat > 100) sat = 100;
        if (sat < 0) sat = 0;
        
        // Matches radial-gradient(white 0%, transparent 70%)
        // Center is L=100, Radius 70% is L=50. Radius 100% is L=30.
        let lightness = Math.max(30, Math.min(60, 50 + (this.circleRadius - effectiveDist)/10)); 
        
        return { h: Math.round(degrees), s: Math.round(sat), l: Math.round(lightness) };
    }

    getColorAt(x, y) {
        const hsl = this.getHsl(x, y);
        return `hsl(${hsl.h}, 100%, ${hsl.l}%)`;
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
        const dist = Math.sqrt(dx*dx + dy*dy);
        if (dist > r) {
            const ratio = r / dist;
            return { x: cx + dx * ratio, y: cy + dy * ratio };
        }
        return { x, y };
    }

    snapToGrid(x, y) {
        const dx = x - this.centerPos.x;
        const dy = y - this.centerPos.y;
        let dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < 1) return { x: this.centerPos.x, y: this.centerPos.y };

        let angleDeg = Math.atan2(dy, dx) * 180 / Math.PI + 90;
        if (angleDeg < 0) angleDeg += 360;
        const snappedAngleDeg = Math.round(angleDeg / this.RULER_ANGLE_STEP) * this.RULER_ANGLE_STEP;
        const snappedAngleRad = (snappedAngleDeg - 90) * Math.PI / 180;

        const ringSize = this.circleRadius / this.RULER_RADIUS_STEPS;
        const snappedDist = Math.round(dist / ringSize) * ringSize;

        return this.polarToCartesian(this.centerPos.x, this.centerPos.y, snappedDist, snappedAngleDeg);
    }

    // --- Thumb Management ---
    addThumb(x, y, isBase = false) {
        const id = Math.random().toString(36).substr(2, 9);
        this.thumbs.push({ id, x, y, isBase, angleOffset: 0, radiusOffset: 0 });
        if (this.thumbs.length === 1 || isBase) this.setBaseThumb(id);
        this.render();
    }

    removeSelectedThumb() {
        if (!this.selectedThumbId) return;
        const index = this.thumbs.findIndex(t => t.id === this.selectedThumbId);
        if (index > -1) {
            const wasBase = this.thumbs[index].isBase;
            this.thumbs.splice(index, 1);
            if (wasBase && this.thumbs.length > 0) this.thumbs[0].isBase = true;
            this.selectedThumbId = null;
            this.render();
        }
    }

    setBaseThumb(id) {
        this.thumbs.forEach(t => t.isBase = (t.id === id));
        this.selectedThumbId = id;
        this.render();
        if (this.currentRule !== 'none') this.applyHarmonyRule(this.currentRule, false);
    }

    applyHarmonyRule(rule, resetOffsets = true) {
        this.currentRule = rule;
        const baseThumb = this.thumbs.find(t => t.isBase);
        if (!baseThumb) return;

        let targetAngles = [0]; 
        
        const dx = baseThumb.x - this.centerPos.x;
        const dy = baseThumb.y - this.centerPos.y;
        let baseAngle = Math.atan2(dy, dx) * 180 / Math.PI + 90;
        if (baseAngle < 0) baseAngle += 360;
        const baseDist = Math.sqrt(dx*dx + dy*dy);

        switch (rule) {
            case 'complementary': targetAngles.push(180); break;
            case 'analogous': targetAngles.push(30, -30); break;
            case 'triadic': targetAngles.push(120, 240); break;
            case 'split-complementary': targetAngles.push(150, 210); break;
            case 'tetradic': targetAngles.push(90, 180, 270); break;
            case 'none': return;
        }

        this.thumbs = this.thumbs.filter(t => t.isBase);

        const neededCount = targetAngles.length - 1; 
        for (let i = 0; i < neededCount; i++) {
            this.thumbs.push({
                id: Math.random().toString(36).substr(2, 9),
                x: baseThumb.x,
                y: baseThumb.y,
                isBase: false,
                angleOffset: 0,
                radiusOffset: 0
            });
        }

        const nonBaseThumbs = this.thumbs.filter(t => !t.isBase);
        
        nonBaseThumbs.forEach((thumb, index) => {
            if (index < neededCount) {
                thumb.angleOffset = targetAngles[index + 1];
                thumb.radiusOffset = 0; 
                
                const targetAngle = baseAngle + thumb.angleOffset;
                const targetPos = this.polarToCartesian(this.centerPos.x, this.centerPos.y, baseDist, targetAngle);
                thumb.x = targetPos.x;
                thumb.y = targetPos.y;
            }
        });

        this.render();
    }

    // --- Rendering ---
    render() {
        // Clear Thumbs
        const existingThumbs = this.container.querySelectorAll('.harmony-thumb');
        existingThumbs.forEach(el => el.remove());
        
        // Clear Lines
        while (this.dom.linesSvg.firstChild) {
            this.dom.linesSvg.removeChild(this.dom.linesSvg.firstChild);
        }

        this.thumbs.forEach(t => {
            // Draw Line
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', this.centerPos.x);
            line.setAttribute('y1', this.centerPos.y);
            line.setAttribute('x2', t.x);
            line.setAttribute('y2', t.y);
            this.dom.linesSvg.appendChild(line);

            // Draw Thumb
            const el = document.createElement('div');
            const isSelected = this.selectedThumbId === t.id;
            el.className = `cw-thumb harmony-thumb ${t.isBase ? 'harmony-base-thumb' : ''} ${isSelected ? 'selected' : ''}`;
            el.style.left = `${t.x}px`;
            el.style.top = `${t.y}px`;
            
            const hsl = this.getHsl(t.x, t.y);
            el.style.backgroundColor = `hsl(${hsl.h}, 100%, ${hsl.l}%)`; // Use Sat 100 for wheel thumb visual
            el.dataset.id = t.id;

            el.addEventListener('mousedown', (e) => {
                e.stopPropagation();
                this.selectThumb(t.id);
                this.startDrag(e, t.id);
            });
            el.addEventListener('touchstart', (e) => {
                e.stopPropagation();
                this.selectThumb(t.id);
                this.startDrag(e.touches[0], t.id);
            }, {passive: false});

            this.container.appendChild(el);
        });

        this.renderHarmonyStrip();
    }

    renderHarmonyStrip() {
        if (!this.dom.harmonyContainer) return;
        this.dom.harmonyContainer.innerHTML = '';

        this.thumbs.forEach(t => {
            const box = document.createElement('div');
            box.className = `current-color-box ${t.isBase ? 'base-box' : ''}`;
            
            const hsl = this.getHsl(t.x, t.y);
            const color = `hsl(${hsl.h}, 100%, ${hsl.l}%)`;
            box.style.backgroundColor = color;

            const textColor = this.getContrastColor(hsl.h, 100, hsl.l);
            
            if (t.isBase) {
                box.style.setProperty('--label-color', textColor);
            }

            if (this.rulerEnabled) {
                const label = document.createElement('span');
                label.className = 'color-label';
                label.textContent = `${hsl.h}°`;
                label.style.color = textColor;
                box.appendChild(label);
            }

            this.dom.harmonyContainer.appendChild(box);
        });
    }

    // --- Interaction ---
    handleWheelClick(e) {
        const baseThumb = this.thumbs.find(t => t.isBase);
        if (!baseThumb) return;

        const rect = this.container.getBoundingClientRect();
        const localX = e.clientX - rect.left;
        const localY = e.clientY - rect.top;
        
        let targetX = localX;
        let targetY = localY;
        if (this.rulerEnabled) {
            const snapped = this.snapToGrid(localX, localY);
            targetX = snapped.x;
            targetY = snapped.y;
        }

        const clamped = this.clampToCircle(targetX, targetY, 130, 130, this.circleRadius);
        baseThumb.x = clamped.x;
        baseThumb.y = clamped.y;
        this.selectedThumbId = baseThumb.id;
        
        this.notifyUpdate(baseThumb);
        
        if (this.currentRule !== 'none') this.applyHarmonyRule(this.currentRule, false);
        else this.render();
    }

    selectThumb(id) {
        this.selectedThumbId = id;
        if(!this.isDragging) this.render(); 

        const thumb = this.thumbs.find(t => t.id === id);
        if(thumb) {
            const hsl = this.getHsl(thumb.x, thumb.y);
            const color = new HSLAColor(hsl.h, 100, hsl.l, 1);
            if (thumb.isBase) {
                this.onUpdateBaseColor(color);
            } else {
                this.onSelectSecondaryColor(color);
            }
        }
    }

    startDrag(e, id) {
        this.isDragging = true;
        this.draggedThumbId = id;
    }

    onDrag(e) {
        if (!this.isDragging || !this.draggedThumbId) return;
        this.moveThumbToMouse(e.clientX, e.clientY);
    }

    onTouchDrag(e) {
        if (!this.isDragging || !this.draggedThumbId) return;
        e.preventDefault();
        this.moveThumbToMouse(e.touches[0].clientX, e.touches[0].clientY);
    }

    stopDrag() {
        this.isDragging = false;
        this.draggedThumbId = null;
    }

    moveThumbToMouse(clientX, clientY) {
        const rect = this.container.getBoundingClientRect();
        let localX = clientX - rect.left;
        let localY = clientY - rect.top;

        if (this.rulerEnabled) {
            const snapped = this.snapToGrid(localX, localY);
            localX = snapped.x;
            localY = snapped.y;
        }

        const thumb = this.thumbs.find(t => t.id === this.draggedThumbId);
        if (!thumb) return;

        const baseThumb = this.thumbs.find(t => t.isBase);

        if (thumb.isBase) {
            const clamped = this.clampToCircle(localX, localY, 130, 130, this.circleRadius);
            thumb.x = clamped.x;
            thumb.y = clamped.y;
            
            this.notifyUpdate(thumb);

            if (this.currentRule !== 'none') {
                const dx = thumb.x - this.centerPos.x;
                const dy = thumb.y - this.centerPos.y;
                let baseAngle = Math.atan2(dy, dx) * 180 / Math.PI + 90;
                if (baseAngle < 0) baseAngle += 360;
                const baseDist = Math.sqrt(dx*dx + dy*dy);

                this.thumbs.forEach(t => {
                    if (!t.isBase) {
                        let targetAngle = baseAngle + t.angleOffset;
                        let targetDist = baseDist + t.radiusOffset;
                        const pos = this.polarToCartesian(this.centerPos.x, this.centerPos.y, targetDist, targetAngle);
                        const clampedPos = this.clampToCircle(pos.x, pos.y, 130, 130, this.circleRadius);
                        t.x = clampedPos.x;
                        t.y = clampedPos.y;
                    }
                });
            }
        } else {
            thumb.x = localX;
            thumb.y = localY;
            
            const dxBase = baseThumb.x - this.centerPos.x;
            const dyBase = baseThumb.y - this.centerPos.y;
            let baseAngle = Math.atan2(dyBase, dxBase) * 180 / Math.PI + 90;
            if (baseAngle < 0) baseAngle += 360;
            const baseDist = Math.sqrt(dxBase*dxBase + dyBase*dyBase);

            const clamped = this.clampToCircle(thumb.x, thumb.y, 130, 130, this.circleRadius);
            thumb.x = clamped.x;
            thumb.y = clamped.y;

            const dxThumb = thumb.x - this.centerPos.x;
            const dyThumb = thumb.y - this.centerPos.y;
            let thumbAngle = Math.atan2(dyThumb, dxThumb) * 180 / Math.PI + 90;
            if (thumbAngle < 0) thumbAngle += 360;
            const thumbDist = Math.sqrt(dxThumb*dxThumb + dyThumb*dyThumb);

            thumb.angleOffset = thumbAngle - baseAngle;
            thumb.radiusOffset = thumbDist - baseDist;
            
            // Update UI for the secondary thumb
            const hsl = this.getHsl(thumb.x, thumb.y);
            this.onSelectSecondaryColor(new HSLAColor(hsl.h, 100, hsl.l, 1));
        }

        this.render(); 
    }

    notifyUpdate(thumb) {
        const hsl = this.getHsl(thumb.x, thumb.y);
        this.onUpdateBaseColor({
            hue: hsl.h,
            saturation: hsl.s, // Use 100 or hsl.s based on preference
            lightness: hsl.l,
            alpha: 1
        });
    }

    // --- Ruler ---
    renderRuler() {
        const ns = "http://www.w3.org/2000/svg";
        while (this.dom.rulerSvg.firstChild) {
            this.dom.rulerSvg.removeChild(this.dom.rulerSvg.firstChild);
        }

        if (!this.rulerEnabled) {
            this.dom.rulerSvg.classList.remove('active');
            return;
        }
        this.dom.rulerSvg.classList.add('active');

        for (let i = 1; i <= this.RULER_RADIUS_STEPS; i++) {
            const r = (this.circleRadius / this.RULER_RADIUS_STEPS) * i;
            if (this.rulerMode === 'lines') {
                const circle = document.createElementNS(ns, "circle");
                circle.setAttribute("cx", 130);
                circle.setAttribute("cy", 130);
                circle.setAttribute("r", r);
                circle.setAttribute("class", "ruler-circle");
                this.dom.rulerSvg.appendChild(circle);
            }
        }

        for (let deg = 0; deg < 360; deg++) {
            const isStep = deg % this.RULER_ANGLE_STEP === 0;
            if (!isStep) continue;

            const angleRad = (deg - 90) * Math.PI / 180;
            const cos = Math.cos(angleRad);
            const sin = Math.sin(angleRad);
            
            if (this.rulerMode === 'lines') {
                const line = document.createElementNS(ns, "line");
                line.setAttribute("x1", 130);
                line.setAttribute("y1", 130);
                line.setAttribute("x2", 130 + this.circleRadius * cos);
                line.setAttribute("y2", 130 + this.circleRadius * sin);
                line.setAttribute("class", "ruler-line"); 
                this.dom.rulerSvg.appendChild(line);
            } else {
                for (let i = 1; i <= this.RULER_RADIUS_STEPS; i++) {
                    const r = (this.circleRadius / this.RULER_RADIUS_STEPS) * i;
                    const cx = 130 + r * cos;
                    const cy = 130 + r * sin;
                    const dot = document.createElementNS(ns, "circle");
                    dot.setAttribute("cx", cx);
                    dot.setAttribute("cy", cy);
                    dot.setAttribute("r", 1.5);
                    dot.setAttribute("class", "ruler-dot");
                    this.dom.rulerSvg.appendChild(dot);
                }
            }

            const innerR = this.circleRadius - 4;
            const outerR = this.circleRadius;
            const marker = document.createElementNS(ns, "line");
            marker.setAttribute("x1", 130 + innerR * cos);
            marker.setAttribute("y1", 130 + innerR * sin);
            marker.setAttribute("x2", 130 + outerR * cos);
            marker.setAttribute("y2", 130 + outerR * sin);
            marker.setAttribute("class", "ruler-marker");
            this.dom.rulerSvg.appendChild(marker);

            if (deg % this.RULER_MAIN_ANGLE_STEP === 0) {
                const text = document.createElementNS(ns, "text");
                const textRad = (deg - 90) * Math.PI / 180;
                const tx = 130 + this.NUMBER_RADIUS * Math.cos(textRad);
                const ty = 130 + this.NUMBER_RADIUS * Math.sin(textRad);
                text.setAttribute("x", tx);
                text.setAttribute("y", ty);
                text.setAttribute("class", "ruler-number");
                text.textContent = deg;
                this.dom.rulerSvg.appendChild(text);
            }
        }
    }

    setRuler(enabled, mode) {
        this.rulerEnabled = enabled;
        this.rulerMode = mode;
        this.renderRuler();
        this.renderHarmonyStrip();
    }

    getContrastColor(h, s, l) {
        const rgb = this.hslToRgb(h, 100, l); // Use sat 100 for wheel contrast
        const lum = 0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b;
        const lum255 = lum / 255;
        if (lum255 > 0.55) return 'rgba(0,0,0,0.8)';
        else return 'rgba(255,255,255,0.9)';
    }

    hslToRgb(h, s, l) {
        h /= 360; s /= 100; l /= 100;
        let r, g, b;
        if (s === 0) { r = g = b = l; } else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1; if (t > 1) t -= 1;
                if (t < 1/6) return p + (q - p) * 6 * t;
                if (t < 1/2) return q;
                if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
                return p;
            };
            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1/3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1/3);
        }
        return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
    }
}