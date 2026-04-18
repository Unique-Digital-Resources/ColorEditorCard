import CWBase from './CWBase.js';
import HSLAColor from '../utils/HSLAColor.js';
import RuleManager from '../harmony/RuleManager.js';

export default class CWCircle extends CWBase {
    constructor(containerId, options = {}) {
        super(containerId, options);
        this.onharmonychange = options.onharmonychange || null;

        this.harmonyMode = false;
        this.harmonyThumbs = [];
        this.selectedHarmonyThumbId = null;
        this.isDraggingHarmonyThumb = false;
        this.draggedHarmonyThumbId = null;
        this.currentHarmonyRule = 'none';
        this.rulerEnabled = false;
        this.rulerMode = 'lines';

        this._onHarmonyMouseMove = null;
        this._onHarmonyMouseUp = null;
        this._onHarmonyTouchMove = null;
        this._onHarmonyTouchEnd = null;

        // Use shared RuleManager if provided (from ColorWheel), else create new
        this.ruleManager = options.ruleManager || new RuleManager();

        this.init();
    }

    init() {
        this.setupContainer();
        this.renderStructure();
        this.bindEvents();
        this.updateVisuals();
    }

    // --- Resize: rescale thumb positions before DOM rebuild ---

    /**
     * Scale all harmony thumb x,y from old center/size to new center/size.
     * Called by CWBase._rerender before innerHTML is cleared.
     */
    _beforeRerender(oldSize) {
        if (!oldSize || !this.harmonyMode || this.harmonyThumbs.length === 0) return;

        const oldCenter = oldSize / 2;
        const newCenter = this.size / 2;
        const scale = this.size / oldSize;

        this.harmonyThumbs.forEach(t => {
            t.x = newCenter + (t.x - oldCenter) * scale;
            t.y = newCenter + (t.y - oldCenter) * scale;
        });
    }

    renderStructure() {
        const center = this.getCenter();
        const outerRadius = this.getOuterRadius();
        const radius = outerRadius * 0.9;

        this.createCircleLayer(center, radius);
        this.createHarmonySVGLayers();

        this.dom.pickerThumb = this.createThumb('cw-picker-thumb');

        this.dom.circleDiv = this.container.querySelector('.cw-circle-layer');
        this.dom.rulerSvg = this.container.querySelector('#ruler-svg');
        this.dom.wheelLines = this.container.querySelector('#wheel-lines');
    }

    createCircleLayer(center, radius) {
        const div = document.createElement('div');
        div.className = 'cw-circle-layer';
        div.style.top = `${center - radius}px`;
        div.style.left = `${center - radius}px`;
        div.style.width = `${radius * 2}px`;
        div.style.height = `${radius * 2}px`;
        div.style.background = `radial-gradient(circle, white 0%, transparent 70%), conic-gradient(from 0deg, hsl(0,100%,50%), hsl(60,100%,50%), hsl(120,100%,50%), hsl(180,100%,50%), hsl(240,100%,50%), hsl(300,100%,50%), hsl(360,100%,50%))`;
        this.container.appendChild(div);
    }

    createHarmonySVGLayers() {
        const size = this.size;
        const ns = "http://www.w3.org/2000/svg";

        const rulerSvg = document.createElementNS(ns, "svg");
        rulerSvg.setAttribute("id", "ruler-svg");
        rulerSvg.setAttribute("width", size);
        rulerSvg.setAttribute("height", size);
        rulerSvg.setAttribute("viewBox", `0 0 ${size} ${size}`);
        this.container.appendChild(rulerSvg);

        const wheelLines = document.createElementNS(ns, "svg");
        wheelLines.setAttribute("id", "wheel-lines");
        wheelLines.setAttribute("width", size);
        wheelLines.setAttribute("height", size);
        wheelLines.setAttribute("viewBox", `0 0 ${size} ${size}`);
        this.container.appendChild(wheelLines);
    }

