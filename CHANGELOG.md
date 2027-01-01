# Changelog

## 1.0.0 (2027010100), 2027-01-01

- Graduated from beta to `MATURITY_STABLE` (1.0.0) alongside `filter_physlab` 1.0.0.

## 0.4.0 - 2026-12-27

- The dialog and its model are loaded only when the button is used, so every page of the site loads less JavaScript.
- The topic Projects lists only the projects of the chosen grade.
- Requires filter_physlab 0.9.0. Maturity: beta.

## 0.3.0

- The dialog has a topic Projects in every grade with the project exercises of filter_physlab (presets whose id starts with project-, for now LED or an ordinary bulb); they are also listed in the topic of their module. New string topic_projects in en, sr_lt and sr_cr.

## 0.2.0

- Phase 3: the dialog chooses grade, topic and exercise (the presets of filter_physlab, or the free simulation of a
  module), the mode (predict-observe-explain only for presets with a question), the title, the starting values of the
  parameters and a fixed seed for the same measurements for every student. Only what differs from the preset is
  written into the scenario. Requires filter_physlab 0.3.0.
- Phase 0: the TinyMCE button and menu item, a dialog with the module (by grade and topic), the mode and a title, a
  live preview, editing by double click. English and Serbian (Latin and Cyrillic) strings.
