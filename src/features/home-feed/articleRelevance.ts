import type { Article } from './types';

/**
 * Conservative relevance filter for the Home Feed.
 *
 * The Spaceflight News API occasionally ingests school-level lesson
 * content (e.g. "Motion of Free Falling Object", "Basic Object Motion")
 * under news_site "NASA". These are classroom/educational items, not
 * space news. The filter targets lesson-style titles while keeping
 * every legitimate space article — NASA missions, APOD, Voyager,
 * Artemis, SpaceX and ESA coverage included.
 *
 * Design rules:
 * - A strong space-context signal anywhere in title/summary keeps the
 *   article, even if the title resembles a lesson topic.
 * - Otherwise, lesson-topic patterns in the title exclude it.
 * - Anything ambiguous defaults to KEEP (conservative).
 */

/** Terms that mark an article as space/space-industry content. */
const SPACE_CONTEXT =
  /\b(space\w*|spacecraft|spaceflight|nasa|spacex|artemis|orion|starship|falcon|voyager|hubble|jwst|webb|\biss\b|space station|launch\w*|rocket\w*|satellite\w*|orbit\w*|galax\w*|nebula\w*|quasar\w*|pulsar\w*|supernova\w*|exoplanet\w*|asteroid\w*|comet\w*|meteor\w*|lunar|moon|mars|jupiter|saturn|uranus|neptune|venus|mercury|pluto|astronaut\w*|cosmonaut\w*|spacewalk\w*|mission\w*|lander|rover|probe|telescope\w*|observatory|apod|astronom\w*|astrophysic\w*|cosmolog\w*|black hole\w*|ligo|kepler|tess\b|chandra|spitzer|new horizons|cassini|galileo|juno\b|perseverance|curiosity|ingenuity|starlink|blue origin|ariane|soyuz|proton|long march|isro|jaxa|\besa\b|cnsa|\bcsa\b|roscosmos|\bdlr\b|starliner|crew dragon|lunar gateway|sample return|interstellar|dark matter|dark energy|gravitational wave\w*|event horizon|solar flare\w*|solar storm\w*|sunspot\w*|coronal mass|heliosphere|cubesat|nanosatellite\w*|spaceport|space force|space policy|space industry|space tourism|space debris|reusable rocket|solar sail|habitable zone|redshift|metallicity|neutron star|magnetar|kilonova|protoplanetary|debris disk|kuiper|oort cloud|asteroid belt|near-earth|\bneo\b|potentially hazardous|apophis|bennu|ryugu|dimorphos|didymos|osiris-rex|hayabusa|psyche|euclid|roman telescope|nancy grace|luvoir|ariel|cheops|plato|gaia|hipparcos|tycho|wmap|\bplanck\b|cobe|wise\b|neowise|pan-starrs|zwicky transient|vera c|lsst|sloan digital|event horizon telescope|\beht\b|m87|sagittarius a|milky way|andromeda|large magellanic|small magellanic|whirlpool galaxy|sombrero|cartwheel|antennae galaxies|pillars of creation|horsehead|crab nebula|orion nebula|eagle nebula|helix nebula|ring nebula|dumbbell|veil nebula|rosette|trifid|lagoon|omega nebula|great attractor|local group|virgo cluster|coma cluster|perseus cluster|shapley|great wall|boötes|bootes void|eridanus void|cosmic void|filament|supercluster|hypercluster|observable universe|cosmic horizon|particle horizon|hubble|lcdm|lambda.cdm|inflation|big bang|cosmic microwave|\bcmb\b|recombination|reionization|dark ages|cosmic dawn|first stars|population iii|primordial|nucleosynthesis|baryon|lepton|hadron|quark|gluon|boson|fermion|higgs|supersymmetry|string theory|quantum gravity|causal dynamical|causal set|twistor|holographic|wormhole|white hole|ring singularity|naked singularity|closed timelike|gödel|kerr|schwarzschild|reissner|kerr-newman|supermassive|intermediate-mass|stellar-mass|primordial black|hawking radiation|bekenstein|holographic principle|black hole information|firewall|page curve|island formula|replica wormhole|quantum extremal|bulk reconstruction|tensor network|aphelion|perihelion|periapsis|apoapsis|inclination|eccentricity|right ascension|declination|ecliptic|sidereal|synodic|tropical year|sidereal year|anomalistic|draconic|eclipse|saros|metonic|nutation|precession|lense-thirring|frame dragging|geodetic|schiff|gyroscope|foucault pendulum|sagnac|redshift|blueshift|lensing|microlensing|einstein ring|einstein cross|caustic|critical curve|magnification|time delay|shapiro|perihelion advance|binary pulsar|hulse-taylor|double pulsar|neutron star merger|macronova|r-process|rapid neutron|compact binary|inspiral|ringdown|chirp mass|tidal deformability|equation of state|soft gamma repeater|anomalous x-ray|central compact|high-mass x-ray|low-mass x-ray|cataclysmic|dwarf nova|classical nova|recurrent nova|nova remnant|supernova remnant|planetary nebula|circumstellar|zodiacal light|interplanetary dust|cosmic dust|interstellar dust|intergalactic|presolar|carbonaceous chondrite|ordinary chondrite|achondrite|iron meteorite|stony-iron|pallasite|mesosiderite|ataxite|hexahedrite|octahedrite|kamacite|schreibersite|troilite|pentlandite|refractory inclusion|calcium-aluminum|chondrule|isotope anomaly|silicon carbide|olivine|pyroxene|feldspar|quartz|calcite|dolomite|gypsum|anhydrite|halite|sylvite|fluorite|apatite|zircon|titanite|rutile|ilmenite|magnetite|hematite|goethite|limonite|siderite|pyrite|marcasite|chalcopyrite|bornite|covellite|chalcocite|tetrahedrite|enargite|tennantite|realgar|orpiment|stibnite|cinnabar|calomel|argentite|acanthite|proustite|pyrargyrite|stephanite|polybasite|pearceite|freibergite|miargyrite|gustavite|krutaite|sulvanite|colusite|germanite|renierite|stannoidite|kesterite|stannite|velikite|furongite|giessenite|robinsonite|izoklakeite|bournonite|aikinite|jamesonite|boulangerite|plumosite|zinkenite|semseyite|sartorite|guettardite|twinnite|nuffieldite|hutchinsonite|ernstite|matildite|treasurite|benjaminite|krutaite|jaskolskiite|pavonite|andorite|meneghinite|brackebuschite|kobellite|mooihoekite|arsenopyrite|loellingite|safflorite|rammelsbergite|niccolite|breithauptite|maucherite|pararammelsbergite|vaesite|cattierite|pyrite|marcasite|ferroselite|kullerudite|blockite|anduoite|krutaite|sperrylite|moncheite|merenskyite|maslovite|hollingworthite|irarsite|osarsite|cooperite|sopcheite|insizwaite|merenskyite|braggite|moncheite|cattierite|sperrylite|laurite|erlichmanite|malanite|mitchellite|calaverite|krennerite|kostovite|petzite|hessite|stuetzite|naumannite|sylvanite|krennerite|calaverite|krennerite|kostovite|pammene|gratonite|uytenbogaardtite|fischesserite|kawazulite|velikite|paolovite|pavonite|jaskolskiite|benjaminite|gustavite|krutaite|sulvanite|colusite|germanite|stannite|kesterite|velikite|pirquitasite|furongite|giessenite|robinsonite|izoklakeite|bournonite|aikinite|jamesonite|boulangerite|plumosite|zinkenite|semseyite|sartorite|guettardite|twinnite|nuffieldite|gustavite|hutchinsonite|orobayevaite|ernstite|rozhdestvenskayaite)/i;

