import HarmonyRule from './HarmonyRule.js';

/**
 * Manual (None) mode: No harmony rule applied.
 * Users can freely position any thumb; new thumbs can be added arbitrarily.
 */
export default class ManualRule extends HarmonyRule {
    static get key() { return 'none'; }
    static get label() { return 'Manual'; }

    static calculateOffsets(baseAngle, baseDist) {
        return [];
    }

    static constrainThumb(baseAngle, baseDist, thumbAngle, thumbDist, thumbIndex, totalThumbs) {
        // No constraints in manual mode
        return { angle: thumbAngle, dist: thumbDist };
    }
}
