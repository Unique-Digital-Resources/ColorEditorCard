import HarmonyRule from './rules/HarmonyRule.js';
import ManualRule from './rules/ManualRule.js';
import ComplementaryRule from './rules/ComplementaryRule.js';
import AnalogousRule from './rules/AnalogousRule.js';
import TriadicRule from './rules/TriadicRule.js';
import SplitComplementaryRule from './rules/SplitComplementaryRule.js';
import TetradicRule from './rules/TetradicRule.js';

/**
 * RuleManager: Central registry and handler for all harmony rules.
 * Manages applying, constraining, and extending harmony rules.
 */
export default class RuleManager {
    constructor() {
        this.rules = new Map();
        this.currentRule = null;
        this.customRules = new Map();
        this._registerBuiltInRules();
    }

    /**
     * Register built-in rules synchronously.
     * @private
     */
    _registerBuiltInRules() {
        const builtIns = [
            ManualRule,
            ComplementaryRule,
            AnalogousRule,
            TriadicRule,
            SplitComplementaryRule,
            TetradicRule
        ];

        builtIns.forEach((ruleClass) => {
            this.rules.set(ruleClass.key, ruleClass);
        });
    }

    /**
     * Synchronously register a rule class (for built-ins already loaded).
     * @param {typeof HarmonyRule} ruleClass
     */
    registerRule(ruleClass) {
        this.rules.set(ruleClass.key, ruleClass);
    }

    /**
     * Get a rule by key.
     * @param {string} key
     * @returns {typeof HarmonyRule|null}
     */
    getRule(key) {
        return this.rules.get(key) || this.customRules.get(key) || null;
    }

    /**
     * Get all registered rule metadata for UI.
     * @returns {{ key: string, label: string }[]}
     */
    getAllRuleOptions() {
        const options = [];
        this.rules.forEach((rule, key) => {
            options.push({ key, label: rule.label });
        });
        this.customRules.forEach((rule, key) => {
            options.push({ key, label: rule.label });
        });
        return options.sort((a, b) => {
            // Put 'none' first
            if (a.key === 'none') return -1;
            if (b.key === 'none') return 1;
            return a.label.localeCompare(b.label);
        });
    }

    /**
     * Get the offsets array for a rule.
     * @param {string} ruleKey
     * @returns {{ angleOffset: number, radiusOffset: number }[]}
     */
    getRuleOffsets(ruleKey) {
        const rule = this.getRule(ruleKey);
        if (!rule) return [];
        return rule.calculateOffsets(0, 0);
    }

    /**
     * Set the current active rule.
     * @param {string} ruleKey
     */
    setCurrentRule(ruleKey) {
        this.currentRule = this.getRule(ruleKey) || null;
    }

    /**
     * Apply a rule to generate thumb data array from a base thumb.
     * @param {Object} baseThumb - { x, y, isBase, angleOffset, radiusOffset, ... }
     * @param {number} centerX
     * @param {number} centerY
     * @returns {Object[]} Array of thumb objects (base + generated)
     */
    applyRuleToThumbs(baseThumb, centerX, centerY) {
        if (!this.currentRule) return [baseThumb];

        const rule = this.currentRule;
        const offsets = rule.calculateOffsets(baseThumb.angleOffset || 0, baseThumb.radiusOffset || 0);

        const dx = baseThumb.x - centerX;
        const dy = baseThumb.y - centerY;
        let baseAngle = Math.atan2(dy, dx) * 180 / Math.PI + 90;
        if (baseAngle < 0) baseAngle += 360;
        const baseDist = Math.sqrt(dx * dx + dy * dy);

        // Keep base as-is
        const result = [{ ...baseThumb }];

        // Generate non-base thumbs
        offsets.forEach((offset) => {
            const targetAngle = (baseAngle + offset.angleOffset + 360) % 360;
            const targetDist = baseDist + offset.radiusOffset;
            const pos = this.polarToCartesian(centerX, centerY, targetDist, targetAngle);
            result.push({
                id: Math.random().toString(36).substr(2, 9),
                x: pos.x,
                y: pos.y,
                isBase: false,
                angleOffset: offset.angleOffset,
                radiusOffset: offset.radiusOffset,
                lightness: 50,
                alpha: 1
            });
        });

        return result;
    }

