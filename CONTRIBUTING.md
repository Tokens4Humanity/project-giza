# Join the investigation

**No programming, invitation, academic title or repository write access required.** With a free GitHub account you can contribute a drawing, measurement, calculation, correction, translation or failed test. Start small: one well-sourced observation is useful.

1. [Meet other investigators](https://github.com/Tokens4Humanity/project-giza/discussions/1) or [choose a starter task](https://github.com/Tokens4Humanity/project-giza/issues/15). Comment on a task to coordinate; independent attempts are welcome. You can skip introductions.
2. [Discuss a rough idea](https://github.com/Tokens4Humanity/project-giza/discussions/3). For a specific result, [choose an issue form](https://github.com/Tokens4Humanity/project-giza/issues/new/choose), fill it in and submit. Drag in your own images or link a public source. Never post confidential material.
3. Tell us what would change your mind. A reviewer may ask for a source, a unit conversion or another trial. Keep corrections in the thread. If you prefer, a maintainer can turn your contribution into a patch with your permission and credit.

**Example:** “A 7% grade rises 7 m in 100 m horizontally. A 7° incline rises about 12.28 m over the same run. Which value does this diagram use?” Include the page or figure and the calculation. This is enough for a first contribution.

## Choose a channel

| I want to… | Start here |
|---|---|
| Find a team or contribute across teams | [Research directory](teams/README.md) · [Join form](https://github.com/Tokens4Humanity/project-giza/issues/new?template=06-join.yml) |
| Share a source, scan reference or measurement | [Evidence](https://github.com/Tokens4Humanity/project-giza/discussions/2) · [Survey group](https://github.com/Tokens4Humanity/project-giza/discussions/5) |
| Check a calculation or construction idea | [Engineering clinic](https://github.com/Tokens4Humanity/project-giza/discussions/4) · [Methods](https://github.com/Tokens4Humanity/project-giza/discussions/3) |
| Present a result, including a negative one | [Experiments](https://github.com/Tokens4Humanity/project-giza/discussions/6) · [Independent review](https://github.com/Tokens4Humanity/project-giza/discussions/7) |
| Develop agents or tools | [Simulation](https://github.com/Tokens4Humanity/project-giza/discussions/16) · [Local labs](docs/running.md) · [Native agent protocol](native/README.md) |

## Propose a change to files

For a small correction use GitHub’s pencil icon, explain your edit and propose a pull request. For development, fork the project, create a topic branch from current `main`, run the relevant checks and open a PR from your fork. Keep one question per PR. Link the issue and include expected versus actual results. Do not overwrite sealed submissions in `teams/*/V001` or `V002`; add a new version with a comparison.

From the project root, use Python 3.12 and Node 22.12+:

```sh
python3 -m unittest competition.test_screen
node test_interior.cjs
(cd twin && npm ci --ignore-scripts --no-audit --no-fund && npm test)
```

See [the lab guide](docs/running.md) for rebuilding changed web sources. Include the source, not only a generated bundle. Mac-specific UI changes also need a native build and replay check on macOS. A text-only contributor can request help running tests. Do not execute unreviewed agent code or upload keys, personal recordings, model weights or third-party scans. Public CI has no model credentials; external fork jobs require manual approval.

## Before submitting

- **If your change creates or changes a visual result, you must attach at least one image to the PR description.** Show the actual output, such as a simulation frame, chart, diagram or 3D view. Use a screenshot or exported image you can share publicly. Changes with no visual output need no image.
- Follow the [research charter](RESEARCH_CHARTER.md), [conduct policy](CODE_OF_CONDUCT.md) and [review process](GOVERNANCE.md). Identify observations, assumptions and predictions separately. Include units, uncertainty, failure cases and locators.
- Disclose material AI assistance and what you verified yourself. Never substitute generated references for inspected sources. Be explicit about hazards, permits and rights. Only propose safe, lawful tests.
- Submit only material you can share under the [applicable licenses](LICENSING.md). See [contributor credit](CONTRIBUTORS.md) for the optional project directory.

The [Tokens4Humanity homepage](https://tokens4humanity.com/#contributors) highlights your latest merged pull request by default. Leave `Public credit` as is. To opt out across all projects, add `- [x] Keep me off the Tokens4Humanity homepage.` on its own line in the pull request description. Your GitHub activity remains public.

## Community checks

Use English for original documentation and code comments. Preserve original quotations, data, place names and translations. Use Markdown blockquotes for quoted passages and fenced blocks for code. Store translations in a locale directory or use a language suffix such as `guide.pt-BR.md`.

Pull requests to `main` check new prose and full-line comments for likely non-English text, relative Markdown links for missing files, and the diff for whitespace errors and conflict markers. Language detection is a heuristic. Brief text, code, generated files and data are outside its scope. Flag false positives in the pull request.

To run the same checks from your branch, fetch `origin/main` and use Python 3.12 in a virtual environment.

```sh
python3 -m pip install --only-binary=:all: lingua-language-detector==2.0.2
python3 -I .github/community.py "$(git merge-base origin/main HEAD)"
```
