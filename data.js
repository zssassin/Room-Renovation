// Names, finishes, themes, views and the tour. Change words, colours and camera spots here.

export const DESIGNS = {
  1: { name: 'Study and bed', sub: 'Bed along the end wall, curved desk' },
  2: { name: 'With a 55 inch TV', sub: 'Same room, TV left of the screens' },
  3: { name: 'Desk by the window', sub: 'Bed on the quiet wall, daylight at the desk' }
};

/* ---- the interface: how the buttons and panels look. The first one opens by default */
export const LOOKS = { glass: ['Glass', 'Panels float over the room'], showroom: ['Showroom', 'White and clear, options beside the room'], studio: ['Studio', 'Dark, like design software'], gallery: ['Gallery', 'Big title, thin lines, no boxes'] };

/* ---- finishes: colours are sRGB. floor: name, picture, tint, roughness, skirting, swatch */
export const FIN = {
  floor: {
    stone: ['Travertine', 'floor_stone.jpg', [1, 1, 1], .34, [186, 173, 155], '#cbc0af'],
    marble: ['White marble', 'floor_marble.jpg', [1, 1, 1], .16, [222, 220, 216], 'linear-gradient(125deg,#eceae6 42%,#a9abb0 47%,#eceae6 54%)'],
    terrazzo: ['Terrazzo', 'floor_terrazzo.jpg', [1, 1, 1], .24, [206, 199, 187], 'radial-gradient(circle at 30% 35%,#77706a 0 2px,#0000 2.5px),radial-gradient(circle at 66% 62%,#a6765a 0 2px,#0000 2.5px),radial-gradient(circle at 62% 24%,#6e7682 0 1.5px,#0000 2px),#e2dcd1'],
    concrete: ['Concrete', 'floor_concrete.jpg', [1, 1, 1], .46, [150, 146, 140], '#a8a39c'],
    slate: ['Dark slate', 'floor_slate.jpg', [1, 1, 1], .36, [74, 74, 76], '#525254'],
    oak: ['Oak plank', 'floor_oak.jpg', [1, 1, 1], .46, [200, 178, 148], '#bf9565'],
    walnut: ['Walnut plank', 'floor_oak.jpg', [.33, .235, .20], .42, [96, 70, 52], '#6f4d38'],
    grey: ['Grey oak', 'floor_oak.jpg', [.70, .92, 1.34], .48, [168, 160, 148], '#aba092'],
    herring: ['Smoked herringbone', 'floor_herring.jpg', [1, 1, 1], .44, [112, 84, 62], '#7d5a3f'],
    honey: ['Honey herringbone', 'floor_herring.jpg', [2.0, 2.45, 2.7], .46, [198, 170, 134], '#c69a68']
  },
  wall: {   // light tone, dark tone, doors and cabinets that follow the wall
    bone: ['Bone', [226, 217, 203], [198, 187, 171], [218, 209, 195]], chalk: ['Chalk white', [240, 237, 231], [217, 212, 203], [235, 231, 223]], mushroom: ['Mushroom', [190, 177, 161], [161, 147, 131], [186, 173, 158]],
    clay: ['Soft clay', [207, 184, 163], [180, 154, 132], [201, 180, 160]], rose: ['Dusty rose', [207, 173, 162], [180, 144, 134], [203, 171, 161]], terracotta: ['Terracotta', [186, 120, 90], [152, 92, 68], [180, 120, 93]],
    sage: ['Dry sage', [183, 186, 170], [152, 156, 140], [180, 183, 168]], forest: ['Forest', [68, 84, 72], [45, 58, 50], [73, 89, 77]], ink: ['Ink blue', [84, 92, 112], [57, 64, 84], [88, 96, 114]], charcoal: ['Charcoal', [76, 75, 74], [52, 51, 51], [82, 80, 79]]
  },
  wood: { walnut: ['Smoked walnut', [156, 122, 93], [76, 55, 41]], oak: ['Natural oak', [206, 170, 128], [150, 112, 76]], white: ['White oak', [222, 203, 174], [184, 159, 126]], teak: ['Teak', [174, 126, 86], [112, 74, 48]], grey: ['Driftwood', [152, 143, 131], [104, 96, 87]], ebony: ['Ebonised ash', [74, 66, 60], [30, 27, 26]] },
  fabric: {   // throw and cushion, headboard, heavy curtain, chair, rug light, rug lines, niche
    indigo: ['Indigo', [44, 51, 73], [181, 168, 150], [176, 163, 146], [214, 204, 188], [214, 205, 190], [172, 160, 143], [70, 72, 84]],
    sand: ['Sand', [184, 158, 124], [206, 194, 176], [204, 192, 172], [226, 218, 204], [226, 218, 204], [190, 177, 157], [96, 84, 70]],
    rust: ['Rust', [150, 78, 48], [190, 173, 150], [184, 165, 141], [216, 203, 184], [218, 205, 185], [182, 160, 134], [84, 58, 46]],
    olive: ['Olive', [92, 96, 62], [184, 175, 151], [168, 162, 136], [210, 204, 186], [212, 206, 187], [170, 165, 140], [66, 68, 52]],
    teal: ['Deep teal', [34, 82, 86], [184, 176, 162], [158, 166, 162], [212, 208, 198], [212, 208, 197], [160, 164, 157], [44, 64, 66]],
    wine: ['Wine', [104, 32, 42], [180, 165, 150], [170, 152, 140], [208, 196, 184], [210, 199, 186], [168, 150, 138], [66, 38, 42]],
    charcoal: ['Charcoal', [46, 45, 46], [126, 120, 114], [112, 107, 102], [150, 145, 139], [158, 153, 146], [112, 107, 102], [52, 51, 52]]
  },
  metal: { brass: ['Brushed brass', [206, 168, 106], .30], black: ['Matt black', [34, 32, 32], .50], nickel: ['Nickel', [196, 193, 188], .28], copper: ['Copper', [206, 128, 94], .28] }
};
export const FIN_NAMES = { floor: 'Floor', wall: 'Walls', wood: 'Wood', fabric: 'Fabric', metal: 'Metal' };

