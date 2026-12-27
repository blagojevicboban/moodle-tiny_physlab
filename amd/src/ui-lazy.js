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
 * The PhysLab dialog in TinyMCE: choose grade, topic and exercise, set mode, title and parameters, see it live, insert
 * or edit.
 *
 * @module     tiny_physlab/ui-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import ModalSaveCancel from 'core/modal_save_cancel';
import ModalEvents from 'core/modal_events';
import Templates from 'core/templates';
import Notification from 'core/notification';
import {getString, getStrings} from 'core/str';
import {init as renderEmbeds} from 'filter_physlab/viewer';
import {MODES} from 'filter_physlab/schema-lazy';
import {loadModule} from 'filter_physlab/presets-lazy';
import {component} from './common';
import {STARTER, buildEmbedHtml, parseEmbedConfig} from './embed';
import {dialogContext, filterStringKeys, paramStringKeys, paramFields, buildConfig, exerciseOf, starterOf, topicOptions,
    exerciseGroups, modeOptions} from './model-lazy';

const TINY_KEYS = ['dialogtitle', 'insert', 'update', 'placeholder', 'error_invalid', 'error_toolarge', 'previewfailed',
    'topic_projects', ...MODES.map((m) => `mode_${m}`)];

/**
 * Load the strings of the dialog.
 *
 * @returns {Promise<Object>} strings by key, gradelabel(grade) and freesim(moduleName)
 */
const loadStrings = async() => {
    const requests = TINY_KEYS.map((key) => ({key, component}))
        .concat(filterStringKeys().map((key) => ({key, component: 'filter_physlab'})));
    const [values, grade1, grade2, freesim] = await Promise.all([
        getStrings(requests),
        getString('gradelabel', component, 1),
        getString('gradelabel', component, 2),
        getString('freesim', component, '{$a}'),
    ]);
    const strings = {
        gradelabel: (grade) => (grade === 1 ? grade1 : grade2),
        freesim: (name) => freesim.split('{$a}').join(name),
    };
    requests.forEach((request, i) => {
        strings[request.key] = values[i];
    });
    return strings;
};

/**
 * Add the strings of the parameters of an exercise.
 *
 * @param {Object} strings
 * @param {Object} config
 * @returns {Promise<void>}
 */
const loadParamStrings = async(strings, config) => {
    const keys = paramStringKeys(config).filter((key) => !(key in strings));
    const values = await getStrings(keys.map((key) => ({key, component: 'filter_physlab'})));
    keys.forEach((key, i) => {
        strings[key] = values[i];
    });
};

/**
 * Replace the options of a select.
 *
 * @param {HTMLSelectElement} select
 * @param {Object[]} items options, or groups with label and options
 */
const fillSelect = (select, items) => {
    select.textContent = '';
    const option = ({value, label, selected}) => {
        const o = document.createElement('option');
        o.value = value;
        o.textContent = label;
        o.selected = !!selected;
        return o;
    };
    items.forEach((item) => {
        if (item.options) {
            const group = document.createElement('optgroup');
            group.label = item.label;
            item.options.forEach((o) => group.appendChild(option(o)));
            select.appendChild(group);
        } else {
            select.appendChild(option(item));
        }
    });
};

/**
 * A seed for "the same measurements for every student".
 *
 * @returns {number}
 */
const newSeed = () => Math.floor(Math.random() * 2147483647);

/**
 * Open the dialog.
 *
 * @param {Object} editor TinyMCE editor
 * @param {Element|null} [existingNode] the .physlab-embed element when editing
 * @returns {Promise<void>}
 */