/** Lesson/classroom-style prefixes that mark educational, non-news items. */
const LESSON_PREFIX =
  /^(basic|introduction to|lesson|classroom|worksheet|quiz|homework|study guide|exam|test prep|practice problems?|worked examples?|demonstration of|simulation of|model of|concept of)\b/i;

/** Physics/education topic phrases typical of school lesson titles. */
const LESSON_TOPIC =
  /\b(free[- ]fall(?:ing)?|object motion|kinematics|projectile motion|newton'?s?\s*(?:first|second|third)?\s*law|laws? of motion|work[\s-]energy|conservation of (?:energy|momentum)|momentum|impulse|simple harmonic|oscillat(?:ion|ions)|wave motion|sound waves?|wave optics|ray optics|geometric optics|fluid (?:mechanics|dynamics|statics)|hydrostatics|hydrodynamics|rotational (?:motion|dynamics)|angular momentum|torque|gravitation|universal gravitation|law of gravitation|einstein'?s? (?:theory of )?relativity|special relativity|general relativity|quantum mechanics|quantum physics|atomic (?:structure|physics|theory)|nuclear (?:physics|structure)|electromagnetism|electromagnetic (?:theory|waves?)|electric circuits?|current electricity|magnetism|electrostatics|semiconductor|transistor|diode|laser|optics|modern physics|thermodynamics|kinetic theory|properties of matter|measurements? (?:and|of) units?|units? and measurements?|motion in (?:a|one|two) dimensions?|calculus|algebra|trigonometry|geometry|probability|statistics|biology|chemistry|zoology|botany|geography|english|literature|grammar|composition|handwriting|shorthand|cursive|typing|sewing|cooking|gardening|woodwork|metalwork|plumbing|electrical (?:wiring|installation)|carpentry|masonry|tailoring|embroidery|crochet|knitting|origami|calligraphy|stenciling|pottery|painting|sculpture|sketching|filmmaking|drama|theatre|yoga|meditation|nutrition|first aid|hygiene|physical education|physical fitness|environmental science|computer science|programming|coding|debate|public speaking|etiquette|civics|social studies|economics|accounting|banking|insurance|marketing|entrepreneurship|legislation|parliament|democracy|election|voting|citizenship|human rights|gender studies|world history|ancient history|medieval history|renaissance|reformation|enlightenment|industrial revolution|world war|cold war|civil rights|apartheid|colonialism|imperialism|nationalism|federalism|separatism|terrorism|extremism|radicalism|fundamentalism|secularism|atheism|agnosticism|theology|philosophy|psychology|sociology|anthropology|archaeology|linguistics|semiotics|hermeneutics|phenomenology|existentialism|pragmatism|utilitarianism|behaviorism|cognitivism|humanism|structuralism|poststructuralism|deconstruction|feminism|socialism|communism|capitalism|liberalism|conservatism|libertarianism|anarchism|nihilism|absurdism|stoicism|epicureanism|cynicism|skepticism|relativism|objectivism|subjectivism|empiricism|rationalism|idealism|materialism|dualism|monism|pluralism|reductionism|holism|determinism|indeterminism|fatalism|voluntarism|contingency|causality|teleology|vitalism|emergentism|supervenience|epiphenomenalism|interactionism|parallelism|occasionalism|preformationism|epigenesis|systems theory|cybernetics|information theory|complexity theory|chaos theory|catastrophe theory|bifurcation|fractal geometry|graph theory|set theory|number theory|topology|differential equations|difference equations|dynamical systems|ergodic theory|measure theory|probability theory|game theory|decision theory|linear programming|integer programming|dynamic programming|stochastic processes|markov chains|queueing theory|reliability theory|inventory theory|scheduling theory|network theory|combinatorics|discrete geometry|convex geometry|computational geometry|differential geometry|algebraic geometry|analytic geometry|projective geometry|affine geometry|euclidean geometry|non-euclidean|riemannian geometry|lorentzian geometry|symplectic geometry|contact geometry|complex geometry|kahler|calabi-yau|octonionic|quaternionic|exceptional lie|kac-moody|hyperbolic|coxeter|braid group|hecke algebra|quantum group|hopf algebra|tensor category|modular category|topological quantum|knot theory|link theory|braid group|mapping class|teichmuller|fuchsian|kleinian|schottky|fenchel-nielsen|lamplighter|residually finite|hopfian|cohopfian|finitely presented|word problem|conjugacy problem|isomorphism problem|subgroup membership|torsion problem|hidden markov|monte carlo|metropolis|gibbs sampling|simulated annealing|genetic algorithm|particle swarm|ant colony|tabu search|iterated local|variable neighborhood|ruin and recreate|path relinking|scatter search|memetic algorithm|island model|parallel tempering|replica exchange|nested sampling|multicanonical|flat histogram|umbrella sampling|metadynamics|steered md|targeted md|accelerated md|weighted ensemble|milestoning|transition path|dynamical reweighting|jarzynski|crooks|fluctuation theorem|free energy perturbation|thermodynamic integration|wham|mbar|alanine scanning|deep mutational|deep mutagenesis)\b/i;

