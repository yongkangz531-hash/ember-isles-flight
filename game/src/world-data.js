// world-data.js — the Ember Isles archipelago: twelve named islands, eighteen
// courier sorties, four unlockable aircraft, twenty-four achievements and six
// paint schemes. Pure data; every number the title advertises lives here.

export const ISLANDS = [
  { id: 'emberfall', name: 'Emberfall', x: 0, z: 0, r: 3.4, peak: 620, town: 90, hue: 18, runway: 38, port: true, lighthouse: true, note: 'Capital harbour under the old volcano.' },
  { id: 'lantern', name: 'Lantern Cay', x: 7.5, z: -6, r: 2.2, peak: 300, town: 46, hue: 36, runway: 92, port: true, lighthouse: true, note: 'A thousand paper lanterns every dusk.' },
  { id: 'saltspire', name: 'Saltspire', x: -8, z: -7, r: 2.6, peak: 840, town: 30, hue: 210, runway: 350, port: false, lighthouse: false, note: 'White cliffs and a windmill on the spine.' },
  { id: 'marrow', name: 'Marrow Bay', x: 13, z: 3, r: 3.0, peak: 480, town: 64, hue: 150, runway: 120, port: true, lighthouse: false, note: 'Fishing fleet, cannery, endless gulls.' },
  { id: 'vesper', name: 'Vesper Rock', x: -13, z: 2, r: 1.9, peak: 720, town: 18, hue: 265, runway: 200, port: false, lighthouse: true, note: 'A monastery that rings the evening bell.' },
  { id: 'copper', name: 'Copperhollow', x: 4, z: -14, r: 2.8, peak: 560, town: 52, hue: 24, runway: 64, port: false, lighthouse: false, note: 'Mine terraces glow like banked coals.' },
  { id: 'gullwing', name: 'Gullwing Atoll', x: -5, z: 11, r: 3.6, peak: 140, town: 38, hue: 174, runway: 150, port: true, lighthouse: false, note: 'A lagoon the colour of bottle glass.' },
  { id: 'thorn', name: 'Thornwick', x: 16, z: -11, r: 2.4, peak: 660, town: 26, hue: 110, runway: 18, port: false, lighthouse: true, note: 'Pine forest, fog, one stubborn airstrip.' },
  { id: 'saffron', name: 'Saffron Dunes', x: -16, z: -14, r: 3.1, peak: 260, town: 44, hue: 44, runway: 275, port: true, lighthouse: false, note: 'Spice caravans meet the mail plane.' },
  { id: 'nightjar', name: 'Nightjar Isle', x: 10, z: 13, r: 2.1, peak: 420, town: 22, hue: 232, runway: 330, port: false, lighthouse: true, note: 'Dark-sky reserve; land by moonlight.' },
  { id: 'brine', name: 'Brinewatch', x: -11, z: 16, r: 2.5, peak: 380, town: 34, hue: 196, runway: 80, port: true, lighthouse: true, note: 'Storm watchers and the rescue station.' },
  { id: 'farember', name: 'Far Ember', x: 20, z: 8, r: 2.9, peak: 900, town: 40, hue: 8, runway: 105, port: true, lighthouse: true, note: 'The last light before open ocean.' },
];

export const islandById = (id) => ISLANDS.find((i) => i.id === id);