    bindEvents() {
        this.container.addEventListener('mousedown', (e) => {
            if (this.disabled) return;
            if (this.harmonyMode && (e.target.classList.contains('harmony-thumb') || e.target.classList.contains('harmony-base-thumb'))) {
                return;
            }
            if (this.harmonyMode && e.target.classList.contains('cw-thumb')) {
                return;
            }
            if (this.harmonyMode) {
                this.handleHarmonyWheelClick(e.clientX, e.clientY);
                return;
            }
            this.isDraggingPicker = true;
            this.handleCircle(e.clientX, e.clientY);
        });

        this._onMouseMove = (e) => {
            if (this.disabled) return;
            if (this.isDraggingHarmonyThumb) {
                this.moveHarmonyThumbToMouse(e.clientX, e.clientY);
            } else if (this.isDraggingPicker) {
                this.handleCircle(e.clientX, e.clientY);
            }
        };
        this._onMouseUp = () => {
            this.isDraggingPicker = false;
            this.isDraggingHarmonyThumb = false;
            this.draggedHarmonyThumbId = null;
        };
        window.addEventListener('mousemove', this._onMouseMove);
        window.addEventListener('mouseup', this._onMouseUp);

        this.container.addEventListener('touchstart', (e) => {
            if (this.disabled) return;
            if (this.harmonyMode && (e.target.classList.contains('harmony-thumb') || e.target.classList.contains('harmony-base-thumb'))) {
                return;
            }
            if (this.harmonyMode && e.target.classList.contains('cw-thumb')) {
                return;
            }
            if (this.harmonyMode) {
                e.preventDefault();
                this.handleHarmonyWheelClick(e.touches[0].clientX, e.touches[0].clientY);
                return;
            }
            e.preventDefault();
            this.isDraggingPicker = true;
            this.handleCircle(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: false });

        this._onTouchMove = (e) => {
            if (this.isDraggingHarmonyThumb || this.isDraggingPicker) {
                e.preventDefault();
                if (this.isDraggingHarmonyThumb) {
                    this.moveHarmonyThumbToMouse(e.touches[0].clientX, e.touches[0].clientY);
                } else if (this.isDraggingPicker) {
                    this.handleCircle(e.touches[0].clientX, e.touches[0].clientY);
                }
            }
        };
        this._onTouchEnd = () => {
            this.isDraggingPicker = false;
            this.isDraggingHarmonyThumb = false;
            this.draggedHarmonyThumbId = null;
        };
        window.addEventListener('touchmove', this._onTouchMove, { passive: false });
        window.addEventListener('touchend', this._onTouchEnd);
    }

    handleCircle(cx, cy) {
        const { x, y } = this.getRelativeCoords(cx, cy);
        const center = this.getCenter();
        const outerRadius = this.getOuterRadius();
        const radius = outerRadius * 0.9;
        const dx = x - center, dy = y - center;
        const dist = Math.min(Math.sqrt(dx * dx + dy * dy), radius);
        const angle = Math.atan2(dy, dx);
        const h = (angle * 180 / Math.PI + 90 + 360) % 360;
        const s = (dist / radius) * 100;
        this.updateColor({ hue: h, saturation: s, lightness: null });
    }

    handlePickerStart() { /* not used in circle mode */ }
    handlePickerMove() { /* not used in circle mode */ }

    updateVisuals() {
        const center = this.getCenter();
        const outerRadius = this.getOuterRadius();
        const radius = outerRadius * 0.9;

        if (this.dom.pickerThumb) {
            this.dom.pickerThumb.style.display = this.harmonyMode ? 'none' : 'block';
        }

        if (!this.harmonyMode) {
            if (this.dom.pickerThumb) {
                const { hue, saturation } = this.renderColor;
                const angleRad = (hue - 90.0) * Math.PI / 180.0;
                const dist = (saturation / 100) * radius;
                const px = center + dist * Math.cos(angleRad);
                const py = center + dist * Math.sin(angleRad);
                this.dom.pickerThumb.style.left = `${px}px`;
                this.dom.pickerThumb.style.top = `${py}px`;
                this.dom.pickerThumb.style.backgroundColor = this.renderColor.toCss();
            }
        }

        if (this.harmonyMode) {
            this.renderHarmonyThumbs();
            this.renderHarmonyLines();
            this.renderRuler();
        }
    }

    getCircleRadius() {
        return (this.getCenter() - 10) * 0.9;
    }

    getHSAtCircle(x, y) {
        const center = this.getCenter();
        const radius = this.getCircleRadius();
        const dx = x - center;
        const dy = y - center;
        let theta = Math.atan2(dy, dx);
        theta += Math.PI / 2;
        let degrees = theta * 180 / Math.PI;
        if (degrees < 0) degrees += 360;
        const dist = Math.sqrt(dx * dx + dy * dy);
        let sat = (dist / radius) * 100;
        sat = Math.max(0, Math.min(100, sat));
        return { h: Math.round(degrees), s: Math.round(sat) };
    }

    getHSLAtCircle(x, y) {
        const hs = this.getHSAtCircle(x, y);
        const center = this.getCenter();
        const radius = this.getCircleRadius();
        const dx = x - center;
        const dy = y - center;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const effectiveDist = Math.min(dist, radius);
        let lightness = Math.max(30, Math.min(60, 50 + (radius - effectiveDist) / 10));
        return { h: hs.h, s: hs.s, l: Math.round(lightness) };
    }

    getColorForThumb(thumb) {
        const hs = this.getHSAtCircle(thumb.x, thumb.y);
        const l = thumb.lightness != null ? thumb.lightness : 50;
        const a = thumb.alpha != null ? thumb.alpha : 1;
        return `hsla(${hs.h}, ${hs.s}%, ${l}%, ${a})`;
    }

    getThumbHSLA(thumb) {
        const hs = this.getHSAtCircle(thumb.x, thumb.y);
        const l = thumb.lightness != null ? thumb.lightness : 50;
        const a = thumb.alpha != null ? thumb.alpha : 1;
        return { h: hs.h, s: hs.s, l: l, a: a };
    }

    getColorAtCircle(x, y) {
        const hsl = this.getHSLAtCircle(x, y);
        return `hsl(${hsl.h}, 100%, ${hsl.l}%)`;
    }

    // --- Harmony Mode ---
    activateHarmonyMode(baseColor) {
        this.harmonyMode = true;
        const center = this.getCenter();
        const radius = this.getCircleRadius();

        const angle = (baseColor.hue - 90.0) * Math.PI / 180.0;
        const dist = (baseColor.saturation / 100) * radius;
        const baseX = center + dist * Math.cos(angle);
        const baseY = center + dist * Math.sin(angle);

        const baseThumb = {
            id: this.uid(), x: baseX, y: baseY,
            isBase: true, angleOffset: 0, radiusOffset: 0,
            lightness: baseColor.lightness,
            alpha: baseColor.alpha
        };

        const offsetAngle = baseColor.hue + 30;
        const offsetAngleRad = (offsetAngle - 90.0) * Math.PI / 180.0;
        const nonBaseX = center + dist * Math.cos(offsetAngleRad);
        const nonBaseY = center + dist * Math.sin(offsetAngleRad);

        const nonBaseThumb = {
            id: this.uid(), x: nonBaseX, y: nonBaseY,
            isBase: false, angleOffset: 30, radiusOffset: 0,
            lightness: 50,
            alpha: 1
        };

        this.harmonyThumbs = [baseThumb, nonBaseThumb];
        this.selectedHarmonyThumbId = baseThumb.id;

        this.updateVisuals();
        this.notifyHarmonyChange();
    }

    deactivateHarmonyMode() {
        const baseThumb = this.harmonyThumbs.find(t => t.isBase);
        if (baseThumb) {
            const hsla = this.getThumbHSLA(baseThumb);
            this.renderColor = new HSLAColor(hsla.h, hsla.s, hsla.l, hsla.a);
        }

        this.harmonyMode = false;
        this.harmonyThumbs = [];
        this.selectedHarmonyThumbId = null;
        this.currentHarmonyRule = 'none';
        this.rulerEnabled = false;

        const thumbs = this.container.querySelectorAll('.harmony-thumb, .harmony-base-thumb');
        thumbs.forEach(t => t.remove());

        if (this.dom.wheelLines) this.dom.wheelLines.innerHTML = '';
        if (this.dom.rulerSvg) {
            this.dom.rulerSvg.innerHTML = '';
            this.dom.rulerSvg.classList.remove('active');
        }

        this.updateVisuals();
        if (this.onchange) this.onchange(this.renderColor);
    }

    handleHarmonyWheelClick(cx, cy) {
        const baseThumb = this.harmonyThumbs.find(t => t.isBase);
        if (!baseThumb) return;

        const { x, y } = this.getRelativeCoords(cx, cy);
        const center = this.getCenter();
        const radius = this.getCircleRadius();

        let targetX = x, targetY = y;
        if (this.rulerEnabled) {
            const snapped = this.snapToGrid(x, y);
            targetX = snapped.x;
            targetY = snapped.y;
        }

        const clamped = this.clampToCircle(targetX, targetY, center, center, radius);
        baseThumb.x = clamped.x;
        baseThumb.y = clamped.y;
        this.selectedHarmonyThumbId = baseThumb.id;

        if (this.currentHarmonyRule !== 'none') {
            this.applyHarmonyRule(this.currentHarmonyRule);
        } else {
            this.renderHarmonyThumbs();
            this.renderHarmonyLines();
            this.notifyHarmonyChange();
        }
    }

    renderHarmonyThumbs() {
        const existingThumbs = this.container.querySelectorAll('.harmony-thumb, .harmony-base-thumb');
        existingThumbs.forEach(el => el.remove());

        this.harmonyThumbs.forEach(thumb => {
            const el = document.createElement('div');
            const isSelected = this.selectedHarmonyThumbId === thumb.id;
            el.className = `cw-thumb ${thumb.isBase ? 'harmony-base-thumb' : 'harmony-thumb'} ${isSelected ? 'selected' : ''}`;
            el.style.left = `${thumb.x}px`;
            el.style.top = `${thumb.y}px`;
            el.style.backgroundColor = this.getColorForThumb(thumb);
            el.dataset.id = thumb.id;

            el.addEventListener('mousedown', (e) => {
                e.stopPropagation();
                this.selectHarmonyThumb(thumb.id);
                this.startHarmonyDrag(thumb.id);
            });
            el.addEventListener('touchstart', (e) => {
                e.stopPropagation();
                this.selectHarmonyThumb(thumb.id);
                this.startHarmonyDrag(thumb.id);
            }, { passive: false });

            this.container.appendChild(el);
        });
    }

    renderHarmonyLines() {
        if (!this.dom.wheelLines) return;
        this.dom.wheelLines.innerHTML = '';
        const center = this.getCenter();

        this.harmonyThumbs.forEach(thumb => {
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', center);
            line.setAttribute('y1', center);
            line.setAttribute('x2', thumb.x);
            line.setAttribute('y2', thumb.y);
            this.dom.wheelLines.appendChild(line);
        });
    }

    selectHarmonyThumb(id) {
        this.selectedHarmonyThumbId = id;
        this.renderHarmonyThumbs();
        this.notifyHarmonyChange();

        const selectedThumb = this.getSelectedHarmonyThumb();
        if (selectedThumb && this.onchange) {
            const hsla = this.getThumbHSLA(selectedThumb);
            this.onchange(new HSLAColor(hsla.h, hsla.s, hsla.l, hsla.a));
        }
    }

    startHarmonyDrag(id) {
        this.isDraggingHarmonyThumb = true;
        this.draggedHarmonyThumbId = id;
    }

    moveHarmonyThumbToMouse(cx, cy) {
        const thumb = this.harmonyThumbs.find(t => t.id === this.draggedHarmonyThumbId);
        if (!thumb) return;

        let { x, y } = this.getRelativeCoords(cx, cy);
        const center = this.getCenter();
        const radius = this.getCircleRadius();

        if (this.rulerEnabled) {
            const snapped = this.snapToGrid(x, y);
            x = snapped.x;
            y = snapped.y;
        }

        const baseThumb = this.harmonyThumbs.find(t => t.isBase);

        if (thumb.isBase) {
            const clamped = this.clampToCircle(x, y, center, center, radius);
            thumb.x = clamped.x;
            thumb.y = clamped.y;

            if (this.currentHarmonyRule !== 'none') {
                const dx = thumb.x - center;
                const dy = thumb.y - center;
                let baseAngle = Math.atan2(dy, dx) * 180 / Math.PI + 90;
                if (baseAngle < 0) baseAngle += 360;
                const baseDist = Math.sqrt(dx * dx + dy * dy);

                this.harmonyThumbs.forEach(t => {
                    if (!t.isBase) {
                        let targetAngle = baseAngle + t.angleOffset;
                        let targetDist = baseDist + t.radiusOffset;
                        const pos = this.polarToCartesian(center, center, targetDist, targetAngle);
                        const clampedPos = this.clampToCircle(pos.x, pos.y, center, center, radius);
                        t.x = clampedPos.x;
                        t.y = clampedPos.y;
                    }
                });
            }
        } else {
            // Calculate base thumb data
            if (!baseThumb) return;

            const dxBase = baseThumb.x - center;
            const dyBase = baseThumb.y - center;
            let baseAngle = Math.atan2(dyBase, dxBase) * 180 / Math.PI + 90;
            if (baseAngle < 0) baseAngle += 360;
            const baseDist = Math.sqrt(dxBase * dxBase + dyBase * dyBase);

            // Calculate proposed new thumb position
            const clampedInput = this.clampToCircle(x, y, center, center, radius);
            let newThumbX = clampedInput.x;
            let newThumbY = clampedInput.y;

            const dxThumb = newThumbX - center;
            const dyThumb = newThumbY - center;
            let thumbAngle = Math.atan2(dyThumb, dxThumb) * 180 / Math.PI + 90;
            if (thumbAngle < 0) thumbAngle += 360;
            const thumbDist = Math.sqrt(dxThumb * dxThumb + dyThumb * dyThumb);

            // Store raw offset values before constraint
            let angleOffset = thumbAngle - baseAngle;
            let radiusOffset = thumbDist - baseDist;
            thumb.angleOffset = angleOffset;
            thumb.radiusOffset = radiusOffset;

            // Apply rule-based constraint if a rule is active
            if (this.currentHarmonyRule !== 'none') {
                const nonBaseThumbs = this.harmonyThumbs.filter(t => !t.isBase);
                const thumbIndex = nonBaseThumbs.findIndex(t => t.id === thumb.id);

                const constrainedPos = this.ruleManager.constrainThumb(
                    baseThumb,
                    { x: newThumbX, y: newThumbY, angleOffset: thumb.angleOffset, radiusOffset: thumb.radiusOffset },
                    center,
                    center,
                    nonBaseThumbs.length,
                    thumbIndex
                );

                // constrainedPos is already {x, y}
                thumb.x = constrainedPos.x;
                thumb.y = constrainedPos.y;

                // Update offsets to reflect constraint
                const dxThumb = thumb.x - center;
                const dyThumb = thumb.y - center;
                let constrainedAngle = Math.atan2(dyThumb, dxThumb) * 180 / Math.PI + 90;
                if (constrainedAngle < 0) constrainedAngle += 360;
                const constrainedDist = Math.sqrt(dxThumb*dxThumb + dyThumb*dyThumb);
                thumb.angleOffset = constrainedAngle - baseAngle;
                thumb.radiusOffset = constrainedDist - baseDist;
            } else {
                thumb.x = newThumbX;
                thumb.y = newThumbY;
            }
        }

        this.renderHarmonyThumbs();
        this.renderHarmonyLines();
        this.notifyHarmonyChange();

        if (this.draggedHarmonyThumbId === this.selectedHarmonyThumbId && this.onchange) {
            const hsla = this.getThumbHSLA(thumb);
            this.onchange(new HSLAColor(hsla.h, hsla.s, hsla.l, hsla.a));
        }
    }

    snapToGrid(x, y) {
        const center = this.getCenter();
        const radius = this.getCircleRadius();
        const RULER_ANGLE_STEP = 10;
        const RULER_RADIUS_STEPS = 5;

        const dx = x - center;
        const dy = y - center;
        let dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 1) return { x: center, y: center };

        let angleDeg = Math.atan2(dy, dx) * 180 / Math.PI + 90;
        if (angleDeg < 0) angleDeg += 360;
        const snappedAngleDeg = Math.round(angleDeg / RULER_ANGLE_STEP) * RULER_ANGLE_STEP;

        const ringSize = radius / RULER_RADIUS_STEPS;
        const snappedDist = Math.round(dist / ringSize) * ringSize;

        return this.polarToCartesian(center, center, snappedDist, snappedAngleDeg);
    }

