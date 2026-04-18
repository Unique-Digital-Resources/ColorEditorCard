import HarmonyRule from './HarmonyRule.js';

/**
 * Tetradic (Square): Four colors at 90° intervals.
 * Two pairs of complements. Rich and varied.
 */
export default class TetradicRule extends HarmonyRule {
    static get key() { return 'tetradic'; }
    static get label() { return 'Tetrad'; }
    static get colorCount() { return 4; } // base + 3

    static calculateOffsets(baseAngle, baseDist) {
        return [
            { angleOffset: 90, radiusOffset: 0 },
            { angleOffset: 180, radiusOffset: 0 },
            { angleOffset: 270, radiusOffset: 0 }
        ];
    }

    static constrainThumb(baseAngle, baseDist, thumbAngle, thumbDist, thumbIndex, totalThumbs) {
        const offsets = [90, 180, 270];
        if (thumbIndex < offsets.length) {
            const targetAngle = (baseAngle + offsets[thumbIndex]) % 360;
            return { angle: targetAngle, dist: thumbDist };
        }
        return { angle: thumbAngle, dist: thumbDist };
    }
}
