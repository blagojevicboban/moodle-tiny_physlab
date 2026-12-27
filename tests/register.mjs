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
 * Node test setup: resolve filter_physlab/<module> to the amd/src of the filter repository next to this one (or
 * FILTER_PHYSLAB) and Moodle-style extension-less relative imports.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import * as nodeModule from 'node:module';
import {pathToFileURL, fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

export const FILTER_SRC = path.resolve(process.env.FILTER_PHYSLAB ||
    path.join(path.dirname(fileURLToPath(import.meta.url)), '../../moodle-filter_physlab'),
    'amd/src');
export const HAS_FILTER = fs.existsSync(path.join(FILTER_SRC, 'schema-lazy.js'));
/** The presets came with phase 1 of the filter. */
export const HAS_PRESETS = fs.existsSync(path.join(FILTER_SRC, 'presets-lazy.js'));

const resolve = (specifier, context, nextResolve) => {
    const m = /^filter_physlab\/(.+)$/.exec(specifier);
    if (m) {
        return nextResolve(pathToFileURL(path.join(FILTER_SRC, `${m[1]}.js`)).href, context);
    }
    if (specifier.startsWith('.') && !/\.[cm]?js$/.test(specifier)) {
        try {
            return nextResolve(`${specifier}.js`, context);
        } catch {
            // Fall through to the default resolution.
        }
    }
    return nextResolve(specifier, context);
};

nodeModule.registerHooks({resolve});
