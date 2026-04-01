/**
 * Harmony rule definitions.
 * Each rule maps to an array of angle offsets (in degrees) from the base thumb.
 * The base thumb is always at offset 0 and is not included in the array.
 */
export const HARMONY_RULES = {
    none:               { label: 'Manual',  angles: [] },
    complementary:      { label: 'Comp',    angles: [180] },
    analogous:          { label: 'Analog',  angles: [30, -30] },
    triadic:            { label: 'Triad',   angles: [120, 240] },
    'split-complementary': { label: 'Split', angles: [150, 210] },
    tetradic:           { label: 'Tetrad',  angles: [90, 180, 270] }
};

/**
 * Returns the angle offsets for a given rule key.
 * @param {string} rule - Rule key from HARMONY_RULES
 * @returns {number[]} Array of angle offsets in degrees
 */
export function getRuleAngles(rule) {
    return HARMONY_RULES[rule]?.angles || [];
}

/**
 * Returns all rule entries as an iterable array for building UI selects.
 * @returns {{ key: string, label: string }[]}
 */
export function getRuleOptions() {
    return Object.entries(HARMONY_RULES).map(([key, val]) => ({
        key,
        label: val.label
    }));
}