    updateHarmonyThumbFromPreview(thumbData) {
        // Update a thumb's position on the wheel when its color is changed from preview
        const thumb = this.harmonyThumbs.find(t => t.h === undefined || t === thumbData);
        // Find by matching current position or by index
        const idx = this.harmonyThumbs.findIndex(t => 
            t.isBase === thumbData.isBase && 
            Math.abs(t.x - (thumbData.x || 0)) < 100
        );
        // Use the selected thumb or the base thumb
        const target = this.getSelectedHarmonyThumb() || this.harmonyThumbs.find(t => t.isBase);
        if (target) {
            const center = this.getCenter();
            const radius = this.getCircleRadius();
            const angle = (thumbData.h - 90.0) * Math.PI / 180.0;
            const dist = (thumbData.s / 100) * radius;
            target.x = center + dist * Math.cos(angle);
            target.y = center + dist * Math.sin(angle);
            target.lightness = thumbData.l;
            target.alpha = thumbData.a || 1;
            this.renderHarmonyThumbs();
            this.renderHarmonyLines();
            this.notifyHarmonyChange();
        }
    }

    notifyHarmonyChange() {
        if (this.onharmonychange) {
            // Sort so base thumb comes first
            const sortedThumbs = [...this.harmonyThumbs].sort((a, b) => {
                if (a.isBase) return -1;
                if (b.isBase) return 1;
                return 0;
            });
            this.onharmonychange({
                thumbs: sortedThumbs.map(t => {
                    const hsla = this.getThumbHSLA(t);
                    return { h: hsla.h, s: hsla.s, l: hsla.l, a: hsla.a, isBase: t.isBase };
                }),
                rulerEnabled: this.rulerEnabled,
                rule: this.currentHarmonyRule
            });
        }
    }

