import CWTriangle from './CW-Triangle.js';
import CWSquare from './CW-Square.js';
import CWCircle from './CW-Circle.js';
import HSLAColor from '../utils/HSLAColor.js';
import RuleManager from '../harmony/RuleManager.js';

/**
 * Facade that delegates to the correct wheel shape component.
 * Preserves the original public API so ColorCard.js needs minimal changes.
 */
export default class ColorWheel {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        if (!this.container) throw new Error(`Container #${containerId} not found`);
        this.options = options;
        this.mode = options.mode || 'WheelTriangle';
        this.currentColor = options.value
            ? new HSLAColor(options.value.hue, options.value.saturation, options.value.lightness, options.value.alpha)
            : new HSLAColor(0, 100, 50, 1);
        this._wheel = null;
        // Persistent rule manager across wheel recreations
        this.ruleManager = new RuleManager();
        this.init();
    }

    init() {
        if (this.mode !== 'Ranges') {
            this._createWheel(this.mode);
        }
    }

    _createWheel(mode) {
        this._destroyWheel();
        const opts = {
            value: this.currentColor,
            size: this.options.size || null,
            disabled: this.options.disabled || false,
            onchange: this.options.onchange || null,
            onharmonychange: this.options.onharmonychange || null,
            ruleManager: this.ruleManager
        };
        switch (mode) {
            case 'WheelTriangle':
                this._wheel = new CWTriangle(this.container.id, opts);
                break;
            case 'WheelSquare':
                this._wheel = new CWSquare(this.container.id, opts);
                break;
            case 'Circle':
                this._wheel = new CWCircle(this.container.id, opts);
                break;
            default:
                this._wheel = null;
        }
    }

    _destroyWheel() {
        if (this._wheel && typeof this._wheel.destroy === 'function') {
            this._wheel.destroy();
        }
        this._wheel = null;
    }

    // --- Original API ---

    setMode(mode) {
        this.mode = mode;
        if (mode === 'Ranges') {
            this._destroyWheel();
        } else {
            this._createWheel(mode);
        }
    }

    setColor(c) {
        this.currentColor = new HSLAColor(c.hue, c.saturation, c.lightness, c.alpha);
        if (this._wheel) this._wheel.setColor(c);
    }

    // --- Harmony delegation (only CW-Circle implements these) ---

    activateHarmonyMode(color) {
        if (this._wheel && typeof this._wheel.activateHarmonyMode === 'function') {
            this._wheel.activateHarmonyMode(color);
        }
    }

    deactivateHarmonyMode() {
        if (this._wheel && typeof this._wheel.deactivateHarmonyMode === 'function') {
            this._wheel.deactivateHarmonyMode();
        }
    }

    applyHarmonyRule(rule) {
        if (this._wheel && typeof this._wheel.applyHarmonyRule === 'function') {
            this._wheel.applyHarmonyRule(rule);
        }
    }

    toggleLinesMode() {
        if (this._wheel && typeof this._wheel.toggleLinesMode === 'function') {
            this._wheel.toggleLinesMode();
        }
    }

    toggleDotsMode() {
        if (this._wheel && typeof this._wheel.toggleDotsMode === 'function') {
            this._wheel.toggleDotsMode();
        }
    }

    getRulerState() {
        if (this._wheel && typeof this._wheel.getRulerState === 'function') {
            return this._wheel.getRulerState();
        }
        return { enabled: false, mode: 'none' };
    }

    setBaseHarmonyThumb() {
        if (this._wheel && typeof this._wheel.setBaseHarmonyThumb === 'function') {
            this._wheel.setBaseHarmonyThumb();
        }
    }

    removeSelectedHarmonyThumb() {
        if (this._wheel && typeof this._wheel.removeSelectedHarmonyThumb === 'function') {
            this._wheel.removeSelectedHarmonyThumb();
        }
    }

    addNewHarmonyThumb() {
        if (this._wheel && typeof this._wheel.addNewHarmonyThumb === 'function') {
            this._wheel.addNewHarmonyThumb();
        }
    }

    getSelectedHarmonyThumb() {
        if (this._wheel && typeof this._wheel.getSelectedHarmonyThumb === 'function') {
            return this._wheel.getSelectedHarmonyThumb();
        }
        return null;
    }

    updateSelectedHarmonyThumbLightness(lightness) {
        if (this._wheel && typeof this._wheel.updateSelectedHarmonyThumbLightness === 'function') {
            this._wheel.updateSelectedHarmonyThumbLightness(lightness);
        }
    }

    updateSelectedHarmonyThumbAlpha(alpha) {
        if (this._wheel && typeof this._wheel.updateSelectedHarmonyThumbAlpha === 'function') {
            this._wheel.updateSelectedHarmonyThumbAlpha(alpha);
        }
    }

    getBaseHarmonyColor() {
        if (this._wheel && typeof this._wheel.getBaseHarmonyColor === 'function') {
            return this._wheel.getBaseHarmonyColor();
        }
        return null;
    }

    getHarmonyData() {
        if (this._wheel && typeof this._wheel.getHarmonyData === 'function') {
            return this._wheel.getHarmonyData();
        }
        return null;
    }

    loadHarmony(harmonyData) {
        if (this._wheel && typeof this._wheel.loadHarmony === 'function') {
            this._wheel.loadHarmony(harmonyData);
        }
    }

    // --- Rule discovery for dynamic UI ---
    getHarmonyRuleOptions() {
        // Use the shared ruleManager from ColorWheel
        return this.ruleManager.getAllRuleOptions();
    }

    // Register a custom rule at runtime
    registerCustomHarmonyRule(customKey, ruleDef) {
        this.ruleManager.registerCustomRule(customKey, ruleDef);
    }
}