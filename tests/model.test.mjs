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
 * Tests of the dialog model. They need filter_physlab with its presets (phase 1 or later) next to this repository (or
 * FILTER_PHYSLAB) and are skipped without it.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {HAS_PRESETS} from './register.mjs';

const skip = !HAS_PRESETS && 'filter_physlab with presets is not next to this repository';
const load = async() => {
    const presets = await import('filter_physlab/presets-lazy');
    await presets.loadAllModules();
    return {
        model: await import('../amd/src/model-lazy.js'),
        schema: await import('filter_physlab/schema-lazy'),
        presets,
    };
};

/**
 * Strings that echo their key, with gradelabel and freesim.
 *
 * @returns {Proxy}
 */
const strings = () => new Proxy({gradelabel: (g) => `Grade ${g}`, freesim: (name) => `${name}: free`},
    {get: (t, k) => (k in t ? t[k] : k)});

/** Settings of the dialog for a scenario, with nothing changed. */
const unchanged = (model, config) => ({exercise: model.exerciseOf(config), mode: '', title: config.title || '',
    fixedSeed: Number.isInteger(config.seed), seed: 5, params: {}});

test('grade, topic and exercise of a preset are selected', {skip}, async() => {
    const {model} = await load();
    const c = model.dialogContext({schema: 'physlab-v1', module: 'thermal', preset: 'calorimeter'}, strings());
    assert.deepEqual(c.grades.filter((g) => g.selected).map((g) => g.value), [1]);
    assert.deepEqual(c.topics.map((t) => t.value), ['introduction', 'mechanics', 'thermal', 'electricity', 'projects']);
    assert.deepEqual(c.topics.filter((t) => t.selected).map((t) => t.value), ['thermal']);
    const options = c.groups.flatMap((g) => g.options);
    assert.deepEqual(options.filter((o) => o.selected).map((o) => o.value), ['preset:calorimeter']);
    assert.equal(options.at(-1).value, 'module:thermal');
    assert.equal(options.at(-1).label, 'module_thermal: free');
    assert.deepEqual(c.modes.filter((m) => m.selected).map((m) => m.value), ['sandbox']);
    assert.equal(c.fixedseed, false);
    assert.deepEqual(c.params.map((p) => p.id), ['m1', 'T1', 'm2', 'T2']);
    assert.deepEqual(c.params[0], {id: 'm1', label: 'param_m1', unit: 'kg', range: true, min: 0.05, max: 0.4,
        step: 0.01, value: 0.1});
});

test('every preset is offered once, in the topic of its module', {skip}, async() => {
    const {model, schema, presets} = await load();
    const offered = Object.keys(schema.TOPICS).flatMap((topic) => model.exerciseGroups(topic, strings())
        .flatMap((g) => g.options.map((o) => o.value)));
    const ids = offered.filter((v) => v.startsWith('preset:')).map((v) => v.slice(7)).sort();
    assert.deepEqual(ids, presets.PRESETS.map((p) => p.id).sort());
    assert.equal(offered.filter((v) => v.startsWith('module:')).length, schema.MODULES.length);
    assert.equal(model.topicOptions(2, strings()).length, 5);
    assert.equal(model.topicOptions(1, strings()).at(-1).value, 'projects');
    assert.equal(model.topicOptions(2, strings()).at(-1).value, 'projects');
    // The project exercises are also listed under the topic Projects, filtered by grade.
    const g1Projects = model.exerciseGroups('projects', strings(), undefined, 1).flatMap((g) => g.options.map((o) => o.value));
    const g2Projects = model.exerciseGroups('projects', strings(), undefined, 2).flatMap((g) => g.options.map((o) => o.value));
    assert.ok(g1Projects.length >= 2);
    assert.ok(g2Projects.length >= 2);
    assert.deepEqual([...g1Projects, ...g2Projects].sort(),
        presets.PRESETS.filter((p) => p.id.startsWith('project-')).map((p) => `preset:${p.id}`).sort());
    // Every module has a free simulation with parameters, also the grade 2 ones (refraction: two indices and an angle).
    assert.deepEqual(model.paramFields({schema: 'physlab-v1', module: 'optics'}, strings()).map((f) => f.id),
        ['n1', 'n2', 'incidence']);
});