    applyHarmonyRule(rule) {
        this.currentHarmonyRule = rule;
        this.ruleManager.setCurrentRule(rule);
        const baseThumb = this.harmonyThumbs.find(t => t.isBase);
        if (!baseThumb) return;

        if (rule === 'none') {
            this.renderHarmonyThumbs();
            this.renderHarmonyLines();
            this.notifyHarmonyChange();
            return;
        }

        const center = this.getCenter();
        this.harmonyThumbs = this.ruleManager.applyRuleToThumbs(baseThumb, center, center);

        // Update selected thumb to the newly created base thumb
        const newBase = this.harmonyThumbs.find(t => t.isBase);
        if (newBase) {
            this.selectedHarmonyThumbId = newBase.id;
        }

        this.renderHarmonyThumbs();
        this.renderHarmonyLines();
        this.notifyHarmonyChange();
    }

    setBaseHarmonyThumb() {
        if (!this.selectedHarmonyThumbId) return;
        this.harmonyThumbs.forEach(t => t.isBase = (t.id === this.selectedHarmonyThumbId));
        if (this.currentHarmonyRule !== 'none') {
            this.applyHarmonyRule(this.currentHarmonyRule);
        } else {
            this.renderHarmonyThumbs();
            this.notifyHarmonyChange();
        }
    }

