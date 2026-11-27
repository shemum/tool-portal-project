# CLAUDE.md

## Tech Stack
- Plain HTML, CSS, and JavaScript only.
- No frameworks and no libraries that require a build step.
- No build step: files must open directly in a browser.

## Project Structure
The repository is nearly empty for now. Planned layout:

- `index.html` – the home page, at the top level
- `css/` – stylesheets
- `js/` – JavaScript files
- Other pages go at the top level or in subfolders, as needed

Update this section when the structure changes.

## Key Requirements
1. Every page must be responsive and work on desktop, tablet and phone.
2. Users can toggle between a light and a dark theme. The default is the light theme.
3. Text must stay easy to read, with good contrast, in both the light and the dark theme.

## Rules for Claude
- Explain technical terms in plain language.
- Ask before making big changes.
- Ask rather than guess when something is unclear.

## Feature Plan
A web portal where visitors try small web tools. Audience: Operations Management students in a CET (Engineering Technology) program.

### Portal structure
- **Homepage** (`index.html`): a short intro and a grid of tool cards, one card per tool.
- **Opening a tool:** the visitor clicks a card and lands on that tool's own page, `tools/<tool-name>/index.html`.
- **Getting back:** every page has a header with the portal name linking to the homepage, plus the light/dark theme toggle.
- **Adding a new tool later:** create a new folder `tools/<tool-name>/` with its page and script, then add one card for it to the grid on the homepage. Nothing else needs to change.

### Phases
1. **Phase 1: portal plus its first tool.** The homepage, the shared header and theme toggle, and one tool: the Process Chart. The visitor enters steps (description, symbol, time, optional distance) and gets a process chart, time bars and totals.
   - [x] Portal homepage with a "Tool 1 — coming soon" placeholder card that opened a placeholder page and linked back. The placeholder page has since been replaced by the real tool.
   - [x] First real tool: the Process Chart (`tools/process-chart/`) replaced the placeholder. The homepage card opens it, and the header link or "Back to all tools" returns to the homepage.
2. **Phase 2: more tools.** Add further Operations Management tools, one at a time, using the steps above. Which tools is still to be decided.
3. **Phase 3: extras (ideas only).** Possible later additions, such as time-study calculations, saving or exporting results, and importing data. Nothing here is committed.
