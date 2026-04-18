import HarmonyRule from './HarmonyRule.js';

/**
 * Triadic: Three colors equally spaced at 120° intervals.
 * Balanced, vibrant, dynamic.
 */
export default class TriadicRule extends HarmonyRule {
    static get key() { return 'triadic'; }
    static get label() { return 'Triad'; }
    static get colorCount() { return 3; } // base + 2

    static calculateOffsets(baseAngle, baseDist) {
        return [
            { angleOffset: 120, radiusOffset: 0 },
            { angleOffset: 240, radiusOffset: 0 }
        ];
    }

    static constrainThumb(baseAngle, baseDist, thumbAngle, thumbDist, thumbIndex, totalThumbs) {
        const offsets = [120, 240];
        if (thumbIndex < offsets.length) {
            const targetAngle = (baseAngle + offsets[thumbIndex]) % 360;
            return { angle: targetAngle, dist: thumbDist };
        }
        return { angle: thumbAngle, dist: thumbDist };
    }
}
