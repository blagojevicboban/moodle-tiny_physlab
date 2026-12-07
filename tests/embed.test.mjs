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
 * Tests of the embed builder and parser.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {STARTER, buildEmbedHtml, parseEmbedConfig, escapeHtmlAttr, MAX_CONFIG_BYTES} from '../amd/src/embed.js';

const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

test('the starter exercise round-trips through the embed markup', () => {
    const r = buildEmbedHtml(STARTER, 'PhysLab <exercise>');
    assert.equal(r.ok, true);
    assert.match(r.html, /^<div class="physlab-embed" data-physlab="1" data-config="/);
    assert.ok(r.html.includes('<p>PhysLab &lt;exercise&gt;</p>'));
    assert.deepEqual(parseEmbedConfig(unescape(r.html.match(/data-config="([^"]*)"/)[1])), STARTER);
});

test('the attribute cannot be closed by a title', () => {
    const r = buildEmbedHtml({...STARTER, title: '"><script>alert(1)</script>\'&'}, 'x');
    assert.equal((r.html.match(/"/g) || []).length, 6);
    assert.doesNotMatch(r.html, /<script/);
    assert.equal(escapeHtmlAttr(`<>"'&`), '&lt;&gt;&quot;&#39;&amp;');
});

test('invalid and oversized configurations are refused', () => {
    assert.equal(buildEmbedHtml({schema: 'x'}, '').ok, false);
    assert.equal(buildEmbedHtml(null, '').ok, false);
    assert.equal(buildEmbedHtml({...STARTER, title: 'x'.repeat(MAX_CONFIG_BYTES)}, '').error, 'too_large');
    assert.equal(parseEmbedConfig('{"schema":"other"}'), null);
    assert.equal(parseEmbedConfig('not json'), null);
    assert.equal(parseEmbedConfig(''), null);
});
