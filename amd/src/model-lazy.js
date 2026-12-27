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
 * The model of the PhysLab dialog: grade, topic and exercise, mode, title, the parameters of the simulation and the
 * seed, and the scenario they make. Pure functions, tested in Node.
 *
 * An exercise is a preset (`preset:<id>`) or the free simulation of a module (`module:<id>`).
 *
 * @module     tiny_physlab/model-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {MODES, MODULES, TOPICS, topicOf, validate} from 'filter_physlab/schema-lazy';
import {PRESETS, presetById, expand} from 'filter_physlab/presets-lazy';
import {paramValues} from 'filter_physlab/modules/common-lazy';

/** The extra topic of every grade with the project exercises (presets whose id starts with project-). */
export const PROJECTS = 'projects';

/** Grades of the curriculum. */
export const GRADES = [1, 2];

/**
 * The string keys of filter_physlab the dialog needs before an exercise is chosen: modules, topics and the titles of
 * the presets.
 *
 * @returns {string[]}
 */
export const filterStringKeys = () => [
    ...MODULES.map((m) => `module_${m}`),
    ...Object.keys(TOPICS).map((t) => `topic_${t}`),
    ...PRESETS.map((p) => `preset_${p.id}_title`),
];

/**
 * The string keys of filter_physlab for the parameters of an exercise.
 *
 * @param {Object} config scenario
 * @returns {string[]}
 */
export const paramStringKeys = (config) => {
    const run = expand(config);
    if (!run) {
        return [];
    }
    return run.sim.params.flatMap((def) => [`param_${def.id}`, ...(def.options || []).map((o) => `opt_${def.id}_${o}`)]);
};

/**
 * The exercise of a scenario.
 *
 * @param {Object} config
 * @returns {string}
 */
export const exerciseOf = (config) => (config.preset ? `preset:${config.preset}` : `module:${config.module}`);

/**
 * The scenario that starts an exercise.
 *
 * @param {string} exercise
 * @returns {Object|null}
 */
export const starterOf = (exercise) => {
    const [kind, id] = exercise.split(':');
    if (kind === 'preset') {
        const preset = presetById(id);
        return preset ? {schema: 'physlab-v1', module: preset.module, preset: id} : null;
    }
    return kind === 'module' && MODULES.includes(id) ? {schema: 'physlab-v1', module: id} : null;
};

/**
 * Whether a grade has at least one project exercise.
 *
 * @param {number} grade
 * @returns {boolean}
 */
const hasProjectsInGrade = (grade) => PRESETS.some((p) => {
    const topic = topicOf(p.module);
    return p.id.startsWith('project-') && topic && TOPICS[topic].grade === grade;
});

/**
 * The topics of a grade.
 *
 * @param {number} grade
 * @param {Object} strings
 * @param {string} [selected]
 * @returns {{value: string, label: string, selected: boolean}[]}
 */
export const topicOptions = (grade, strings, selected) => {
    const list = Object.entries(TOPICS).filter(([, t]) => t.grade === grade)
        .map(([value]) => ({value, label: strings[`topic_${value}`], selected: value === selected}));
    if (hasProjectsInGrade(grade)) {
        list.push({value: PROJECTS, label: strings[`topic_${PROJECTS}`], selected: selected === PROJECTS});
    }
    return list;
};

/**
 * The project exercises of a grade (or all grades if omitted), one group per module.
 *
 * @param {Object} strings
 * @param {string} [selected]
 * @param {number} [grade]
 * @returns {{label: string, options: {value: string, label: string, selected: boolean}[]}[]}
 */
const projectGroups = (strings, selected, grade) => MODULES
    .filter((module) => !grade || TOPICS[topicOf(module)].grade === grade)
    .map((module) => ({label: strings[`module_${module}`], options: PRESETS
        .filter((p) => p.module === module && p.id.startsWith('project-'))
        .map((p) => ({value: `preset:${p.id}`, label: strings[`preset_${p.id}_title`],
            selected: `preset:${p.id}` === selected}))}))
    .filter((g) => g.options.length > 0);

/**
 * The exercises of a topic: the presets of each module, then its free simulation.
 *
 * @param {string} topic
 * @param {Object} strings with freesim(moduleName)
 * @param {string} [selected]
 * @param {number} [grade]
 * @returns {{label: string, options: {value: string, label: string, selected: boolean}[]}[]} one group per module
 */
export const exerciseGroups = (topic, strings, selected, grade) => (topic === PROJECTS
    ? projectGroups(strings, selected, grade) : TOPICS[topic].modules.map((module) => {
    const name = strings[`module_${module}`];
    const options = PRESETS.filter((p) => p.module === module)
        .map((p) => ({value: `preset:${p.id}`, label: strings[`preset_${p.id}_title`]}));
    options.push({value: `module:${module}`, label: strings.freesim(name)});
    return {label: name, options: options.map((o) => ({...o, selected: o.value === selected}))};
}));

/**
 * The mode an exercise has when the scenario does not set one.
 *
 * @param {Object} config
 * @returns {string}
 */
const defaultMode = (config) => {
    const preset = config.preset ? presetById(config.preset) : null;
    return preset ? preset.mode : 'sandbox';
};

/**
 * The modes an exercise can have: predict-observe-explain only for a preset with a question.
 *
 * @param {Object} config
 * @param {Object} strings
 * @returns {{value: string, label: string, selected: boolean}[]}
 */
