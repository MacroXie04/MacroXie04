# Updating portfolio content

Edit the canonical JSON files in `assets/data/content/`: `profile`, `education`, `experience`, `additional`, `projects`, and `skills`.

From `pages`, run `npm run sync:content` after changing those files. It regenerates the contact entries, terminal README/experience/skills documents, virtual project files, and initial HTML portfolio. The build and CI tests run `verify:content` and reject stale generated content. Do not edit the generated copies by hand.

Project `caseStudy` records contain the problem, engineering decision, walkthrough steps, and evidence links. Keep evidence links pinned to a reviewed commit and update them when revising a claim. The walkthroughs explain architecture; they do not call the project APIs or imply a live benchmark.

Preview renders `assets/resume/Hongzhe_CV.pdf` directly. Reopen Preview or click Reload PDF to see a replacement. No image export is needed.

After updating the CV, regenerate the PDF from the LaTeX source in `assets/resume` and run `npm run sync:resume` from `pages`. Commit the updated assets and `assets/data/terminal/filesystem.json` together. The command reads the PDF version, page count and size and refreshes both checksums. Builds still run the read-only `npm run verify:resume` check. Update the shared website facts above if they changed.

Project detail links use the existing hash router: `/#/projects/tokenrouter` and `/#/projects/mobileid`. The HTML fallback exposes project details and evidence without requiring JavaScript. The site-wide social preview is `assets/og.jpg`, referenced by the Open Graph and X card metadata in `pages/index.html`.