// type: rings | drop | rescue | canyon | night | storm | formation | photo | land
export const MISSIONS = [
  { name: 'First Light Post', type: 'rings', from: 'emberfall', to: 'lantern', phase: 'dusk', gates: 6, par: 150, brief: 'Thread six harbour rings before the lanterns light.' },
  { name: 'Copper Mail Run', type: 'drop', from: 'emberfall', to: 'copper', phase: 'day', gates: 3, par: 170, brief: 'Drop three mail sacks onto the mine terraces.' },
  { name: 'Gullwing Rescue', type: 'rescue', from: 'gullwing', to: 'gullwing', phase: 'day', gates: 2, par: 160, brief: 'Find two drifting boats and mark them low and slow.' },
  { name: 'Saltspire Slalom', type: 'canyon', from: 'saltspire', to: 'vesper', phase: 'dusk', gates: 7, par: 180, brief: 'Seven canyon gates along the white cliffs. Stay low.' },
  { name: 'Vesper Bell Landing', type: 'night', from: 'emberfall', to: 'vesper', phase: 'night', gates: 3, par: 190, brief: 'Night approach to the monastery strip. Follow the beam.' },
  { name: 'Storm over Brinewatch', type: 'storm', from: 'brine', to: 'gullwing', phase: 'storm', gates: 5, par: 200, brief: 'Medicine through the squall line. Mind the gusts.' },
  { name: 'Lantern Festival Flight', type: 'rings', from: 'lantern', to: 'marrow', phase: 'dusk', gates: 8, par: 190, brief: 'Eight rings over the festival fleet at golden hour.' },
  { name: 'Saffron Photo Survey', type: 'photo', from: 'saffron', to: 'saltspire', phase: 'day', gates: 4, par: 180, brief: 'Photograph four dune landmarks. Space when framed.' },
  { name: 'Thornwick Formation', type: 'formation', from: 'thorn', to: 'copper', phase: 'day', gates: 5, par: 190, brief: 'Hold formation on your wingman through five turns.' },
  { name: 'Marrow Bay Night Freight', type: 'night', from: 'marrow', to: 'emberfall', phase: 'night', gates: 4, par: 210, brief: 'Heavy freight, dark water, one lit runway home.' },
  { name: 'Far Ember Dash', type: 'rings', from: 'marrow', to: 'farember', phase: 'dusk', gates: 9, par: 220, brief: 'Nine rings to the last light before open ocean.' },
  { name: 'Nightjar Moon Landing', type: 'land', from: 'nightjar', to: 'nightjar', phase: 'night', gates: 2, par: 170, brief: 'Touch down gently under a full moon, twice.' },
  { name: 'Copperhollow Canyon Drop', type: 'drop', from: 'copper', to: 'thorn', phase: 'dusk', gates: 4, par: 200, brief: 'Four drops into the pine valley at last light.' },
  { name: 'Brinewatch Squall Rescue', type: 'rescue', from: 'brine', to: 'brine', phase: 'storm', gates: 3, par: 220, brief: 'Three flares in the rain. Rescue waits for no calm.' },
  { name: 'Emberfall Grand Tour', type: 'rings', from: 'emberfall', to: 'emberfall', phase: 'dusk', gates: 12, par: 300, brief: 'Twelve rings, every harbour, one sunset.' },
  { name: 'Vesper to Saffron Crossing', type: 'canyon', from: 'vesper', to: 'saffron', phase: 'day', gates: 8, par: 240, brief: 'The long crossing: eight gates over open water.' },
  { name: 'Lantern Storm Post', type: 'storm', from: 'lantern', to: 'emberfall', phase: 'storm', gates: 6, par: 230, brief: 'The post flies in weather that grounds the ferries.' },
  { name: 'Last Light Home', type: 'land', from: 'farember', to: 'emberfall', phase: 'dusk', gates: 5, par: 260, brief: 'Five gates home, then grease the landing at Emberfall.' },
];

export const AIRCRAFT = [
  { name: 'Kestrel K-1', stars: 0, topSpeed: 168, accel: 22, turn: 1.0, fuel: 100, paint: '#f3e9d2', accent: '#c8432b', desc: 'The faithful harbour runabout.' },
  { name: 'Albatross A-2', stars: 9, topSpeed: 196, accel: 26, turn: 0.92, fuel: 130, paint: '#e8f0ee', accent: '#1d6f77', desc: 'Long legs, calm in a crosswind.' },
  { name: 'Vesper V-3', stars: 21, topSpeed: 228, accel: 31, turn: 1.08, fuel: 115, paint: '#2c2a4a', accent: '#e8b34b', desc: 'Built for night freight and moon landings.' },
  { name: 'Emberwing X-4', stars: 36, topSpeed: 262, accel: 38, turn: 1.18, fuel: 140, paint: '#f6e3c8', accent: '#8e2f6e', desc: 'The last-light express. Handle with joy.' },
];

export const PAINTS = ['Harbour Cream', 'Lantern Gold', 'Lagoon Teal', 'Vesper Indigo', 'Saffron', 'Ember Magenta'];

export const ACHIEVEMENTS = [
  'First Sortie', 'Ring Threader', 'Ten Rings', 'Fifty Rings', 'Mail Away', 'Ten Drops',
  'Rescue Mark', 'Storm Rider', 'Night Owl', 'Moon Landing', 'Greased It', 'Feather Touch',
  'All Twelve Isles', 'Half the Archipelago', 'Career Courier', 'Star Collector', 'Nine Stars',
  'Twenty-One Stars', 'Full Logbook', 'Formation Wing', 'Photo Surveyor', 'Canyon Runner',
  'Fuel Miser', 'Last Light Legend',
];

export const PHASES = {
  day:   { label: 'Day',   sky: ['#7ec8e8', '#bfe6f2', '#eaf7ee'], sun: '#fff3c4', sea: ['#2e7fa8', '#57b6c9'], fog: 'rgba(200,230,240,', dark: 0 },
  dusk:  { label: 'Dusk',  sky: ['#2e2a5e', '#8e4a7a', '#e8734a', '#f7b267'], sun: '#ffd98a', sea: ['#2a3a6e', '#7a4a72'], fog: 'rgba(240,170,140,', dark: 0.25 },
  night: { label: 'Night', sky: ['#060a24', '#101a3e', '#1d2c56'], sun: '#e8ecff', sea: ['#0a1430', '#16264e'], fog: 'rgba(90,110,180,', dark: 0.75 },
  storm: { label: 'Storm', sky: ['#232a38', '#3d4a5c', '#5c6a7a'], sun: '#cfd8e2', sea: ['#1d3038', '#33525c'], fog: 'rgba(160,175,190,', dark: 0.55 },
};