    removeSelectedHarmonyThumb() {
        if (!this.selectedHarmonyThumbId) return;
        const index = this.harmonyThumbs.findIndex(t => t.id === this.selectedHarmonyThumbId);
        if (index > -1) {
            const wasBase = this.harmonyThumbs[index].isBase;
            this.harmonyThumbs.splice(index, 1);
            if (wasBase && this.harmonyThumbs.length > 0) {
                this.harmonyThumbs[0].isBase = true;
            }
            this.selectedHarmonyThumbId = null;
            this.renderHarmonyThumbs();
            this.renderHarmonyLines();
            this.notifyHarmonyChange();
        }
    }

    addNewHarmonyThumb() {
        if (this.currentHarmonyRule !== 'none') {
            this.currentHarmonyRule = 'none';
            this.ruleManager.setCurrentRule('none');
        }
        const baseThumb = this.harmonyThumbs.find(t => t.isBase);
        if (!baseThumb) return;
        this.harmonyThumbs.push({
            id: this.uid(),
            x: baseThumb.x + 20,
            y: baseThumb.y,
            isBase: false,
            angleOffset: 0,
            radiusOffset: 0,
            lightness: 50,
            alpha: 1
        });
        this.renderHarmonyThumbs();
        this.renderHarmonyLines();
        this.notifyHarmonyChange();
    }