test('predict-observe-explain only for a preset with a question', {skip}, async() => {
    const {model} = await load();
    const poe = model.modeOptions({schema: 'physlab-v1', module: 'gravity', preset: 'newton-tube'}, strings());
    assert.deepEqual(poe.map((m) => m.value), ['sandbox', 'demo', 'poe', 'lab']);
    assert.deepEqual(poe.filter((m) => m.selected).map((m) => m.value), ['poe']);
    const free = model.modeOptions({schema: 'physlab-v1', module: 'gravity'}, strings());
    assert.deepEqual(free.map((m) => m.value), ['sandbox', 'demo', 'lab']);
    const r = model.buildConfig({schema: 'physlab-v1', module: 'gravity'},
        {exercise: 'module:gravity', mode: 'poe', title: '', fixedSeed: false, seed: 1, params: {}});
    assert.deepEqual(r, {ok: false, error: 'invalid'});
});

test('choosing a preset gives a short scenario: only what differs from the preset', {skip}, async() => {
    const {model, schema} = await load();
    const r = model.buildConfig({schema: 'physlab-v1', module: 'kinematics', preset: 'uniform-motion'},
        {exercise: 'preset:braking', mode: 'sandbox', title: '', fixedSeed: false, seed: 1,
            params: {x0: '0', v0: '20', a: '-4', stop: true}});
    assert.deepEqual(r, {ok: true, config: {schema: 'physlab-v1', module: 'kinematics', preset: 'braking'}});
    const changed = model.buildConfig(r.config, {exercise: 'preset:braking', mode: 'demo', title: ' Kočenje ',
        fixedSeed: true, seed: 42, params: {v0: '15,5', a: '-4', stop: false}});
    assert.deepEqual(changed.config, {schema: 'physlab-v1', module: 'kinematics', preset: 'braking', mode: 'demo',
        title: 'Kočenje', seed: 42, params: {v0: 15.5, stop: false}});
    assert.equal(schema.validate(changed.config).ok, true);
});

test('parameters are clamped and nonsense is ignored', {skip}, async() => {
    const {model} = await load();
    const r = model.buildConfig({schema: 'physlab-v1', module: 'thermal', preset: 'calorimeter'},
        {exercise: 'preset:calorimeter', mode: '', title: '', fixedSeed: false, seed: 1,
            params: {m1: '5', T1: 'hot', m2: '0.2', T2: '-100'}});
    assert.deepEqual(r.config.params, {m1: 0.4, T2: 5});
    assert.equal(model.parseNumber('1,5e3'), 1500);
    assert.equal(model.parseNumber('1.2.3'), null);
    assert.equal(model.parseNumber(''), null);
});

test('editing keeps a fixed seed and the fields the dialog does not show; a new exercise drops them', {skip}, async() => {
    const {model} = await load();
    const current = {schema: 'physlab-v1', module: 'electrostatics', preset: 'lab-ohm', topic: 'electricity', grade: 1,
        seed: 777, hints: ['Start at 1 V.'], grading: {type: 'lab_table'}, params: {U: 6}};
    const same = model.buildConfig(current, {...unchanged(model, current), params: {U: '6'}}).config;
    assert.deepEqual(same, {schema: 'physlab-v1', module: 'electrostatics', preset: 'lab-ohm', seed: 777,
        hints: ['Start at 1 V.'], grading: {type: 'lab_table'}, params: {U: 6}});
    assert.equal(model.buildConfig(current, {...unchanged(model, current), fixedSeed: false}).config.seed, undefined);
    const other = model.buildConfig(current, {exercise: 'preset:coulomb-law', mode: '', title: '', fixedSeed: false,
        seed: 1, params: {}}).config;
    assert.deepEqual(other, {schema: 'physlab-v1', module: 'electrostatics', preset: 'coulomb-law'});
    // A free simulation with a chosen sim keeps it.
    const sim = {schema: 'physlab-v1', module: 'thermal', sim: 'greenhouse'};
    assert.deepEqual(model.buildConfig(sim, unchanged(model, sim)).config, sim);
    assert.deepEqual(model.paramFields(sim, strings()).map((p) => p.id), ['albedo', 'eps']);
});

test('the dialog needs the strings of modules, topics, preset titles and the parameters of the exercise', {skip},
    async() => {
        const {model, presets} = await load();
        assert.equal(model.filterStringKeys().length, 15 + 8 + presets.PRESETS.length);
        assert.deepEqual(model.paramStringKeys({schema: 'physlab-v1', module: 'fluids', preset: 'capillarity'}),
            ['param_liquid', 'opt_liquid_water', 'opt_liquid_mercury', 'param_rt']);
        assert.deepEqual(model.paramStringKeys({schema: 'physlab-v1', module: 'astro'}), ['param_axis', 'param_ecc']);
        assert.equal(model.starterOf('preset:nope'), null);
        assert.equal(model.starterOf('module:gas'), null);
    });
