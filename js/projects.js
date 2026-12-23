// Every fact here comes from Rayan's CV or the README / results of the matching repository.
// To add a project: add an entry, then a drawing with the same id in carvings.js.

const gh = (r) => `https://github.com/Lawl1et-1/${r}`;
const page = (r) => `https://lawl1et-1.github.io/${r}/`;

export const groves = {
  proof: 'The first stone',
  signal: 'The listening grove',
  doubt: 'The clearing of doubt',
  growth: 'The growing wood',
  worlds: 'The far glade',
};

export const projects = [
  {
    id: 'onethird', tags: [], grove: 'proof', name: 'The One-Third Theorem',
    kind: 'Preprint, combinatorics, 2026',
    ask: 'In a smallest-possible sorting network, how many pairs of comparators can truly depend on each other?',
    big: '1/3', bigText: 'of all pairs, at most. The bound is reached for every n ≥ 3.',
    text: 'A result about primitive sorting networks: remove two comparators and the damage can exceed the sum of removing each alone, but only for a third of the pairs. Bubble sort and odd-even transposition sort both reach the bound.',
    held: ['The main theorem and its sharpness are formally verified in Lean 4', 'All networks that reach the bound are characterised: neighbouring comparators alternate', 'Independent C and Python programs check the statements for small n'],
    tools: ['Lean 4', 'Mathlib', 'C', 'Python'],
    links: [['Preprint', page('one-third-law')], ['DOI', 'https://doi.org/10.5281/zenodo.25530611'], ['Code', gh('one-third-law')]],
    skills: ['Python'],
  },
  {
    id: 'smell', tags: ['signals'], grove: 'signal', name: 'Teaching AI to Smell',
    kind: 'Final-year project with a classmate, in progress',
    ask: 'Can a very cheap gas sensor be read as if it were a fast, precise one?',
    big: 'MQ-3', bigText: 'one slow, low-cost sensor. A Transformer recovers the ethanol signal hidden in its response.',
    text: 'The sensor smears every event over time. The model learns to undo the smear, and it is measured against reservoir computing and least squares.',
    held: ['First run did better than both baselines on held-out data'],
    tools: ['PyTorch', 'Transformer', 'Time series'],
    links: [], skills: ['PyTorch', 'Transformers', 'Gas-sensor signals'],
  },
  {
    id: 'neurotrace', tags: ['medical', 'signals'], grove: 'signal', name: 'NEUROTRACE',
    kind: 'EEG, graph network and causal Transformer. Research prototype',
    ask: 'When a brain signal changes, which channels started it, and can the model show why?',
    big: '0.909', bigText: 'window AUROC on synthetic EEG with a known answer.',
    text: 'For every second of EEG it learns a directed graph between electrodes, reads the sequence with a Transformer, and explains each flagged event with the path the change took.',
    held: ['Learned edges recover the injected couplings with an edge AUROC of 0.93', 'With its learned graph, it beats the version without one in 21 of 23 patients'],
    tools: ['PyTorch Geometric', 'MNE', 'Captum', 'FastAPI', 'React', 'Three.js'],
    links: [['Live demo', page('neurotrace')], ['Code', gh('neurotrace')]],
    skills: ['PyTorch', 'PyTorch Geometric', 'Graph neural networks', 'Transformers', 'Integrated Gradients', 'EEG with MNE', 'FastAPI', 'React', 'Three.js'],
  },
  {
    id: 'tbi', tags: ['medical'], grove: 'signal', name: 'TBI and Alzheimer’s, as graphs',
    kind: 'Graph learning on public gene-expression data',
    ask: 'Do brains with a past head injury look more like Alzheimer’s brains?',
    big: '+0.36 SD', bigText: 'higher Alzheimer-likeness in donors with a past injury, against matched partners (p = 0.024).',
    text: 'A model learns the Alzheimer’s signature in three cohorts, then scores 106 donors it has never seen. The effect is modest, specific, and carried by no single gene.',
    held: ['The shift is larger than for 99.95% of random gene signatures', 'The Alzheimer’s signature replicates in direction for 86% of genes in a fourth cohort'],
    tools: ['Graph attention', 'Logistic regression', 'ComBat', 'GSEA'],
    links: [['Scores', page('tbi-ad-graphml')], ['Code', gh('tbi-ad-graphml')]],
    skills: ['PyTorch', 'Graph neural networks', 'Integrated Gradients', 'Baseline-first benchmarking'],
  },
  {
    id: 'trust', tags: ['medical'], grove: 'doubt', name: 'Trustworthy Restoration',
    kind: 'MRI and uncertainty',
    ask: 'When a network cleans up a brain scan, what does it quietly remove?',
    big: '73%', bigText: 'of small lesions erased by the U-Net on phantoms at 2x acceleration. Classical TV erased 2%.',
    text: 'Classical, discriminative and generative methods, all measured for accuracy, for lesions erased or invented, and for whether their stated uncertainty is honest.',
    held: ['Conformal calibration brings coverage to 89–91% on new patients', 'Recalibrating on 3 to 5 patients of a new hospital restores 92–94%'],
    tools: ['PyTorch', 'Diffusion', 'Conformal risk control', 'ONNX'],
    links: [['Report', page('trustworthy-restoration')], ['Code', gh('trustworthy-restoration')]],
    skills: ['PyTorch', 'Computer vision', 'Diffusion and flow matching', 'Conformal prediction', 'Calibration', 'Baseline-first benchmarking'],
  },
  {
    id: 'oculoguard', tags: ['medical'], grove: 'doubt', name: 'OculoGuard',
    kind: 'Retinal images under domain shift',
    ask: 'What happens to an eye-disease model when the camera, the clinic or the country changes?',
    big: '0.90 → 0.39', bigText: 'agreement with doctors (QWK), from the hospital it was trained on to EyePACS.',
    text: 'Diabetic-retinopathy grading trained on APTOS 2019 and applied unchanged to IDRiD and EyePACS, across 26 training runs.',
    held: ['Test-time adaptation raised referable-disease AUC by about 0.02 on both outside sets', 'Ensemble uncertainty flags errors well at home (AUROC 0.851)'],
    tools: ['PyTorch', 'SimCLR', 'Grad-CAM', 'Deep ensembles'],
    links: [['Shift Lab', page('oculoguard')], ['Code', gh('oculoguard')]],
    skills: ['PyTorch', 'Computer vision', 'Calibration', 'Baseline-first benchmarking'],
  },
  {
    id: 'simirad', tags: ['medical'], grove: 'doubt', name: 'SimiRad',
    kind: 'Medical image retrieval',
    ask: 'Has a radiologist somewhere already seen an X-ray like this one?',
    big: '15,121', bigText: 'chest X-rays from five institutions, searchable by similarity.',
    text: 'Give it an exam and it returns the closest past cases next to what was reported for them. It assists the radiologist and never diagnoses.',
    held: ['Retrieval loses only about 0.04 mAP between hospitals with similar patients', 'All 4,556 unsupported test images were correctly refused'],
    tools: ['BiomedCLIP', 'RAD-DINO', 'FAISS', 'Gradio', 'ONNX Runtime Web'],
    links: [['Try it', page('simirad')], ['Code', gh('simirad')]],
    skills: ['PyTorch', 'Computer vision', 'Baseline-first benchmarking'],
  },
  {
    id: 'her2', tags: ['medical'], grove: 'doubt', name: 'HER2 Virtual Staining',
    kind: 'Image translation, in progress',
    ask: 'Can a model imagine a costly stain from a cheap one, and admit where it is guessing?',
    big: '4,873', bigText: 'pairs of breast-tissue images, H&E and HER2, behind the study.',
    text: 'Translates routine H&E tissue images toward HER2 staining and draws a map of its own doubt with Monte Carlo dropout.',
    held: ['Data pipeline, splits and a Pyramid Pix2Pix baseline are done', 'Every metric has a control: a real stain from another tissue at the same HER2 level'],
    tools: ['PyTorch', 'Pix2Pix', 'MC dropout', 'Streamlit'],
    links: [['Code', gh('her2-virtual-staining')]],
    skills: ['PyTorch', 'Computer vision', 'Calibration', 'Streamlit'],
  },
  {
    id: 'resist', tags: ['medical'], grove: 'doubt', name: 'Resistance Reversal',
    kind: 'Flow matching on a synthetic cell simulator',
    ask: 'Which three genes would you touch to turn a drug-resistant cell sensitive again?',
    big: '88.8%', bigText: 'coverage on held-out perturbations, for a 90% target.',
    text: 'Searches for up to three gene interventions that move a resistant cell toward a sensitive one, with an ensemble that abstains when it should not be believed.',
    held: ['Intervals are honest on perturbations the model has not seen', 'Shows that the usual accuracy metric rewards models that ignore the perturbation'],
    tools: ['PyTorch', 'Flow matching', 'Split conformal'],
    links: [['Project page', page('resistance-reversal')], ['Code', gh('resistance-reversal')]],
    skills: ['PyTorch', 'Diffusion and flow matching', 'Conformal prediction', 'Baseline-first benchmarking'],
  },
  {
    id: 'morphogen', tags: ['evolution'], grove: 'growth', name: 'MORPHOGEN',
    kind: 'Neuroevolution of living patterns',
    ask: 'If you only describe how a pattern should look, can evolution find the rule that grows it?',
    big: '656', bigText: 'parameters in a rule each cell follows, enough to grow spots, stripes and labyrinths from noise.',
    text: 'Evolved local rules, compared with the classical reaction-diffusion model that is growing on this stone.',
    held: ['All three patterns grew in five out of five seeds', 'Erased tissue grows back'],
    tools: ['PyTorch', 'Evolution strategies', 'CMA-ES', 'Cellular automata'],
    links: [['Live demo', page('morphogen')], ['Code', gh('morphogen')]],
    skills: ['PyTorch', 'Evolutionary algorithms'],
  },
  {
    id: 'reroute', tags: ['evolution'], grove: 'growth', name: 'Reroute',
    kind: 'Evolutionary repair of damaged networks',
    ask: 'Can a damaged network recover without ever seeing what it used to be?',
    big: '95.4%', bigText: 'accuracy after changing only 109 weights, where restoring 109 originals gives 89.9%.',
    text: 'EMIR repairs a wounded network by finding new paths through what survived, with forward passes only.',
    held: ['Strongest black-box method tested: ahead of random search, CMA-ES and SPSA', 'Ties tuned fine-tuning on diffuse damage'],
    tools: ['PyTorch', 'NSGA-II', 'CMA-ES', '30 seeds'],
    links: [['Findings', page('reroute')], ['Code', gh('reroute')]],
    skills: ['PyTorch', 'Evolutionary algorithms', 'Baseline-first benchmarking', 'pytest'],
  },
  {
    id: 'neurodash', tags: ['evolution'], grove: 'growth', name: 'NeuroDash',
    kind: 'Evolution, simulation',
    ask: 'How many generations until something random learns to finish the level?',
    big: '221', bigText: 'generations for the fastest seed. The slowest of five needed 553.',
    text: 'A thousand random brains try a runner level. The best are kept, mutated and sent back. Nothing about the level is ever told to them.',
    held: ['Solved from scratch in all five seeds', 'Deterministic 60 Hz physics: every run replays exactly'],
    tools: ['JavaScript', 'Web Workers', 'Genetic algorithm'],
    links: [['Play', page('neurodash')], ['Code', gh('neurodash')]],
    skills: ['Evolutionary algorithms'],
  },
  {
    id: 'crossy', tags: ['evolution'], grove: 'growth', name: 'Crossy Bots',
    kind: 'Planning and search',
    ask: 'How far ahead do you need to look to cross the road?',
    big: '15', bigText: 'moves of lookahead for the best bot, with duplicate states removed.',
    text: 'Four bots, from one-step lookahead to a deep breadth-first search, with the search tree drawn live over the game. Close in spirit to model-predictive control.',
    held: ['Every prediction is checked against what really happens next', 'Same seed, same world: bots are compared on identical games'],
    tools: ['JavaScript', 'Breadth-first search'],
    links: [['Play', 'https://crossy-bots.vercel.app'], ['Code', gh('crossy-bots')]],
    skills: ['Breadth-first search', 'Model-based lookahead'],
  },
  {
    id: 'cellula', tags: ['web'], grove: 'worlds', name: 'Cellula',
    kind: '3D web, education, in French and English',
    ask: 'What does a disease do, seen from inside the cell?',
    big: '31', bigText: 'diseases, simulated step by step from 96 cited sources.',
    text: 'A voyage through a living human cell, organelle by organelle, down to the double helix. It can even be steered with your hands in front of a webcam.',
    held: ['Every source checked against NCBI', 'No axe-core accessibility violations, with a text version when 3D is unavailable'],
    tools: ['Next.js', 'TypeScript', 'React Three Fiber', 'GLSL'],
    links: [['Code', gh('cellula')]],
    skills: ['TypeScript', 'React', 'Three.js'],
  },
  {
    id: 'chronos', tags: ['web'], grove: 'worlds', name: 'CHRONOS',
    kind: '3D web, alternate history',
    ask: 'Change one event. What does the rest of history do?',
    big: '5', bigText: 'defining events for any place and era. Alter one and watch the timeline split.',
    text: 'Spin a globe, pick a country and a year, then break a moment. A language model writes the branch that grows from it, and each milestone can branch again.',
    held: ['Each branch gets an impact score from 0 to 100 across five dimensions', 'Works in French and English, with a demo that needs no key'],
    tools: ['React', 'TypeScript', 'Three.js', 'Express', 'LLM API'],
    links: [['Live demo', page('chronos')], ['Code', gh('chronos')]],
    skills: ['TypeScript', 'React', 'Three.js'],
  },
  {
    id: 'robustify', tags: ['web'], grove: 'worlds', name: 'Robustify, redesigned',
    kind: 'Interface design and front end',
    ask: 'How do you make invisible protection something people can see?',
    big: 'UI only', bigText: 'The product belongs to Robustify. The interface is my redesign.',
    text: 'A marketing page rebuilt around a 3D specimen that re-randomises on every build, with a working kill-switch demo and matching light and dark themes.',
    held: ['Reduced-motion support throughout', 'A documented design system'],
    tools: ['Next.js', 'React Three Fiber', 'TypeScript'],
    links: [['Redesign', 'https://robustify-redesign.vercel.app'], ['Code', gh('robustify-redesign')]],
    skills: ['TypeScript', 'React', 'Three.js'],
  },
];