    getSelectedHarmonyThumb() {
        if (!this.selectedHarmonyThumbId) return null;
        return this.harmonyThumbs.find(t => t.id === this.selectedHarmonyThumbId);
    }

    updateSelectedHarmonyThumbLightness(lightness) {
        const selectedThumb = this.getSelectedHarmonyThumb();
        if (!selectedThumb) return;

        selectedThumb.lightness = Math.max(0, Math.min(100, lightness));

        this.renderHarmonyThumbs();
        this.notifyHarmonyChange();

        if (this.onchange) {
            const hsla = this.getThumbHSLA(selectedThumb);
            this.onchange(new HSLAColor(hsla.h, hsla.s, hsla.l, hsla.a));
        }
    }

    updateSelectedHarmonyThumbAlpha(alpha) {
        const selectedThumb = this.getSelectedHarmonyThumb();
        if (!selectedThumb) return;

        selectedThumb.alpha = Math.max(0, Math.min(1, alpha));

        this.renderHarmonyThumbs();
        this.notifyHarmonyChange();

        if (this.onchange) {
            const hsla = this.getThumbHSLA(selectedThumb);
            this.onchange(new HSLAColor(hsla.h, hsla.s, hsla.l, hsla.a));
        }
    }

    getBaseHarmonyColor() {
        const baseThumb = this.harmonyThumbs.find(t => t.isBase);
        if (baseThumb) {
            const hsla = this.getThumbHSLA(baseThumb);
            return { h: hsla.h, s: hsla.s, l: hsla.l };
        }
        return null;
    }