/* ---- one click looks. t: time of day the look is shown in */
export const THEMES = {
  original: { name: 'Original', floor: 'stone', wall: 'bone', wood: 'walnut', fabric: 'indigo', metal: 'brass', t: 0 },
  japandi: { name: 'Japandi', floor: 'oak', wall: 'chalk', wood: 'oak', fabric: 'sand', metal: 'black', t: 0 },
  midnight: { name: 'Midnight', floor: 'herring', wall: 'ink', wood: 'ebony', fabric: 'indigo', metal: 'brass', t: 1 },
  desert: { name: 'Desert', floor: 'terrazzo', wall: 'clay', wood: 'teak', fabric: 'rust', metal: 'copper', t: .42 },
  forest: { name: 'Forest', floor: 'walnut', wall: 'forest', wood: 'oak', fabric: 'olive', metal: 'brass', t: .55 },
  marble: { name: 'White marble', floor: 'marble', wall: 'chalk', wood: 'white', fabric: 'teal', metal: 'brass', t: 0 },
  loft: { name: 'City loft', floor: 'concrete', wall: 'charcoal', wood: 'grey', fabric: 'charcoal', metal: 'black', t: 1 },
  kyoto: { name: 'Kyoto', floor: 'slate', wall: 'mushroom', wood: 'ebony', fabric: 'wine', metal: 'black', t: 1 },
  rose: { name: 'Rose', floor: 'honey', wall: 'rose', wood: 'white', fabric: 'olive', metal: 'copper', t: .3 }
};

