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
 * Tests of the dialog model. They need filter_physlab next to this repository (or FILTER_PHYSLAB) and are skipped
 * without it.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {HAS_FILTER} from './register.mjs';

const skip = !HAS_FILTER && 'filter_physlab is not next to this repository';
const load = async() => ({
    model: await import('../amd/src/model.js'),
    schema: await import('filter_physlab/schema'),
});

/**
 * Strings that echo their key, and gradelabel.
 *
 * @returns {Proxy}
 */
const strings = () => new Proxy({gradelabel: (g) => `Grade ${g}`}, {get: (t, k) => (k in t ? t[k] : k)});

test('the dialog lists every module once, grouped by grade and topic', {skip}, async() => {
    const {model, schema} = await load();
    const context = model.dialogContext({schema: 'physlab-v1', module: 'optics', mode: 'poe'}, strings());
    const ids = context.groups.flatMap((g) => g.modules.map((m) => m.id));
    assert.deepEqual(ids, schema.MODULES);
    assert.equal(context.groups[0].label, 'Grade 1: topic_introduction');
    assert.deepEqual(context.groups.flatMap((g) => g.modules).filter((m) => m.selected).map((m) => m.id), ['optics']);
    assert.deepEqual(context.modes.filter((m) => m.selected).map((m) => m.value), ['poe']);
    assert.equal(model.filterStringKeys().length, 15 + 8);
});

test('the settings build a valid scenario', {skip}, async() => {
    const {model, schema} = await load();
    const r = model.buildConfig({schema: 'physlab-v1', module: 'kinematics', mode: 'sandbox'},
        {module: 'thermal', mode: 'lab', title: '  Calorimeter '});
    assert.deepEqual(r, {ok: true, config: {schema: 'physlab-v1', module: 'thermal', mode: 'lab', title: 'Calorimeter'}});
    assert.equal(schema.validate(r.config).ok, true);
    assert.equal(model.buildConfig(r.config, {module: 'thermal', mode: 'lab', title: ''}).config.title, undefined);
    assert.deepEqual(model.buildConfig(r.config, {module: 'gas', mode: 'lab', title: ''}), {ok: false, error: 'invalid'});
});

test('editing keeps the fields the dialog does not show, unless the module changes', {skip}, async() => {
    const {model} = await load();
    const current = {schema: 'physlab-v1', module: 'oscillations', mode: 'lab', topic: 'oscillations_waves', grade: 2,
        params: {lengths: [0.5, 1]}, hints: ['Measure 10 periods.']};
    const same = model.buildConfig(current, {module: 'oscillations', mode: 'lab', title: ''}).config;
    assert.deepEqual(same.params, {lengths: [0.5, 1]});
    assert.deepEqual(same.hints, ['Measure 10 periods.']);
    assert.equal(same.topic, undefined);
    const other = model.buildConfig(current, {module: 'waves', mode: 'demo', title: ''}).config;
    assert.deepEqual(other, {schema: 'physlab-v1', module: 'waves', mode: 'demo'});
});