    getHarmonyData() {
        return {
            thumbs: this.harmonyThumbs.map(t => {
                const hsla = this.getThumbHSLA(t);
                return {
                    h: hsla.h, s: hsla.s, l: hsla.l, a: hsla.a,
                    x: t.x, y: t.y,
                    isBase: t.isBase,
                    angleOffset: t.angleOffset,
                    radiusOffset: t.radiusOffset
                };
            }),
            rule: this.currentHarmonyRule,
            rulerEnabled: this.rulerEnabled,
            rulerMode: this.rulerMode
        };
    }

    loadHarmony(harmonyData) {
        this.harmonyMode = true;
        this.harmonyThumbs = harmonyData.thumbs.map(t => ({
            id: this.uid(), x: t.x, y: t.y,
            isBase: t.isBase,
            angleOffset: t.angleOffset || 0,
            radiusOffset: t.radiusOffset || 0,
            lightness: t.l != null ? t.l : 50,
            alpha: t.a != null ? t.a : 1
        }));
        this.currentHarmonyRule = harmonyData.rule || 'none';
        this.ruleManager.setCurrentRule(this.currentHarmonyRule);
        this.rulerEnabled = harmonyData.rulerEnabled || false;
        this.rulerMode = harmonyData.rulerMode || 'lines';

        const baseThumb = this.harmonyThumbs.find(t => t.isBase);
        if (baseThumb) this.selectedHarmonyThumbId = baseThumb.id;

        this.updateVisuals();
        this.notifyHarmonyChange();
    }

