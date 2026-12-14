# Fliplet private alpha RC1 review

## Replacement boundary

The private review branch starts at the skill revision. The distribution contains a standalone file snapshot. For any future public release, review that snapshot again and initialize a new, empty repository from approved files. Never push the private branches, tags, refs, patches or commit history to a public remote.

- Removed the entire legacy motion module. timing.js supplies a sine lift, a braking curve and a two-stage canopy opening based on the visible actions.
- Removed the entire combined character module, including the previous third-party drawing base, all legacy costume, pose and head helpers, and the obsolete notice for the removed base. No portion of that module is required. courier.js draws an original fox with Canvas paths, a scarf, a coat, moving feet and a paw anchored to the umbrella.
- Updated renderer.js and street.js to place the fox and animate it using the new functions. render.py changes only the allowed module filenames. The JSON parser, examples, captions, editor controls, CLI arguments and skill files retain their interfaces.
- test_export.py uses an isolated temporary folder to avoid overwriting existing downloads.
- The original kit and prior assets are outside this snapshot. The source for the removed character and motion implementation had been visible in earlier work. This is an independent implementation from required behavior, not a certified separate-team clean-room process.

## File provenance and remaining rights questions

- New Fliplet files are courier.js, timing.js and the two review documents. The existing project supplies the editor, parser, scenes, encoding integration, CLI, tests, JSON examples, skill instructions and README. The artwork is procedural. System fonts are referenced by name.
- The only bundled third-party libraries are identified in THIRD_PARTY_NOTICES.md. Both notices match the respective upstream packages. No additional unverified third-party source or media was identified in the reviewed file set.
- The project owner has not selected a license. Treat every project file outside vendor/ as pending authorization for external redistribution. This technical review does not establish ownership or grant rights. Check terms separately before bundling any external tool or codec.

## Exclusions

Omit version-control metadata and history, previous source trees, the supplied kit and other archives, private media, credentials, caches, environments, generated videos and test captures. Keep user-provided validation inputs outside the release. The skill example and two demo JSON files are project examples.
