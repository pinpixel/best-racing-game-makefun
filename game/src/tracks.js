// tracks.js — the six Velocity Vale GP circuits: a name, a world size, a
// road width, a colour theme and the centreline control points the geometry
// builder smooths into a closed lap. Every shape is an original layout.

export const TRACKS = [
  {
    id: 'meadows',
    name: 'Vale Meadows',
    tagline: 'Fast grassland sweeps under a big sky',
    world: { w: 2600, h: 1900 },
    halfWidth: 52,
    laps: 3,
    theme: {
      ground: '#4d8f3f', patch: '#447f36', patchAlt: '#5da34c',
      road: '#3c3f45', roadEdge: '#e8e6df', kerbA: '#d84040', kerbB: '#f2f2f2',
      line: '#f5f2e8', decor: 'meadow', night: false, sky: '#79a6e8',
    },
    points: [
      [420, 1450], [420, 700], [620, 380], [1100, 300], [1560, 420],
      [1750, 760], [1620, 1080], [1980, 1250], [2150, 1560], [1700, 1700],
      [1150, 1580], [760, 1700],
    ],
  },
  {
    id: 'canyon',
    name: 'Redrock Canyon',
    tagline: 'Hairpins carved between red cliffs',
    world: { w: 2500, h: 1850 },
    halfWidth: 46,
    laps: 3,
    theme: {
      ground: '#c07a3e', patch: '#a8662f', patchAlt: '#d18c4d',
      road: '#4a3a30', roadEdge: '#efe3d0', kerbA: '#b83a26', kerbB: '#f5ead6',
      line: '#f7ecd8', decor: 'canyon', night: false, sky: '#e8b07a',
    },
    points: [
      [380, 1500], [350, 900], [700, 820], [760, 420], [1150, 350],
      [1420, 640], [1180, 900], [1500, 1150], [1950, 950], [2150, 1250],
      [1900, 1600], [1300, 1500], [900, 1680], [560, 1660],
    ],
  },
  {
    id: 'harbor',
    name: 'Night Harbor',
    tagline: 'Dockyard straights under sodium lamps',
    world: { w: 2650, h: 1800 },
    halfWidth: 50,
    laps: 3,
    theme: {
      ground: '#232c3d', patch: '#1d2534', patchAlt: '#2b3648',
      road: '#31363f', roadEdge: '#cfd6de', kerbA: '#c8a028', kerbB: '#20242a',
      line: '#e8ecf2', decor: 'harbor', night: true, sky: '#0d1524',
    },
    points: [
      [400, 1400], [400, 500], [750, 380], [1500, 380], [1850, 560],
      [1650, 850], [2050, 1050], [2250, 820], [2320, 1300], [1950, 1520],
      [1200, 1420], [760, 1560],
    ],
  },
  {
    id: 'snow',
    name: 'Snow Pass',
    tagline: 'A white-knuckle climb through the pines',
    world: { w: 2550, h: 1900 },
    halfWidth: 46,
    laps: 3,
    theme: {
      ground: '#dde5ea', patch: '#ccd6dd', patchAlt: '#eef3f6',
      road: '#565d63', roadEdge: '#f4f7f9', kerbA: '#3a6ea8', kerbB: '#f4f7f9',
      line: '#ffffff', decor: 'snow', night: false, sky: '#b9d2e8',
    },
    points: [
      [450, 1550], [400, 1000], [780, 880], [720, 450], [1150, 330],
      [1500, 560], [1380, 950], [1750, 1120], [2100, 900], [2180, 1350],
      [1800, 1650], [1250, 1520], [900, 1720], [600, 1700],
    ],
  },
  {
    id: 'dunes',
    name: 'Dune Sea',
    tagline: 'Wide desert sweepers, sand on every exit',
    world: { w: 2700, h: 1850 },
    halfWidth: 56,
    laps: 3,
    theme: {
      ground: '#dbb96a', patch: '#cda855', patchAlt: '#e8cc82',
      road: '#5a4632', roadEdge: '#f2e3bc', kerbA: '#a8542c', kerbB: '#f7ecc9',
      line: '#f9f0d2', decor: 'dunes', night: false, sky: '#f0cf8e',
    },
    points: [
      [480, 1380], [430, 750], [800, 420], [1400, 350], [1950, 480],
      [2250, 900], [2050, 1300], [2250, 1560], [1650, 1680], [1050, 1560],
      [680, 1650],
    ],
  },
  {
    id: 'ember',
    name: 'Ember Crater',
    tagline: 'A lava-lit ring around the crater floor',
    world: { w: 2500, h: 1900 },
    halfWidth: 50,
    laps: 3,
    theme: {
      ground: '#2e2320', patch: '#261c19', patchAlt: '#3a2a24',
      road: '#3f3a38', roadEdge: '#d8cfc8', kerbA: '#e05a1e', kerbB: '#2a2320',
      line: '#f2e4d8', decor: 'ember', night: true, sky: '#1c0f0c',
    },
    points: [
      [1250, 1620], [700, 1480], [480, 950], [620, 480], [1150, 300],
      [1700, 420], [1980, 900], [1830, 1330], [1500, 1180], [1420, 1520],
    ],
  },
];

// The championship visits four of the six circuits, in this order.
export const CHAMPIONSHIP_ORDER = ['meadows', 'canyon', 'snow', 'ember'];

export function trackById(id) {
  return TRACKS.find((t) => t.id === id) || TRACKS[0];
}