export const featured = ['oculoguard', 'neurotrace', 'trust', 'reroute'];
export const filters = [['all', 'All 16'], ['medical', 'Medical AI'], ['signals', 'Signals'], ['evolution', 'Evolution and games'], ['web', 'Web']];

// The Written Stone. `what` says what each text is, in plain words. Nothing here is peer-reviewed.
// The Written Stone holds written work only. Everything else is a project and lives on the Project Stone.
export const articles = [
  { name: 'The One-Third Theorem for Primitive Sorting Networks', what: 'Preprint, 2026. Not peer-reviewed.', big: '1/3', bigText: 'At most a third of the comparator pairs in a smallest-possible sorting network can truly depend on each other.', text: 'Bubble sort and odd-even transposition sort both reach the bound. The main theorem and its sharpness are formally verified in Lean 4.', links: [['Preprint', page('one-third-law')], ['DOI', 'https://doi.org/10.5281/zenodo.25530611'], ['Code', gh('one-third-law')]] },
];

export const skillGroups = [
  { name: 'Deep learning', items: ['PyTorch', 'PyTorch Geometric', 'Graph neural networks', 'Transformers', 'Diffusion and flow matching'] },
  { name: 'Uncertainty and evaluation', items: ['Conformal prediction', 'Calibration', 'Integrated Gradients', 'Baseline-first benchmarking'] },
  { name: 'Signals and images', items: ['EEG with MNE', 'Gas-sensor signals', 'Image processing', 'Computer vision'] },
  { name: 'Learning and search', items: ['Reinforcement learning', 'Stable-Baselines3', 'Evolutionary algorithms', 'Breadth-first search', 'Model-based lookahead'] },
  { name: 'Research practice', items: ['Research ethics', 'Health data privacy'] },
  { name: 'Tools and web', items: ['Python', 'MATLAB and Simulink', 'Git', 'Linux', 'pytest', 'FastAPI', 'Streamlit', 'TypeScript', 'React', 'Three.js'] },
];