/* ---- camera spots: place, look at, half width the lens must cover, vertical shift, thing whose sizes open with it, least height angle */
const V1 = {
  room: ['Whole room', [-.235, 1.36, -1.74], [-.235, 1.36, 1.6], 43, -.10, 'room', 48], model: ['Cutaway'], plan: ['Plan'],
  bed: ['Bed', [-.40, 1.34, -.62], [.34, .72, 1.05], 34, 0, 'bed', 48], desk: ['Desk', [.58, 1.46, .66], [-1.14, 1.05, -.44], 36, 0, 'desk', 48],
  almirah: ['Almirah', [-.06, 1.47, 1.16], [.70, 1.45, -1.28], 34, 0, 'almirah', 66], ac: ['Window and AC', [-1.00, 1.34, .98], [1.10, 1.76, .02], 41, 0, 'ac', 60],
  swords: ['Sword niche', [-.62, 1.40, .30], [-.20, 1.40, 1.63], 28, 0, 'niche', 42], halo: ['Ceiling', [-.16, .82, -1.52], [-.24, 2.66, .20], 44, 0, 'halo', 62], door: ['Door', [-.05, 1.44, .98], [-.80, 1.28, -1.75], 34, 0, 'door', 60]
};
const { room, model, plan, bed, desk, ...rest } = V1;
export const VIEWS = {
  1: V1,
  2: { room, model, plan, tv: ['TV', [.66, 1.30, .74], [-1.40, 1.17, .92], 37, 0, 'tv', 46], bed, desk, ...rest },
  3: {
    room: ['Whole room', [-.62, 1.42, -1.74], [.10, 1.42, 1.6], 50, -.18, 'room', 50], model, plan, bed: ['Bed', [.42, 1.46, -.92], [-.86, .66, .98], 33, 0, 'bed', 48], desk: ['Desk', [-.70, 1.50, .10], [1.02, .96, .98], 37, 0, 'desk', 50],
    almirah: ['Almirah', [-.04, 1.50, 1.16], [.70, 1.45, -1.28], 34, 0, 'almirah', 66], ac: ['Window and AC', [-.96, 1.42, 1.12], [1.12, 1.76, .06], 41, 0, 'ac', 60],
    corner: ['Window corner', [-.66, 1.54, .98], [.92, .58, -.30], 38, 0, 'corner', 52], swords: ['Sword niche', [-.50, 1.44, .10], [-.22, 1.40, 1.63], 28, 0, 'niche', 42], halo: V1.halo, door: ['Door', [.10, 1.44, .86], [-.80, 1.28, -1.75], 34, 0, 'door', 60]
  }
};

/* where to stand when drawers are opened from the card */
export const DRAWERS = { 1: ['', [-.42, 1.52, -1.42], [.02, .42, .40], 34, 0, '', 50], 2: ['', [-.42, 1.52, -1.42], [.02, .42, .40], 34, 0, '', 50], 3: ['', [.42, 1.50, -.95], [-.44, .40, .62], 34, 0, '', 50] };

/* ---- things that can be taken away and brought back: name, the items that go with it, what it stands on, where it is seen from, and the same for design 3 */
const WALL3 = ['', [.42, 1.50, .10], [-1.46, 1.52, -.26], 36, 0, '', 46];
export const THINGS = {
  tree: { n: 'Olive tree', i: ['tree'], at: 'ac' }, shelf: { n: 'Wall shelf', i: ['shelf'], at: 'desk', at3: WALL3 }, books: { n: 'Books and bowl', i: ['books', 'bowl'], on: 'shelf', at: 'desk', at3: WALL3 }, print: { n: 'Framed print', i: ['print'], on: 'shelf', at: 'desk', at3: WALL3 }, trailing: { n: 'Hanging plant', i: ['trailing'], on: 'shelf', at: 'desk', at3: WALL3 },
  vase: { n: 'Vase', i: ['vase'], at: ['', [-.06, 1.42, .06], [-1.32, .98, .86], 34, 0, '', 46], at3: 'corner' }, rug: { n: 'Rug', i: ['rug'], at: ['', [.52, 1.60, .62], [-.42, .0, -.62], 36, 0, '', 50], at3: 'corner' }, soft: { n: 'Throw and cushions', i: ['throw', 'cushion1', 'cushion2'], at: 'bed' }, swords: { n: 'Both swords', i: ['sword1', 'sword2'], at: 'swords' },
  lantern: { n: 'Paper lantern', i: ['lantern'], at: 'swords' }, clock: { n: 'Wall clock', i: ['clock'], at: 'door' }, small: { n: 'Small desk things', i: ['headphones', 'mug', 'notebook', 'ledgebooks', 'candle'], at: 'desk' }
};
/* ---- what can stand in the free corner by the window in design 3: name, item, and the narrowest point between it and the bed */
export const CORNERS = { bean: ['Bean bag', 'beanbag', [0.311, -0.31]], chair2: ['Armchair', 'armchair', [.308, -.38]], otree: ['Olive tree', 'ctree', [.659, -.36]], '': ['Empty'] };

