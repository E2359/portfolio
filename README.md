# Ye Teng · Data science portfolio

[View the portfolio](https://e2359.github.io/portfolio/) · [Projects](https://e2359.github.io/portfolio/projects/) · [Résumé](https://e2359.github.io/portfolio/resume/) · [Contact](https://e2359.github.io/portfolio/contact/)

I study data science and mathematics at UC San Diego. I use Python and SQL to analyze data and JavaScript to make the results interactive.

## [The 130 lights on the water](https://e2359.github.io/portfolio/#lights)

The [sunset](coast/sunset.svg) and [night](coast/night.svg) scenes show an imagined view of Geisel Library above the Pacific. Each light represents one test case in the [student performance analysis](https://github.com/E2359/Student-Performance-Analysis). Their positions are decorative. Only the counts of passes and failures come from the data.

The [animation](coast/answer.svg) moves those same lights into a grid of predictions. The [controls](coast/scene.js) follow the selected theme and let you replay the transition. All three illustrations have a static view for people who prefer reduced motion. Run `python coast/test_scene.py` to check the point positions and outcome counts.

## [Do cheaper supplements get more reviews?](https://e2359.github.io/portfolio/reviews/)

Compare ten categories, switch between raw and log counts, and group repeated product names. Each change recalculates the scatterplot, fitted line and correlations in your browser. The [Python and SQLite analysis](https://github.com/E2359/Sports-Supplement-Popularity-Analysis) reproduces the main results.

[![Review counts on a log scale against price per serving. The fitted line is almost flat for the catalog and slopes down for whey protein.](reviews/preview.svg)](https://e2359.github.io/portfolio/reviews/)

## Selected projects

| Project | What to look for |
| --- | --- |
| [Recipe nutrition](https://e2359.github.io/Recipe-Health-Analysis/) | Protein prediction RMSE fell from 31.79 to 21.32. The error analysis shows which recipes remained difficult. |
| [RoomScout](https://e2359.github.io/roomscout-ucsd/) | Search for DSC 010, choose a lecture, then add it to a schedule you can export. The prototype uses a fall 2026 snapshot. |
| [Student performance](https://github.com/E2359/Student-Performance-Analysis) | Reproduce the baseline that missed all 15 failures, then compare ridge regression with a training mean using nested cross-validation. |

## How the site works

The home page and gallery share [one project catalog](lib/projects.json). [The renderer](global.js) resolves links relative to the module so the site works under the GitHub Pages subdirectory and on a local server. The gallery combines text search with a keyboard-accessible D3 year filter.

The site began as UC San Diego DSC 106 coursework. The [code history](https://e2359.github.io/portfolio/meta/) uses a saved Git snapshot to illustrate commits with a linked scatterplot and file view. The [Bluebikes map](https://e2359.github.io/portfolio/bikewatching/) requires a public Mapbox token.

## Run locally

From the repository root, serve the static files with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost](http://127.0.0.1:8000/). The project cards require no build step. The D3 views and the live GitHub statistics use external services.

The [pricing study](reviews/) ships with a compact, local copy of the data. Each row contains a category, a numeric identifier for a brand and product name, price per serving and review count. The study requires no API key or external chart library.

To regenerate the data and preview, save the [original CSV](https://github.com/E2359/Sports-Supplement-Popularity-Analysis/blob/d5dcdcfa066a258746d6837f590c512a10dabed8/data/bodybuilding_nutrition_products.csv) in the repository root. Use Python 3.10+ and Node.js 24 to rebuild and run the checks.

```sh
python reviews/build.py bodybuilding_nutrition_products.csv
node --test reviews/model.test.mjs
```

The [tests](reviews/model.test.mjs) compare every category, grouping option and scale with reference values calculated separately in Python.

To refresh the code history after committing changes, run `npx elocuent -d . -o meta/loc.csv --spaces 2`.
