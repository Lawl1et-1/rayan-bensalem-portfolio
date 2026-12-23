# Rayan Bensalem, portfolio

A portfolio you walk through. The path goes from morning mist to moonlight and passes six places, one for each part of my work.

**[Open the site](https://rayan-bensalem-portfolio.netlify.app)**

![The entrance of the forest: a stone arch between two fox guardians](docs/home.jpg)

## The path

| Place | What you find there |
|---|---|
| About, *who walks here* | Who I am and what I work on |
| Projects, *the Project Stone* | 16 projects, with filters, results and links |
| Articles, *the Written Stone* | The One-Third Theorem for Primitive Sorting Networks (preprint, not peer-reviewed) |
| Certifications, *the Proven Stone* | 16 courses, with a link to the certificate where there is one |
| Skills, *the Living Tree* | Touch a skill to see which projects it helped build |
| Contact, *the water* | A message form, my email and my links |

| | |
|---|---|
| ![The Project Stone](docs/projects.jpg) | ![The Living Tree at night](docs/skills.jpg) |

![The site on a phone: entrance, projects, map and a project page](docs/phone.jpg)

## How it works

- **A world made in code.** The trees, grass, stones, guardians and water are generated in the browser with Three.js and custom GLSL shaders. There are no 3D model files.
- **Projects that draw themselves.** Each project has its own small animated carving on the stone.
- **Made for phones too.** Scroll, swipe between projects, use the back button. Detail adapts to the speed of the device.
- **A living pond.** Touch the water: it splashes, the koi dart away and dive, then come back to look. Every water sound is built from small ringing bubbles, live in the browser.
- **Works without 3D.** If WebGL is missing, the same content appears over a painted background. Visitors who ask for less motion get gentle fades.
- **Keyboard.** Arrow keys, `WASD` or `ZQSD` walk the path, `M` opens the map, `H` hides the text, `Esc` closes.

Built with plain HTML, CSS and JavaScript, [Three.js](https://threejs.org) 0.170 and GLSL. No framework, no build step.

## Run it

```bash
python -m http.server 8000
```

Then open http://localhost:8000. A local server is needed because the site uses JavaScript modules.

## Change the content

Almost everything is in [`js/projects.js`](js/projects.js): projects, articles, skills, certificates and filters.

- **New project:** add an entry to `projects`, a drawing with the same `id` in `js/carvings.js`, and a 960 x 600 screenshot at `img/<id>.jpg`.
- **Credit a teammate:** add `with: ['Name']` to the project.
- **New certificate link:** replace the course name in `training` with `['Course name', 'https://...']`.
- **About:** the text is in `index.html`. The age updates itself (`age` in `js/main.js`).
- **CV:** replace `files/Rayan_Bensalem_CV.pdf`.

## Structure

```
index.html          the page and its text
css/                style.css (everything), plates.css (frames and ornaments)
js/
  main.js           walking, panels, map, form
  projects.js       the content
  carvings.js       one animated drawing per project
  world.js          the forest: path, plants, stones, tree, water, light
  shaders.js        light, fog, wind, water and rock
  sculpt.js         the fox guardians and the water lilies
  stone.js          gives each button its stone
  audio.js          the music and forest sounds, composed live in the browser
img/                screenshots, painted maps, stones for the buttons
files/              the CV
tools/              redraws the button stones (python3 tools/stones.py)
docs/               pictures for this page
```

## Hosting

Static files on Netlify; `netlify.toml` says what to publish. The contact form keeps a copy of each message in Netlify Forms and sends it by email through [Web3Forms](https://web3forms.com). The access key in `js/main.js` is meant to be public. To receive messages at another address, create a new key and replace it.

## Credits

Fonts: Almendra, Philosopher and Alegreya Sans, from Google Fonts. 3D library: Three.js (MIT).

© 2026 Rayan Bensalem. Please ask before reusing the design or the content.

[Email](mailto:bensalemrayanx@gmail.com) · [GitHub](https://github.com/Lawl1et-1) · [LinkedIn](https://www.linkedin.com/in/rayan-bensalem) · [ORCID](https://orcid.org/0009-0001-3041-2714)
