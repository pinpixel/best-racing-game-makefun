// cars.js — the three player cars (different speed, acceleration and grip,
// told apart by silhouette) and the eight-driver roster the AI fields.

export const PLAYER_CARS = [
  {
    id: 'falcon', name: 'Falcon GT', shape: 'wedge',
    color: '#d8342c', trim: '#ffd9d4',
    topSpeed: 318, accel: 172, grip: 7.2,
    blurb: 'Balanced grand tourer. Forgiving everywhere.',
  },
  {
    id: 'runner', name: 'Dune Runner', shape: 'buggy',
    color: '#e8912a', trim: '#fff0d8',
    topSpeed: 296, accel: 205, grip: 6.4,
    blurb: 'Launches hardest out of every corner.',
  },
  {
    id: 'glacier', name: 'Glacier S', shape: 'proto',
    color: '#3f8fd2', trim: '#e2f2ff',
    topSpeed: 306, accel: 180, grip: 8.6,
    blurb: 'Glued to the road. Rewards smooth lines.',
  },
];

// Rival drivers: name, colours, silhouette and how close to the car's limit
// they drive. The player takes the first grid slot; seven of these fill it.
export const ROSTER = [
  { name: 'Vex Marlowe', color: '#8e44ad', trim: '#f3e5fb', shape: 'wedge', skill: 0.985 },
  { name: 'Iris Kade', color: '#27ae60', trim: '#e2f7ea', shape: 'hatch', skill: 0.965 },
  { name: 'Tom Okafor', color: '#f1c40f', trim: '#4a3c05', shape: 'muscle', skill: 0.95 },
  { name: 'Lena Brandt', color: '#e84393', trim: '#ffe3f1', shape: 'proto', skill: 0.975 },
  { name: 'Yusuf Rahman', color: '#16a085', trim: '#dcf7f1', shape: 'buggy', skill: 0.94 },
  { name: 'Mia Sorensen', color: '#ecf0f1', trim: '#2c3e50', shape: 'wedge', skill: 0.955 },
  { name: 'Cole Draper', color: '#7f8c8d', trim: '#fdfefe', shape: 'muscle', skill: 0.925 },
];

// The generic rival machine: same bones as the player cars, tuned per race
// by each driver's skill in the AI.
export const RIVAL_SPEC = {
  topSpeed: 310, accel: 178, grip: 7.4,
};

export function statBars(car) {
  return {
    speed: Math.round(((car.topSpeed - 280) / 50) * 100),
    accel: Math.round(((car.accel - 150) / 70) * 100),
    grip: Math.round(((car.grip - 5.5) / 4) * 100),
  };
}