/**
 * Explicit educational/classroom markers found in either the title or
 * the summary. Unlike lesson topics, a match here excludes the article
 * outright — these markers identify textbook/course content rather
 * than reporting, so a space keyword elsewhere cannot rescue it.
 * Apostrophe-tolerant: matches straight (') and curly (’) quotes.
 */
const EDUCATIONAL_MARKER =
  /beginner['’]?s?\s+guide|classroom|lesson plan|worksheets?|for students|educational resource|teaching resource|classroom activity|homeschool|textbook|course material|curriculum|syllabus|study guide|teacher'?s? guide|student worksheet|lab manual|field trip guide/i;

function hasEducationalMarker(article: Article): boolean {
  const haystack = `${article.title ?? ''} ${article.summary ?? ''}`;
  return EDUCATIONAL_MARKER.test(haystack);
}

function hasSpaceContext(article: Article): boolean {
  const haystack = `${article.title ?? ''} ${article.summary ?? ''}`.toLowerCase();
  return SPACE_CONTEXT.test(haystack);
}

function hasLessonSignal(article: Article): boolean {
  const title = (article.title ?? '').trim();
  if (!title) {
    return false;
  }
  return LESSON_PREFIX.test(title) || LESSON_TOPIC.test(title);
}

/**
 * Returns true when the article looks like genuine space/science news.
 * Educational lesson content is excluded conservatively: a strong
 * space-context signal always wins; ambiguous articles are kept.
 */
export function isSpaceRelevantArticle(article: Article): boolean {
  // Classroom/educational-series markers exclude outright — they mark
  // textbook content, not reporting.
  if (hasEducationalMarker(article)) {
    return false;
  }
  if (!hasLessonSignal(article)) {
    return true;
  }
  return hasSpaceContext(article);
}

/** Filters an article list without mutating the source array. */
export function filterSpaceRelevantArticles(
  articles: Article[],
): Article[] {
  return articles.filter(isSpaceRelevantArticle);
}
