// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Pure embed HTML builder and parser for tiny_physlab.
 *
 * @module     tiny_physlab/embed
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/** Largest serialized scenario in bytes (the limit of filter_physlab). */
export const MAX_CONFIG_BYTES = 256 * 1024;

/** The exercise the dialog shows for a new insert: uniform motion. */
export const STARTER = {
    schema: 'physlab-v1',
    module: 'kinematics',
    preset: 'uniform-motion',
};

/**
 * Escape a string for an HTML attribute value or text node.
 *
 * @param {string} value
 * @returns {string}
 */
export const escapeHtmlAttr = (value) => String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Build the embed markup.
 *
 * @param {Object} config physlab-v1 configuration
 * @param {string} placeholderText text shown when the filter is off
 * @returns {{ok: boolean, html?: string, error?: string, sizeBytes?: number}}
 */
export const buildEmbedHtml = (config, placeholderText) => {
    if (!config || typeof config !== 'object' || config.schema !== 'physlab-v1') {
        return {ok: false, error: 'invalid_config'};
    }
    const serialized = JSON.stringify(config);
    const sizeBytes = new TextEncoder().encode(serialized).length;
    if (sizeBytes > MAX_CONFIG_BYTES) {
        return {ok: false, error: 'too_large', sizeBytes};
    }
    const html = `<div class="physlab-embed" data-physlab="1" data-config="${escapeHtmlAttr(serialized)}">` +
        `<p>${escapeHtmlAttr(placeholderText)}</p></div>`;
    return {ok: true, html, sizeBytes};
};

/**
 * Read the configuration of an existing embed.
 *
 * @param {string|null} raw value of data-config
 * @returns {Object|null}
 */
export const parseEmbedConfig = (raw) => {
    if (typeof raw !== 'string' || raw === '') {
        return null;
    }
    try {
        const config = JSON.parse(raw);
        return config && typeof config === 'object' && config.schema === 'physlab-v1' ? config : null;
    } catch (e) {
        return null;
    }
};
