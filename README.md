# Academic webpage

My personal academic website. Plain HTML, CSS and JavaScript, no build step.

## Updating it

Edit `updates.json` and commit. It holds two separate lists:

- `carousel`: the big updates under the intro, at most four including the verse
- `news`: the dated list that opens when the carousel is clicked

The verse is replaced once a day by `.github/workflows/verse.yml`, which saves the YouVersion verse of the day to `verse.json`. It needs a repository secret named `YVP_APP_KEY`.

Everything else on the page is in `index.html`.

The background in `light.js` is calculated live in the browser: light strikes a grid of cells at random, slightly more often along one row and one column, so a cross emerges.

## Credits

- Page styles follow [boyugou/academic-homepage-template](https://github.com/boyugou/academic-homepage-template) (MIT)
- Fonts: Inter, Newsreader and JetBrains Mono (SIL OFL 1.1)
- Icons: Font Awesome Free (CC BY 4.0) and Academicons (SIL OFL 1.1)
- `paper.jpg`: overview figure from [arXiv:2604.23523](https://arxiv.org/abs/2604.23523) (CC BY 4.0)
- Daily verse: [YouVersion Platform](https://developers.youversion.com), Berean Standard Bible (public domain)

## Version

V0.25 (December 23, 2026): first public version.