/* ---- every named thing: label, group in the size list, view it is best seen from. soft: size laid flat, in metres */
export const ITEMS = {
  bed: ['Bed platform', 'bed', 'bed'], mattress: ['Mattress', 'bed', 'bed'], drawer: ['Bed drawer, each of 3', 'bed', 'bed'], headboard: ['Padded bed end', 'bed', 'bed'], backcushions: ['Back cushions, 4 together', 'bed', 'bed'],
  duvet: ['Duvet', 'bed', 'bed', [1.88, 1.44]], pillow: ['Pillow, each of 2', 'bed', 'bed', [.62, .46]], cushion1: ['Square cushion', 'bed', 'bed', [.46, .46]], cushion2: ['Long cushion', 'bed', 'bed', [.50, .30]], throw: ['Throw', 'bed', 'bed', [1.60, .56]], reading: ['Reading light', 'bed', 'swords'], lantern: ['Paper lantern', 'bed', 'swords'],
  desk: ['Desk', 'desk', 'desk'], deskdrawer: ['Desk drawer', 'desk', 'desk'], shelf: ['Wall shelf', 'desk', 'desk'], chair: ['Chair', 'desk', 'desk'], monitor1: ['Main screen', 'desk', 'desk'], monitor2: ['Second screen', 'desk', 'desk'], pc: ['Computer', 'desk', 'desk'], keyboard: ['Keyboard', 'desk', 'desk'], mouse: ['Mouse', 'desk', 'desk'], mat: ['Desk mat', 'desk', 'desk'], headphones: ['Headphones on stand', 'desk', 'desk'],
  tv: ['55 inch TV', 'media', 'tv'], soundbar: ['Soundbar', 'media', 'tv'], candle: ['Candles', 'media', 'tv'],
  almirah: ['Almirah', 'almirah', 'almirah'], updoor: ['Top door, each of 2', 'almirah', 'almirah'], lowdoor: ['Tall door, each of 2', 'almirah', 'almirah'], mirror: ['Arched mirror', 'almirah', 'door'], door: ['Room door', 'almirah', 'door'], clock: ['Wall clock', 'almirah', 'door'], shoes: ['Shoe cabinet', 'almirah', 'door'], pegs: ['Peg rail', 'almirah', 'door'], switches: ['Light switches', 'almirah', 'door'], remote: ['AC remote', 'almirah', 'door'], tray: ['Tray and scent bottle', 'almirah', 'door'],
  window: ['Window', 'window', 'ac'], ac: ['Inverter AC', 'window', 'ac'], pelmet: ['Curtain board', 'window', 'ac'], sheer: ['Sheer curtain', 'window', 'ac'], drape: ['Heavy curtain, parked', 'window', 'ac'], tree: ['Olive tree', 'window', 'ac'],
  beanbag: ['Bean bag', 'window', 'corner'], armchair: ['Low armchair', 'window', 'corner'], ctree: ['Olive tree', 'window', 'corner'],
  slats: ['Slat wall', 'ceiling', 'swords'], canopy: ['Wood over the bed', 'ceiling', 'halo'], lines: ['Lines of light', 'ceiling', 'swords'], niche: ['Sword niche', 'ceiling', 'swords'], sword1: ['Long sword', 'ceiling', 'swords'], sword2: ['Short sword', 'ceiling', 'swords'], halo: ['Ceiling halo', 'ceiling', 'halo'], fan: ['Ceiling fan', 'ceiling', 'halo'], spots: ['Ceiling spot, each of 5', 'ceiling', 'halo'],
  rug: ['Rug', 'small', 'room'], vase: ['Vase with branch', 'small', 'desk'], trailing: ['Trailing plant', 'small', 'desk'], books: ['Row of books', 'small', 'desk'], ledgebooks: ['Stack of books', 'small', 'desk'], print: ['Framed print', 'small', 'desk'], bowl: ['Bowl', 'small', 'desk'], mug: ['Mug', 'small', 'desk'], notebook: ['Notebook', 'small', 'desk']
};
export const GROUPS = { room: 'Room', bed: 'Bed', desk: 'Desk', media: 'TV wall', almirah: 'Almirah and door side', window: 'Window side', ceiling: 'Wood wall and ceiling', small: 'Small things' };
/* spacing a joiner needs, shown in the size list */
export const JOINERY = [['Slats', '60 pieces, 28 mm wide, 14 mm gap'], ['Curve of the wood', '50 cm radius'], ['Light lines', '14 mm wide, 21 cm outside the sword niche on each side'], ['Skirting', '7 cm high'], ['Floor tile', '60 × 120 cm']];

