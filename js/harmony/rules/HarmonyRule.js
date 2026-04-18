/**
 * Base class for all harmony rules.
 * Harmony rules define relationships between colors on the color wheel.
 */
export default class HarmonyRule {
    /**
     * Unique identifier for this rule.
     * @type {string}
     */
    static get key() {
        throw new Error('Rule must define static getter: key');
    }

    /**
     * Human-readable label for UI display.
     * @type {string}
     */
    static get label() {
        throw new Error('Rule must define static getter: label');
    }

    /**
     * Get the required number of colors for this rule (including base).
     * If returning 0 or negative, any number of colors is allowed.
     * @returns {number}
     */
    static get colorCount() {
        return 0; // Unlimited by default
    }

    /**
     * Calculate the ideal positions (angle offsets in degrees) for each thumb.
     * The base thumb is at offset 0. Return an array of offsets for non-base thumbs.
     * @param {number} baseAngle - The hue angle of the base color (0-360)
     * @param {number} baseDist - Distance from center (0 to maxRadius)
     * @returns {{ angleOffset: number, radiusOffset: number }[]} Array of offset objects
     */
    static calculateOffsets(baseAngle, baseDist) {
        throw new Error('Rule must implement static method: calculateOffsets(baseAngle, baseDist)');
    }

    /**
     * Constrain a secondary thumb's position according to this rule.
     * Called during dragging of non-base thumbs to enforce rule boundaries.
     * @param {number} baseAngle - Base thumb angle in degrees
     * @param {number} baseDist - Base thumb distance from center
     * @param {number} thumbAngle - Proposed thumb angle in degrees
     * @param {number} thumbDist - Proposed thumb distance from center
     * @param {number} thumbIndex - Index of this thumb among non-base thumbs (0-based)
     * @param {number} totalThumbs - Total number of non-base thumbs
     * @returns {{ x: number, y: number }} Clamped x,y position
     */
    static constrainThumb(baseAngle, baseDist, thumbAngle, thumbDist, thumbIndex, totalThumbs) {
        // Default: apply fixed offset from base
        const offsets = this.calculateOffsets(baseAngle, baseDist);
        if (thumbIndex < offsets.length) {
            const targetAngle = (baseAngle + offsets[thumbIndex].angleOffset + 360) % 360;
            const targetDist = baseDist + offsets[thumbIndex].radiusOffset;
            return { angle: targetAngle, dist: targetDist };
        }
        // If more thumbs than defined, allow free positioning
        return { angle: thumbAngle, dist: thumbDist };
    }
}
