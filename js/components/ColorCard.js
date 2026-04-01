import HSLAColor from '../utils/HSLAColor.js';
import ColorWheel from './ColorWheel.js';
import ColorPreviewBox from './ColorPreviewBox.js';
import ColorSliders from './ColorSliders.js';
import PlateSystem from './PlateSystem.js';
import ModeToggles from './ModeToggles.js';

export default class ColorCard {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        if (!this.container) throw new Error(`Container #${containerId} not found`);

        this.color = options.initialColor || new HSLAColor(0, 100, 50, 1);
        this.mode = options.mode || "WheelTriangle";
        this.isEditingHex = false;
        this.harmonyMode = false;

        this.dom = {};

        this.init();
    }

    init() {
        this.renderStructure();
        this.initChildren();
        this.updateUI();
    }

    renderStructure() {
        this.container.className = 'color-card';
        this.container.innerHTML = `
            <div class="mode-toggles" id="${this.container.id}-toggles"></div>

            <div class="visual-wrapper" id="${this.container.id}-visual-wrapper">
                <div id="${this.container.id}-wheel"></div>
                <button class="btn-new-thumb hidden" id="${this.container.id}-new-thumb">
                    <span class="mdi mdi-plus"></span>
                </button>
            </div>

            <div id="${this.container.id}-ranges"></div>

            <div class="harmony-section hidden" id="${this.container.id}-harmony-section">
                <div id="${this.container.id}-current-harmony-box" class="current-harmony-container"></div>

                <div class="harmony-settings">
                    <select id="${this.container.id}-harmony-rule-select">
                        <option value="none">Manual</option>
                        <option value="complementary">Comp</option>
                        <option value="analogous">Analog</option>
                        <option value="triadic">Triad</option>
                        <option value="split-complementary">Split</option>
                        <option value="tetradic">Tetrad</option>
                    </select>
                    <button id="${this.container.id}-btn-toggle-lines" class="ruler-btn btn-ruler" title="Ruler Lines Mode">
                        <span class="mdi mdi-ruler"></span>
                    </button>
                    <button id="${this.container.id}-btn-toggle-dots" class="ruler-btn btn-dots" title="Ruler Dots Mode">
                        <span class="mdi mdi-border-all"></span>
                    </button>
                    <button id="${this.container.id}-btn-set-base" class="btn-base" title="Set as Base">
                        <span class="mdi mdi-flag-outline"></span>
                    </button>
                    <button id="${this.container.id}-btn-remove-color" class="btn-remove" title="Remove Thumb">
                        <span class="mdi mdi-delete-outline"></span>
                    </button>
                </div>
            </div>

            <div class="color-info-box" id="${this.container.id}-preview"></div>

            <div class="plate-system" id="${this.container.id}-plates"></div>
        `;

        this.dom.visualWrapper = this.container.querySelector(`#${this.container.id}-visual-wrapper`);
        this.dom.newThumbBtn = this.container.querySelector(`#${this.container.id}-new-thumb`);
        this.dom.harmonySection = this.container.querySelector(`#${this.container.id}-harmony-section`);
    }

    initChildren() {
        // Component 1: Mode Toggles
        this.modeToggles = new ModeToggles(`${this.container.id}-toggles`, {
            mode: this.mode,
            onmodechange: (newMode) => this.setMode(newMode)
        });

        // Component 2: Color Sliders (extracted)
        this.colorSliders = new ColorSliders(`${this.container.id}-ranges`, {
            oninput: (key, val) => this.handleSliderInput(key, val)
        });

        // Component 3: Color Preview
        this.colorPreview = new ColorPreviewBox(`${this.container.id}-preview`, {
            initialColor: this.color,
            oncolorchange: (color) => this.updateColor(color)
        });

        // Component 4: Plate System
        this.plateSystem = new PlateSystem(`${this.container.id}-plates`, {
            colorCard: this
        });

        // Component 5: Wheel (facade)
        this.colorWheel = new ColorWheel(`${this.container.id}-wheel`, {
            mode: this.mode,
            value: this.color,
            onchange: (c) => {
                // Use c.alpha so harmony thumb alpha changes propagate
                this.color = new HSLAColor(c.hue, c.saturation, c.lightness, c.alpha);
                this.updateUI(false);
            },
            onharmonychange: (harmonyData) => {
                this.updateHarmonyUI(harmonyData);
            }
        });

        this.bindEvents();
    }

    bindEvents() {
        // New Thumb Button
        this.dom.newThumbBtn.addEventListener('click', () => {
            if (this.harmonyMode) {
                if (this.colorWheel) this.colorWheel.addNewHarmonyThumb();
            } else {
                this.activateHarmonyMode();
            }
        });

        // Harmony Controls
        this.bindHarmonyControls();
    }

    handleSliderInput(key, val) {
        // In harmony mode, update selected thumb's per-thumb properties
        if (this.harmonyMode && this.colorWheel) {
            const selectedThumb = this.colorWheel.getSelectedHarmonyThumb();
            if (selectedThumb) {
                if (key === 'light') {
                    this.colorWheel.updateSelectedHarmonyThumbLightness(parseFloat(val));
                } else if (key === 'alpha') {
                    this.colorWheel.updateSelectedHarmonyThumbAlpha(val / 100);
                }
                return;
            }
        }

        // Normal mode
        if (key === 'alpha') this.color.alpha = val / 100;
        else if (key === 'hue') this.color.hue = parseFloat(val);
        else if (key === 'sat') this.color.saturation = parseFloat(val);
        else if (key === 'light') this.color.lightness = parseFloat(val);

        this.updateUI(true, key);
    }

    bindHarmonyControls() {
        const ruleSelect = this.container.querySelector(`#${this.container.id}-harmony-rule-select`);
        if (ruleSelect) {
            ruleSelect.addEventListener('change', (e) => {
                if (this.colorWheel && this.harmonyMode) {
                    this.colorWheel.applyHarmonyRule(e.target.value);
                }
            });
        }

        const btnLines = this.container.querySelector(`#${this.container.id}-btn-toggle-lines`);
        if (btnLines) {
            btnLines.addEventListener('click', () => {
                if (this.colorWheel && this.harmonyMode) {
                    this.colorWheel.toggleLinesMode();
                    this.updateRulerButtons();
                }
            });
        }

        const btnDots = this.container.querySelector(`#${this.container.id}-btn-toggle-dots`);
        if (btnDots) {
            btnDots.addEventListener('click', () => {
                if (this.colorWheel && this.harmonyMode) {
                    this.colorWheel.toggleDotsMode();
                    this.updateRulerButtons();
                }
            });
        }

        const btnSetBase = this.container.querySelector(`#${this.container.id}-btn-set-base`);
        if (btnSetBase) {
            btnSetBase.addEventListener('click', () => {
                if (this.colorWheel && this.harmonyMode) {
                    this.colorWheel.setBaseHarmonyThumb();
                }
            });
        }

        const btnRemove = this.container.querySelector(`#${this.container.id}-btn-remove-color`);
        if (btnRemove) {
            btnRemove.addEventListener('click', () => {
                if (this.colorWheel && this.harmonyMode) {
                    this.colorWheel.removeSelectedHarmonyThumb();
                }
            });
        }
    }

    updateRulerButtons() {
        if (!this.colorWheel || !this.harmonyMode) return;

        const btnLines = this.container.querySelector(`#${this.container.id}-btn-toggle-lines`);
        const btnDots = this.container.querySelector(`#${this.container.id}-btn-toggle-dots`);
        if (!btnLines || !btnDots) return;

        const rulerState = this.colorWheel.getRulerState();
        btnLines.classList.remove('active-ruler', 'active-dots');
        btnDots.classList.remove('active-ruler', 'active-dots');

        if (rulerState.enabled) {
            if (rulerState.mode === 'lines') btnLines.classList.add('active-ruler');
            else if (rulerState.mode === 'dots') btnDots.classList.add('active-dots');
        }
    }

    setMode(mode) {
        if (this.mode === mode) return;

        // Preserve base color when leaving harmony
        if (this.harmonyMode && this.colorWheel) {
            const baseColor = this.colorWheel.getBaseHarmonyColor();
            if (baseColor) {
                this.color = new HSLAColor(baseColor.h, baseColor.s, baseColor.l, this.color.alpha);
            }
        }

        this.mode = mode;

        if (mode !== "Circle") {
            this.deactivateHarmonyMode();
        }

        this.modeToggles.setModeUI(mode);
        this.colorWheel.setMode(mode);

        if (mode === "Ranges") {
            this.dom.visualWrapper.classList.add('hidden');
        } else {
            this.dom.visualWrapper.classList.remove('hidden');
        }

        this.updateRangeVisibility();
        this.updateNewThumbButtonVisibility();
        this.updateUI(true);
    }

    updateRangeVisibility() {
        if (this.mode === "Ranges") {
            this.colorSliders.setVisibleKeys(['hue', 'sat', 'light', 'alpha']);
        } else if (this.mode === "Circle") {
            this.colorSliders.setVisibleKeys(['light', 'alpha']);
        } else {
            this.colorSliders.setVisibleKeys(['alpha']);
        }
    }

    updateNewThumbButtonVisibility() {
        if (this.mode === "Circle") {
            this.dom.newThumbBtn.classList.remove('hidden');
        } else {
            this.dom.newThumbBtn.classList.add('hidden');
        }
    }

    activateHarmonyMode() {
        if (this.mode !== "Circle") {
            this.setMode("Circle");
        }

        this.harmonyMode = true;
        this.dom.harmonySection.classList.remove('hidden');

        if (this.colorWheel) {
            this.colorWheel.activateHarmonyMode(this.color);
        }

        this.updateRulerButtons();
    }

    deactivateHarmonyMode() {
        this.harmonyMode = false;
        this.dom.harmonySection.classList.add('hidden');

        if (this.colorWheel) {
            this.colorWheel.deactivateHarmonyMode();
        }

        this.updateUI(true);
    }

    loadHarmonyFromSwatch(harmonyData) {
        if (this.mode !== "Circle") {
            this.setMode("Circle");
        }

        this.activateHarmonyMode();

        if (this.colorWheel) {
            this.colorWheel.loadHarmony(harmonyData);
        }
    }

    updateColor(color) {
        this.color = color instanceof HSLAColor ? color : new HSLAColor(color.hue, color.saturation, color.lightness, color.alpha);
        this.updateUI(true);
    }

    updateUI(updateWheel = true, source = null) {
        // Update preview
        this.colorPreview.updateColor(this.color);

        // Update sliders
        this.colorSliders.updateColor(this.color);

        // Update wheel
        if (updateWheel && this.mode !== "Ranges" && !this.harmonyMode) {
            this.colorWheel.setColor(this.color);
        }
    }

    updateHarmonyUI(harmonyData) {
        const harmonyBox = this.container.querySelector(`#${this.container.id}-current-harmony-box`);
        if (!harmonyBox) return;

        harmonyBox.innerHTML = '';

        harmonyData.thumbs.forEach(thumb => {
            const box = document.createElement('div');
            box.className = 'current-color-box';

            const alpha = thumb.a != null ? thumb.a : 1;
            const color = `hsla(${thumb.h}, ${thumb.s}%, ${thumb.l}%, ${alpha.toFixed(2)})`;
            box.style.backgroundColor = color;

            if (thumb.isBase) {
                box.classList.add('base-box');
                const textColor = this.getContrastColor(thumb.h, thumb.s, thumb.l);
                box.style.setProperty('--label-color', textColor);

                if (harmonyData.rulerEnabled) {
                    const label = document.createElement('span');
                    label.className = 'color-label';
                    label.textContent = `${thumb.h}° ${thumb.s}%`;
                    box.appendChild(label);
                }
            } else {
                if (harmonyData.rulerEnabled) {
                    const label = document.createElement('span');
                    label.className = 'color-label';
                    label.textContent = `${thumb.h}° ${thumb.s}%`;

                    const textColor = this.getContrastColor(thumb.h, thumb.s, thumb.l);
                    label.style.color = textColor;

                    if (textColor.includes('0,0,0')) {
                        label.style.textShadow = '0 1px 2px rgba(255,255,255,0.5)';
                    } else {
                        label.style.textShadow = '0 1px 2px rgba(0,0,0,0.5)';
                    }

                    box.appendChild(label);
                }
            }

            harmonyBox.appendChild(box);
        });
    }

    getContrastColor(h, s, l) {
        const rgb = this.hslToRgb(h, s, l);
        const lum = 0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b;
        const lum255 = lum / 255;
        if (lum255 > 0.55) {
            return 'rgba(0,0,0,0.8)';
        } else {
            return 'rgba(255,255,255,0.9)';
        }
    }

    hslToRgb(h, s, l) {
        h /= 360; s /= 100; l /= 100;
        let r, g, b;
        if (s === 0) { r = g = b = l; } else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1; if (t > 1) t -= 1;
                if (t < 1 / 6) return p + (q - p) * 6 * t;
                if (t < 1 / 2) return q;
                if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
                return p;
            };
            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1 / 3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1 / 3);
        }
        return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
    }

    getHarmonyData() {
        if (this.harmonyMode && this.colorWheel) {
            return this.colorWheel.getHarmonyData();
        }
        return null;
    }
}