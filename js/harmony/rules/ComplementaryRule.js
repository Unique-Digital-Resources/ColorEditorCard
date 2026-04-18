import HarmonyRule from './HarmonyRule.js';

/**
 * Complementary: Two colors directly opposite on the wheel (180° apart).
 * High contrast, vibrant.
 */
export default class ComplementaryRule extends HarmonyRule {
    static get key() { return 'complementary'; }
    static get label() { return 'Comp'; }

    static calculateOffsets(baseAngle, baseDist) {
        return [{ angleOffset: 180, radiusOffset: 0 }];
    }

    static constrainThumb(baseAngle, baseDist, thumbAngle, thumbDist, thumbIndex, totalThumbs) {
        // Lock angle to opposite of base; radius free
        const targetAngle = (baseAngle + 180) % 360;
        return { angle: targetAngle, dist: thumbDist };
    }
}
