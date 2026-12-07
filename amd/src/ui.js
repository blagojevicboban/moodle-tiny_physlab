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
 * The PhysLab dialog in TinyMCE: choose the module and mode, set a title, see it live, insert or edit.
 *
 * @module     tiny_physlab/ui
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import ModalSaveCancel from 'core/modal_save_cancel';
import ModalEvents from 'core/modal_events';
import Templates from 'core/templates';
import Notification from 'core/notification';
import {getString, getStrings} from 'core/str';
import {init as renderEmbeds} from 'filter_physlab/viewer';
import {MODES} from 'filter_physlab/schema';
import {component} from './common';
import {STARTER, buildEmbedHtml, parseEmbedConfig} from './embed';
import {dialogContext, filterStringKeys, buildConfig} from './model';

const TINY_KEYS = ['dialogtitle', 'insert', 'update', 'placeholder', 'error_invalid', 'error_toolarge', 'previewfailed',
    ...MODES.map((m) => `mode_${m}`)];

/**
 * Load the strings of the dialog.
 *
 * @returns {Promise<Object>} strings by key, and gradelabel(grade)
 */
const loadStrings = async() => {
    const requests = TINY_KEYS.map((key) => ({key, component}))
        .concat(filterStringKeys().map((key) => ({key, component: 'filter_physlab'})));
    const [values, grade1, grade2] = await Promise.all([
        getStrings(requests),
        getString('gradelabel', component, 1),
        getString('gradelabel', component, 2),
    ]);
    const strings = {gradelabel: (grade) => (grade === 1 ? grade1 : grade2)};
    requests.forEach((request, i) => {
        strings[request.key] = values[i];
    });
    return strings;
};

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
    const strings = await loadStrings();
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
    const read = () => buildConfig(current, {
        module: field('module').value,
        mode: field('mode').value,
        title: field('title').value,
    });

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

    root.addEventListener('change', (e) => {
        if (e.target.matches('[data-setting]')) {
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