    // --- Ruler ---
    toggleLinesMode() {
        if (this.rulerEnabled && this.rulerMode === 'lines') {
            this.rulerEnabled = false;
            this.rulerMode = 'none';
        } else {
            this.rulerMode = 'lines';
            this.rulerEnabled = true;
        }
        this.renderRuler();
        this.notifyHarmonyChange();
    }

    toggleDotsMode() {
        if (this.rulerEnabled && this.rulerMode === 'dots') {
            this.rulerEnabled = false;
            this.rulerMode = 'none';
        } else {
            this.rulerMode = 'dots';
            this.rulerEnabled = true;
        }
        this.renderRuler();
        this.notifyHarmonyChange();
    }

    renderRuler() {
        if (!this.dom.rulerSvg) return;
        const ns = "http://www.w3.org/2000/svg";
        this.dom.rulerSvg.innerHTML = '';

        if (!this.rulerEnabled) {
            this.dom.rulerSvg.classList.remove('active');
            return;
        }
        this.dom.rulerSvg.classList.add('active');

        const size = this.size;
        const center = size / 2;
        const radius = this.getCircleRadius();
        const RULER_ANGLE_STEP = 10;
        const RULER_MAIN_ANGLE_STEP = 30;
        const RULER_RADIUS_STEPS = 5;
        const NUMBER_RADIUS = radius + 12;

        for (let i = 1; i <= RULER_RADIUS_STEPS; i++) {
            const r = (radius / RULER_RADIUS_STEPS) * i;
            if (this.rulerMode === 'lines') {
                const circle = document.createElementNS(ns, "circle");
                circle.setAttribute("cx", center);
                circle.setAttribute("cy", center);
                circle.setAttribute("r", r);
                circle.setAttribute("class", "ruler-circle");
                this.dom.rulerSvg.appendChild(circle);
            }
        }

        for (let deg = 0; deg < 360; deg++) {
            if (deg % RULER_ANGLE_STEP !== 0) continue;
            const angleRad = (deg - 90) * Math.PI / 180;
            const cos = Math.cos(angleRad);
            const sin = Math.sin(angleRad);

            if (this.rulerMode === 'lines') {
                const line = document.createElementNS(ns, "line");
                line.setAttribute("x1", center);
                line.setAttribute("y1", center);
                line.setAttribute("x2", center + radius * cos);
                line.setAttribute("y2", center + radius * sin);
                line.setAttribute("class", "ruler-line");
                this.dom.rulerSvg.appendChild(line);
            } else {
                for (let i = 1; i <= RULER_RADIUS_STEPS; i++) {
                    const r = (radius / RULER_RADIUS_STEPS) * i;
                    const dot = document.createElementNS(ns, "circle");
                    dot.setAttribute("cx", center + r * cos);
                    dot.setAttribute("cy", center + r * sin);
                    dot.setAttribute("r", 1.5);
                    dot.setAttribute("class", "ruler-dot");
                    this.dom.rulerSvg.appendChild(dot);
                }
            }

            const innerR = radius - 4;
            const marker = document.createElementNS(ns, "line");
            marker.setAttribute("x1", center + innerR * cos);
            marker.setAttribute("y1", center + innerR * sin);
            marker.setAttribute("x2", center + radius * cos);
            marker.setAttribute("y2", center + radius * sin);
            marker.setAttribute("class", "ruler-marker");
            this.dom.rulerSvg.appendChild(marker);

            if (deg % RULER_MAIN_ANGLE_STEP === 0) {
                const text = document.createElementNS(ns, "text");
                const tx = center + NUMBER_RADIUS * cos;
                const ty = center + NUMBER_RADIUS * sin;
                text.setAttribute("x", tx);
                text.setAttribute("y", ty);
                text.setAttribute("class", "ruler-number");
                text.textContent = deg;
                this.dom.rulerSvg.appendChild(text);
            }
        }
    }

    getRulerState() {
        return { enabled: this.rulerEnabled, mode: this.rulerMode };
    }

    destroy() {
        super.destroy();
        this.harmonyThumbs = [];
        this.selectedHarmonyThumbId = null;
    }
}