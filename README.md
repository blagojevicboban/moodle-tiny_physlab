# PhysLab button for TinyMCE (tiny_physlab)

A TinyMCE button and menu item (Insert, PhysLab exercise) that puts a PhysLab exercise into any Moodle text. Part of
the PhysLab family: `filter_physlab` (simulations and laboratory exercises), `tiny_physlab` (this one) and
`qtype_physlab` (quiz questions).

**Status: 0.1.0 alpha (phase 0).** The dialog offers the 15 modules grouped by grade and topic of the Physics
curriculum, the mode (free play, demonstration, predict-observe-explain, laboratory exercise) and a title, with a live
preview. A double click on an exercise in the editor edits it; settings the dialog does not show are kept. Ready
exercises (presets) and their parameters come in phase 3.

Requires `filter_physlab`. Capability: `tiny/physlab:viewplugin` (teachers and managers).

## Development

```sh
node --import ./tests/register.mjs --test tests/*.test.mjs
```

The model tests need `moodle-filter_physlab` next to this repository (or its path in `FILTER_PHYSLAB`).

## License

GNU GPL v3 or later.