// Year: 2026 for all of them, as on the CV. Add a link as a second item, e.g. ['MATLAB Onramp', 'https://...'].
const matlab = (id) => `https://matlabacademy.mathworks.com/progress/share/certificate.html?id=${id}&`, citi = (id) => `https://www.citiprogram.org/verify/?${id}`;
// From the CV and from his LinkedIn page (December 2026). An entry with a link opens the certificate.
export const training = [
  ['MathWorks MATLAB Academy', [['Machine Learning Onramp', matlab('bba427c4-40e0-4c8a-935f-46fdac7df1ab')], ['Deep Learning Onramp', matlab('87ed3108-89f3-4d7e-af99-0ec96c904df6')], ['Reinforcement Learning Onramp', matlab('630f5469-0e43-4054-b421-1a1d5d53cb97')], ['Image Processing Onramp', matlab('ebdd6f3c-dc89-44e3-b6e3-cde5aab8e11c')], ['MATLAB Onramp', matlab('26a61524-b021-4a1c-83a1-65d4d3ee37a8')], 'Computer Vision Onramp', 'Simulink Onramp', 'Simulink Fundamentals', 'Control Design Onramp with Simulink']],
  ['CITI Program', [['Biomedical Research Investigators (Stage 2, Refresher)', citi('w8b4b2753-9037-405c-a678-9632118e6369-81451010')], ['Data or Specimens Only Research', citi('w4bfbc6a1-bdaf-4134-b9be-f530c54d4e82-81451021')], ['Data or Specimens Only (Stage 2, Refresher)', citi('w10d9faf4-2e4d-4462-9a77-85ad33c62e9c-81535693')]]],
  ['Hugging Face', [['Deep Reinforcement Learning Course', 'https://huggingface.co/Lawl1et-1/deep-rl-course-certificate']]],
  ['NVIDIA Deep Learning Institute', ['Deep learning training course', 'Software-in-the-Loop Testing for Robots With OpenUSD, Isaac Sim, and ROS', 'Generating High-Quality Motion Data for Robotics With MobilityGen']],
];

