# PhysLab button for TinyMCE (tiny_physlab)

**Website:** [PhysLab on CodeLab Edu](https://codelabedu.com/physics-lab-simulations-moodle) · [playground](https://codelabedu.com/play-physlab) · [free question packs](https://codelabedu.com/packs)

A TinyMCE button and menu item (Insert, PhysLab exercise) that puts a PhysLab exercise into any Moodle text. Part of
the PhysLab family: `filter_physlab` (simulations and laboratory exercises), `tiny_physlab` (this one) and
`qtype_physlab` (quiz questions).

**Status: 0.2.0 alpha (phase 3).** The dialog chooses an exercise by grade and topic of the Physics curriculum: the
ready exercises (presets) of filter_physlab, or the free simulation of a module. It sets the mode (free play,
demonstration, laboratory exercise, and predict-observe-explain for presets with a question), a title, the starting
values of the parameters (a decimal comma works) and whether every student gets the same measurements, with a live
preview. The scenario keeps only what differs from the preset. A double click on an exercise in the editor edits it;
settings the dialog does not show (hints, grading) are kept while the exercise stays the same.

Requires `filter_physlab` 0.3.0 or later (its presets). Capability: `tiny/physlab:viewplugin` (teachers and managers).

## Development

```sh
node --import ./tests/register.mjs --test tests/*.test.mjs
```

The model tests need `moodle-filter_physlab` next to this repository (or its path in `FILTER_PHYSLAB`).

## Support the project

This plugin is free and open source, and every feature in it stays free. If it is useful in your teaching, you can support its development:

- [Sponsor on GitHub](https://github.com/sponsors/blagojevicboban)
- [Donate via PayPal](https://paypal.me/blagojevicboban)

A donation is voluntary. It does not unlock features or buy support. Bug reports and ideas are just as welcome in the issue tracker of this repository.

## License

GNU GPL v3 or later.
