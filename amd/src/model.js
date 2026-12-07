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
 * The model of the PhysLab dialog: the template context from a scenario and the scenario from the settings. Pure
 * functions, tested in Node.
 *
 * @module     tiny_physlab/model
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {MODES, MODULES, TOPICS, validate} from 'filter_physlab/schema';

/**
 * The string keys of filter_physlab the dialog needs: the names of the modules and topics.
 *
 * @returns {string[]}
 */
export const filterStringKeys = () => [
    ...MODULES.map((m) => `module_${m}`),
    ...Object.keys(TOPICS).map((t) => `topic_${t}`),
];

/**
 * The template context of the dialog.
 *
 * @param {Object} config the current scenario
 * @param {Object} strings strings by key (of both plugins); gradelabel is a function of the grade
 * @returns {Object}
 */
export const dialogContext = (config, strings) => ({
    groups: Object.entries(TOPICS).map(([topic, {grade, modules}]) => ({
        label: `${strings.gradelabel(grade)}: ${strings[`topic_${topic}`]}`,
        modules: modules.map((id) => ({id, name: strings[`module_${id}`], selected: id === config.module})),
    })),
    modes: MODES.map((value) => ({value, label: strings[`mode_${value}`], selected: value === (config.mode || 'sandbox')})),
    title: config.title || '',
});

/**
 * The scenario from the settings of the dialog. Fields the dialog does not show (params, grading, hints) are kept
 * when an exercise is edited, unless the module changes.
 *
 * @param {Object} current the scenario being edited, or the starter
 * @param {{module: string, mode: string, title: string}} settings
 * @returns {{ok: true, config: Object}|{ok: false, error: string}}
 */
export const buildConfig = (current, settings) => {
    const config = settings.module === current.module ? {...current} : {schema: 'physlab-v1'};
    config.schema = 'physlab-v1';
    config.module = settings.module;
    config.mode = settings.mode;
    const title = (settings.title || '').trim();
    if (title) {
        config.title = title;
    } else {
        delete config.title;
    }
    // The topic and grade follow the module.
    delete config.topic;
    delete config.grade;
    const result = validate(config);
    return result.ok ? {ok: true, config} : {ok: false, error: 'invalid'};
};