/* ---- the tour. time in seconds, place, look at, line to say, thing to do */
const T1 = [
  [0, -.235, 1.38, -1.66, -.235, 1.34, 1.2, 'a'], [7.5, -.14, 1.38, -.70, -.70, 1.18, 1.2], [10, .16, 1.42, .02, -1.14, 1.08, .20, 'b'], [16.5, .20, 1.44, .62, -1.20, 1.06, -.42],
  [19, .00, 1.45, .98, .45, 1.40, -1.28, 'c', 'doors'], [25.5, -.06, 1.47, 1.14, .74, 1.50, -1.28], [30, -.92, 1.42, .84, 1.06, 1.86, .06, 'd', 'ac'], [34, -.88, 1.42, .62, 1.08, 1.92, .12], [37.5, -.70, 1.46, -.34, .80, 1.00, .70, '', 'shut'],
  [41.5, -.46, 1.50, -1.18, .05, .46, .52, 'e', 'drawers'], [45.5, -.45, 1.49, -1.10, .02, .54, .62], [49, -.42, 1.40, -.46, -.20, 1.28, 1.6, 'f', 'evening'], [54, -.30, 1.32, -.20, -.24, 1.90, 1.5, 'g', 'drawersin'], [61.5, .05, 1.06, -.98, -.26, 2.60, .34, 'h', 'night'], [68, -.40, 1.24, -1.52, -.26, 1.70, .9, 'i'], [75, -.235, 1.36, -1.70, -.235, 1.36, 1.2]
];
export const TOUR = {
  1: T1,
  2: [...T1.slice(0, 4), [18.5, .56, 1.34, .72, -1.40, 1.18, .95, 'tv', 'tv'], [25, .40, 1.40, .90, -.60, 1.30, -.6], ...T1.slice(4).map(k => [k[0] + 9, ...k.slice(1)])],
  3: [
    [0, -.60, 1.42, -1.66, .04, 1.26, 1.2, 'a'], [7.5, .06, 1.42, -.92, .50, 1.16, 1.0], [10, .08, 1.44, -.36, 1.05, 1.02, .74, 'desk3'], [16, -.34, 1.48, .30, 1.04, 1.02, .98], [18.8, -.50, 1.50, .72, .84, .68, -.30],
    [21.8, -.12, 1.48, .92, .45, 1.42, -1.28, 'c', 'doors'], [27.8, -.04, 1.50, 1.14, .74, 1.50, -1.28], [32.3, -.90, 1.48, .84, 1.05, 1.88, .08, 'd', 'ac'], [36.3, -.80, 1.48, .66, 1.06, 1.92, .12], [39.8, .00, 1.48, .06, .70, 1.10, .70, '', 'shut'],
    [43.8, .42, 1.50, -.95, -.44, .44, .62, 'e', 'drawers'], [47.8, .38, 1.50, -.91, -.44, .50, .70], [51.3, .10, 1.42, -.42, -.22, 1.30, 1.6, 'f', 'evening'], [56.3, -.10, 1.34, -.40, -.24, 1.90, 1.5, 'g', 'drawersin'], [63.8, .10, 1.10, -1.02, -.26, 2.60, .34, 'h', 'night'], [70.3, -.30, 1.26, -1.54, -.26, 1.70, .9, 'i'], [77.3, -.58, 1.42, -1.70, .06, 1.30, 1.2]
  ]
};
export const SAY = {
  a: 'Welcome in. The room is just three and a half metres long, so every piece earns its place.', b: 'One curved desk follows the wall. It is deep where you work, and slim where you walk past.', tv: 'A fifty-five inch TV hangs to the left of the screens, facing the pillows.',
  desk3: 'Here the desk moves to the window, with daylight from the side and a solid wall behind the screens.', c: 'The wardrobe keeps its original body. New fronts, and all four doors still open from the middle.', d: 'Above the window, the air conditioner stays exactly where it was.',
  e: 'The bed rests on a low platform, with three deep drawers hidden underneath.', f: 'Two swords sit in a lit niche, set into the slatted wall.', g: 'Then the same wood climbs, curves over the bed, and meets the ceiling, with two fine lines of light.',
  h: 'As evening falls, a hidden ring of light takes over from the sun.', i: 'Now make it yours. Change the colours, the light, or the whole layout.'
};