export const modeOptions = (config, strings) => {
    const preset = config.preset ? presetById(config.preset) : null;
    const mode = config.mode || defaultMode(config);
    return MODES.filter((m) => m !== 'poe' || (preset && preset.poe))
        .map((value) => ({value, label: strings[`mode_${value}`], selected: value === mode}));
};

/**
 * The defaults of the parameters of an exercise: the simulation's, under the preset's.
 *
 * @param {Object} run expanded scenario
 * @returns {Object}
 */
const paramDefaults = (run) => paramValues(run.sim.params, run.preset ? run.preset.params || {} : {});

/**
 * The parameter fields of an exercise, with the values of the scenario.
 *
 * @param {Object} config
 * @param {Object} strings
 * @returns {Object[]} id, label, unit, and range (min, max, step, value), check (checked), select (options) or text
 *     (value); empty when the module has no simulation yet
 */
export const paramFields = (config, strings) => {
    const run = expand(config);
    if (!run) {
        return [];
    }
    const values = paramValues(run.sim.params, run.params);
    return run.sim.params.map((def) => {
        const field = {id: def.id, label: strings[`param_${def.id}`], unit: def.unit || '', [def.type]: true};
        if (def.type === 'range') {
            Object.assign(field, {min: def.min, max: def.max, step: def.step, value: values[def.id]});
        } else if (def.type === 'check') {
            field.checked = values[def.id];
        } else if (def.type === 'select') {
            field.options = def.options.map((o) => ({value: o, label: strings[`opt_${def.id}_${o}`],
                selected: o === values[def.id]}));
        } else {
            field.value = values[def.id];
        }
        return field;
    });
};

/**
 * A number as a teacher types it, with a decimal comma or point.
 *
 * @param {*} raw
 * @returns {number|null}
 */
export const parseNumber = (raw) => {
    if (typeof raw === 'number') {
        return Number.isFinite(raw) ? raw : null;
    }
    const text = String(raw ?? '').trim().replace(',', '.');
    return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(text) ? Number(text) : null;
};

/**
 * The parameters of the scenario: the values of the fields that differ from the exercise's defaults.
 *
 * @param {Object} run expanded scenario
 * @param {Object} raw values of the fields by id (strings, or booleans for checks)
 * @returns {Object}
 */
const changedParams = (run, raw) => {
    const given = {};
    run.sim.params.forEach((def) => {
        if (!(def.id in raw)) {
            return;
        }
        given[def.id] = def.type === 'range' ? parseNumber(raw[def.id]) : raw[def.id];
    });
    const defaults = paramDefaults(run);
    const values = paramValues(run.sim.params, given);
    const params = {};
    Object.keys(values).forEach((id) => {
        if (values[id] !== defaults[id]) {
            params[id] = values[id];
        }
    });
    return params;
};

/**
 * The template context of the dialog.
 *
 * @param {Object} config the current scenario
 * @param {Object} strings strings by key (of both plugins), with gradelabel(grade) and freesim(moduleName)
 * @returns {Object}
 */
export const dialogContext = (config, strings) => {
    const topic = topicOf(config.module);
    const grade = TOPICS[topic].grade;
    const exercise = exerciseOf(config);
    return {
        grades: GRADES.map((value) => ({value, label: strings.gradelabel(value), selected: value === grade})),
        topics: topicOptions(grade, strings, topic),
        groups: exerciseGroups(topic, strings, exercise, grade),
        modes: modeOptions(config, strings),
        title: config.title || '',
        fixedseed: Number.isInteger(config.seed),
        params: paramFields(config, strings),
    };
};

/**
 * The scenario from the settings of the dialog.
 *
 * When the exercise stays the same, fields the dialog does not show (sim, grading, hints, show) are kept; a new
 * exercise starts from its preset. Mode and parameters are written only where they differ from the exercise.
 *
 * @param {Object} current the scenario being edited, or the starter
 * @param {{exercise: string, mode: string, title: string, fixedSeed: boolean, seed: number, params: Object}} settings
 *     seed is used when a fixed seed is newly chosen
 * @returns {{ok: true, config: Object}|{ok: false, error: string}}
 */
export const buildConfig = (current, settings) => {
    const same = settings.exercise === exerciseOf(current);
    const config = same ? {...current} : starterOf(settings.exercise);
    if (!config) {
        return {ok: false, error: 'invalid'};
    }
    delete config.topic;
    delete config.grade;
    delete config.mode;
    delete config.params;
    if (settings.mode && settings.mode !== defaultMode(config)) {
        config.mode = settings.mode;
    }
    const title = (settings.title || '').trim();
    if (title) {
        config.title = title;
    } else {
        delete config.title;
    }
    if (!settings.fixedSeed) {
        delete config.seed;
    } else if (!Number.isInteger(config.seed)) {
        config.seed = settings.seed;
    }
    const run = expand(config);
    if (run && settings.params) {
        const params = changedParams(run, settings.params);
        if (Object.keys(params).length) {
            config.params = params;
        }
    } else if (same && current.params) {
        // A module without a simulation yet: keep what the scenario had.
        config.params = current.params;
    }
    const modes = modeOptions(config, {}).map((m) => m.value);
    if (!validate(config).ok || (config.mode && !modes.includes(config.mode))) {
        return {ok: false, error: 'invalid'};
    }
    return {ok: true, config};
};
