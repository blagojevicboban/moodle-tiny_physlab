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
 * Commands of tiny_physlab: the toolbar button and menu item open the PhysLab dialog; a double click on an exercise
 * edits it.
 *
 * @module     tiny_physlab/commands
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {getStrings} from 'core/str';
import {component, buttonName, menuItemName, icon, iconSvg} from './common';

/**
 * Load the dialog lazily and open it.
 *
 * @param {Object} editor
 * @param {Element|null} [existingNode]
 */
const open = (editor, existingNode = null) => {
    import('tiny_physlab/ui-lazy').then((ui) => {
        ui.open(editor, existingNode);
        return null;
    }).catch(() => null);
};

/**
 * The PhysLab exercise element that contains a node, if any.
 *
 * @param {Node|null} node
 * @returns {Element|null}
 */
export const findEmbed = (node) => {
    if (!node || node.nodeType !== 1) {
        return null;
    }
    return node.closest('[data-physlab]');
};

/**
 * Set up the icon, the toolbar button, the menu item and editing by double click.
 *
 * @returns {Promise<Function>}
 */
export const getSetup = async() => {
    const [buttonTitle, menuTitle] = await getStrings([
        {key: 'buttontitle', component},
        {key: 'menuitem', component},
    ]);

    return (editor) => {
        editor.ui.registry.addIcon(icon, iconSvg);
        // The button edits the selected exercise, or inserts a new one.
        const action = () => open(editor, findEmbed(editor.selection.getNode()));
        editor.ui.registry.addButton(buttonName, {icon, tooltip: buttonTitle, onAction: action});
        editor.ui.registry.addMenuItem(menuItemName, {icon, text: menuTitle, onAction: action});
        editor.on('dblclick', (e) => {
            const embed = findEmbed(e.target);
            if (embed) {
                editor.selection.select(embed);
                open(editor, embed);
            }
        });
    };
};
