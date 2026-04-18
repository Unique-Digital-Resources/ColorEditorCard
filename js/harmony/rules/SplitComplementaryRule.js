import HarmonyRule from './HarmonyRule.js';

/**
 * Split-Complementary: Base color + two colors adjacent to its complement.
 * Base at 0°, splits at ~150° and ~210° (i.e., complement ±30°).
 * High contrast like complementary but softer.
 */
export default class SplitComplementaryRule extends HarmonyRule {
    static get key() { return 'split-complementary'; }
    static get label() { return 'Split'; }
    static get colorCount() { return 3; } // base + 2

    static calculateOffsets(baseAngle, baseDist) {
        return [
            { angleOffset: 150, radiusOffset: 0 },
            { angleOffset: 210, radiusOffset: 0 }
        ];
    }

    static constrainThumb(baseAngle, baseDist, thumbAngle, thumbDist, thumbIndex, totalThumbs) {
        const offsets = [150, 210];
        if (thumbIndex < offsets.length) {
            const targetAngle = (baseAngle + offsets[thumbIndex]) % 360;
            return { angle: targetAngle, dist: thumbDist };
        }
        return { angle: thumbAngle, dist: thumbDist };
    }
}