    /**
     * Constrain a non-base thumb's position according to current rule.
     * @param {Object} baseThumb - Base thumb data
     * @param {Object} thumb - Thumb to constrain
     * @param {number} centerX
     * @param {number} centerY
     * @param {number} totalNonBaseCount - Total number of non-base thumbs
     * @param {number} thumbIndex - Index of this thumb (0-based among non-base)
     * @returns {{ x: number, y: number }} Constrained position
     */
    constrainThumb(baseThumb, thumb, centerX, centerY, totalNonBaseCount, thumbIndex) {
        if (!this.currentRule || thumbIndex >= this.currentRule.calculateOffsets(0, 0).length) {
            // No constraint if no rule or excess thumbs
            return { x: thumb.x, y: thumb.y };
        }

        const dx = baseThumb.x - centerX;
        const dy = baseThumb.y - centerY;
        let baseAngle = Math.atan2(dy, dx) * 180 / Math.PI + 90;
        if (baseAngle < 0) baseAngle += 360;
        const baseDist = Math.sqrt(dx * dx + dy * dy);

        const thumbAngle = Math.atan2(thumb.y - centerY, thumb.x - centerX) * 180 / Math.PI + 90;
        const normalizedThumbAngle = (thumbAngle < 0) ? thumbAngle + 360 : thumbAngle;
        const thumbDist = Math.sqrt((thumb.x - centerX) ** 2 + (thumb.y - centerY) ** 2);

        const constrained = this.currentRule.constrainThumb(
            baseAngle, baseDist,
            normalizedThumbAngle, thumbDist,
            thumbIndex, totalNonBaseCount
        );

        return this.polarToCartesian(centerX, centerY, constrained.dist, constrained.angle);
    }

    /**
     * Export current rule as user-customizable module.
     * @param {string} customKey - New rule identifier
     * @param {Object} ruleDef - { label, calculateOffsets, constrainThumb? }
     */
    registerCustomRule(customKey, ruleDef) {
        const CustomRuleClass = class extends HarmonyRule {
            static get key() { return customKey; }
            static get label() { return ruleDef.label; }
            static calculateOffsets(baseAngle, baseDist) {
                return ruleDef.calculateOffsets(baseAngle, baseDist);
            }
            static constrainThumb(baseAngle, baseDist, thumbAngle, thumbDist, thumbIndex, totalThumbs) {
                if (ruleDef.constrainThumb) {
                    return ruleDef.constrainThumb(baseAngle, baseDist, thumbAngle, thumbDist, thumbIndex, totalThumbs);
                }
                // Default: use calculated offset
                const offsets = this.calculateOffsets(baseAngle, baseDist);
                if (thumbIndex < offsets.length) {
                    return {
                        angle: (baseAngle + offsets[thumbIndex].angleOffset + 360) % 360,
                        dist: baseDist + offsets[thumbIndex].radiusOffset
                    };
                }
                return { angle: thumbAngle, dist: thumbDist };
            }
        };

        this.customRules.set(customKey, CustomRuleClass);
        return CustomRuleClass;
    }

    /**
     * Remove a custom rule.
     * @param {string} key
     */
    removeCustomRule(key) {
        if (this.rules.has(key)) {
            throw new Error(`Cannot remove built-in rule: ${key}`);
        }
        this.customRules.delete(key);
    }

    polarToCartesian(cx, cy, radius, angleDeg) {
        const angleInRadians = (angleDeg - 90) * Math.PI / 180.0;
        return {
            x: cx + (radius * Math.cos(angleInRadians)),
            y: cy + (radius * Math.sin(angleInRadians))
        };
    }
}
