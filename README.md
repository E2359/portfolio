# Ye Teng · Data science portfolio

[View the portfolio](https://e2359.github.io/portfolio/) · [Projects](https://e2359.github.io/portfolio/projects/) · [Résumé](https://e2359.github.io/portfolio/resume/) · [Contact](https://e2359.github.io/portfolio/contact/)

I study data science and mathematics at UC San Diego. I use Python to evaluate models and JavaScript to build interactive tools.

## Selected projects

| Project | What to look for |
| --- | --- |
| [Recipe nutrition](https://e2359.github.io/Recipe-Health-Analysis/) | Protein prediction RMSE fell from 31.79 to 21.32. The error analysis shows which recipes remained difficult. |
| [RoomScout](https://e2359.github.io/roomscout-ucsd/) | Search for DSC 010, choose a lecture, then add it to a schedule you can export. The prototype uses a fall 2026 snapshot. |
| [Student performance](https://github.com/E2359/Student-Performance-Analysis) | Reproduce the baseline that scores 88.46% accuracy while missing every failing student in the test set. |
| [Supplement reviews](https://github.com/E2359/Sports-Supplement-Popularity-Analysis) | Compare prices and review counts within one category and across the full catalog. Includes code and data from a team project. |

## How the site works

The home page and gallery share [one project catalog](lib/projects.json). [The renderer](global.js) resolves links relative to the module so the site works under the GitHub Pages subdirectory and on a local server. The gallery combines text search with a keyboard-accessible D3 year filter.

The site began as UC San Diego DSC 106 coursework. The [code history](https://e2359.github.io/portfolio/meta/) uses a saved Git snapshot to illustrate commits with a linked scatterplot and file view. The [Bluebikes map](https://e2359.github.io/portfolio/bikewatching/) requires a public Mapbox token.

## Run locally

From the repository root, serve the static files with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost](http://127.0.0.1:8000/). The project cards require no build step. The D3 views and the live GitHub statistics use external services.

To refresh the code history after committing changes, run `npx elocuent -d . -o meta/loc.csv --spaces 2`.