export const openDialog = async(editor, existingNode = null) => {
    const existing = existingNode ? parseEmbedConfig(existingNode.getAttribute('data-config')) : null;
    const current = existing || STARTER;
    await loadModule(current.module);
    const strings = await loadStrings();
    await loadParamStrings(strings, current);
    const body = await Templates.render('tiny_physlab/dialog', dialogContext(current, strings));
    const modal = await ModalSaveCancel.create({title: strings.dialogtitle, body, large: true, removeOnClose: true});
    modal.setSaveButtonText(existing ? strings.update : strings.insert);
    const root = modal.getBody()[0];
    const error = root.querySelector('[data-region="error"]');
    const showError = (text) => {
        error.textContent = text;
        error.classList.remove('d-none');
    };
    const field = (name) => root.querySelector(`[data-setting="${name}"]`);
    const seed = newSeed();
    const read = () => {
        const params = {};
        root.querySelector('[data-region="params"]').querySelectorAll('[data-param]').forEach((input) => {
            params[input.dataset.param] = input.type === 'checkbox' ? input.checked : input.value;
        });
        return buildConfig(current, {
            exercise: field('exercise').value,
            mode: field('mode').value,
            title: field('title').value,
            fixedSeed: field('fixedseed').checked,
            seed,
            params,
        });
    };

    /**
     * Show the exercise as students will see it.
     */
    const preview = () => {
        const result = read();
        const host = root.querySelector('[data-region="preview"]');
        host.textContent = '';
        error.classList.add('d-none');
        const embed = result.ok ? buildEmbedHtml(result.config, '') : {ok: false};
        if (embed.ok) {
            host.innerHTML = embed.html;
            renderEmbeds();
        }
    };
    const safePreview = () => {
        try {
            preview();
        } catch (e) {
            showError(strings.previewfailed);
        }
    };

    /**
     * A new exercise was chosen: its modes and parameters, then the preview.
     *
     * @returns {Promise<void>}
     */
    const exerciseChanged = async() => {
        const exercise = field('exercise').value;
        const config = exercise === exerciseOf(current) ? current : starterOf(exercise);
        if (config) {
            await loadModule(config.module);
        }
        fillSelect(field('mode'), modeOptions(config, strings));
        await loadParamStrings(strings, config);
        const {html, js} = await Templates.renderForPromise('tiny_physlab/params',
            {params: paramFields(config, strings)});
        Templates.replaceNodeContents(root.querySelector('[data-region="params"]'), html, js);
        safePreview();
    };

    /**
     * A new topic: its exercises, the first one chosen.
     *
     * @returns {Promise<void>}
     */
    const topicChanged = () => {
        fillSelect(field('exercise'), exerciseGroups(field('topic').value, strings, undefined, Number(field('grade').value)));
        return exerciseChanged();
    };

    root.addEventListener('change', (e) => {
        // The controls of the exercise in the preview are the students', not settings.
        if (e.target.closest('[data-region="preview"]')) {
            return;
        }
        const setting = e.target.dataset.setting;
        if (setting === 'grade') {
            fillSelect(field('topic'), topicOptions(Number(field('grade').value), strings));
            topicChanged().catch(Notification.exception);
        } else if (setting === 'topic') {
            topicChanged().catch(Notification.exception);
        } else if (setting === 'exercise') {
            exerciseChanged().catch(Notification.exception);
        } else if (setting || e.target.dataset.param) {
            safePreview();
        }
    });
    modal.getRoot().on(ModalEvents.shown, safePreview);
    modal.getRoot().on(ModalEvents.save, (e) => {
        const result = read();
        if (!result.ok) {
            e.preventDefault();
            showError(strings.error_invalid);
            return;
        }
        const embed = buildEmbedHtml(result.config, strings.placeholder);
        if (!embed.ok) {
            e.preventDefault();
            showError(strings.error_toolarge);
            return;
        }
        if (existingNode) {
            editor.dom.setOuterHTML(existingNode, embed.html);
        } else {
            editor.insertContent(`${embed.html}<p></p>`);
        }
        editor.nodeChanged();
    });
    modal.show();
};

/**
 * Open the dialog and report errors.
 *
 * @param {Object} editor
 * @param {Element|null} [existingNode]
 */
export const open = (editor, existingNode = null) => {
    openDialog(editor, existingNode).catch(Notification.exception);
};
