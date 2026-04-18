import HarmonyRule from './HarmonyRule.js';

/**
 * Analogous: 3-5 colors adjacent on the wheel (±30° from base).
 * Smooth, cohesive, low contrast.
 */
export default class AnalogousRule extends HarmonyRule {
    static get key() { return 'analogous'; }
    static get label() { return 'Analog'; }
    static get colorCount() { return 3; } // base + 2

    static calculateOffsets(baseAngle, baseDist) {
        return [
            { angleOffset: -30, radiusOffset: 0 },
            { angleOffset: 30, radiusOffset: 0 }
        ];
    }

    static constrainThumb(baseAngle, baseDist, thumbAngle, thumbDist, thumbIndex, totalThumbs) {
        // Two thumbs at fixed offsets: -30 and +30
        const offsets = [-30, 30];
        if (thumbIndex < offsets.length) {
            const targetAngle = (baseAngle + offsets[thumbIndex] + 360) % 360;
            return { angle: targetAngle, dist: thumbDist };
        }
        return { angle: thumbAngle, dist: thumbDist };
    }
}
