import type { BombsiteZone, MapBox, Vec3 } from './types';

export const MAP_BOUNDS = {
  minX: -36,
  maxX: 36,
  minZ: -34,
  maxZ: 34,
} as const;

export const BOMBSITES: Record<'A' | 'B', BombsiteZone> = {
  A: { id: 'A', name: 'A', x: 20, z: -12, radius: 5.5 },
  B: { id: 'B', name: 'B', x: -20, z: -14, radius: 5.5 },
};

export const BUY_ZONES = {
  CT: { x: 0, z: -26, radius: 10 },
  T: { x: 0, z: 26, radius: 10 },
} as const;

export interface SpawnSlot {
  x: number;
  y: number;
  z: number;
  yaw: number; // 0 = -Z (North, toward CT); Math.PI = +Z (South, toward T)
}

export const CT_SPAWNS: readonly SpawnSlot[] = [
  { x: 0, y: 0, z: -26, yaw: Math.PI },
  { x: -4.2, y: 0, z: -26.5, yaw: Math.PI },
  { x: 4.2, y: 0, z: -26.5, yaw: Math.PI },
  { x: -7.0, y: 0, z: -25.0, yaw: Math.PI * 0.88 },
  { x: 7.0, y: 0, z: -25.0, yaw: -Math.PI * 0.88 },
];

export const T_SPAWNS: readonly SpawnSlot[] = [
  { x: 0, y: 0, z: 26, yaw: 0 },
  { x: -4.2, y: 0, z: 26.5, yaw: 0 },
  { x: 4.2, y: 0, z: 26.5, yaw: 0 },
  { x: -7.0, y: 0, z: 25.0, yaw: 0.25 },
  { x: 7.0, y: 0, z: 25.0, yaw: -0.25 },
];

export interface Waypoint {
  id: string;
  x: number;
  z: number;
  neighbors: string[];
}

export const TACTICAL_WAYPOINTS: Record<string, Waypoint> = {
  t_spawn: { id: 't_spawn', x: 0, z: 24, neighbors: ['t_mid_entry', 'a_main_entry', 'b_tunnel_entry'] },
  t_mid_entry: { id: 't_mid_entry', x: 0, z: 13, neighbors: ['t_spawn', 'mid_center'] },
  mid_center: { id: 'mid_center', x: 0, z: 0, neighbors: ['t_mid_entry', 'ct_mid', 'a_short', 'b_short'] },
  ct_mid: { id: 'ct_mid', x: 0, z: -13, neighbors: ['mid_center', 'ct_spawn'] },
  ct_spawn: { id: 'ct_spawn', x: 0, z: -24, neighbors: ['ct_mid', 'a_site_ct', 'b_site_ct'] },

  a_main_entry: { id: 'a_main_entry', x: 18, z: 16, neighbors: ['t_spawn', 'a_main'] },
  a_main: { id: 'a_main', x: 25.5, z: 4, neighbors: ['a_main_entry', 'a_site_front'] },
  a_site_front: { id: 'a_site_front', x: 24.0, z: -7.5, neighbors: ['a_main', 'a_site'] },
  a_short: { id: 'a_short', x: 11, z: -4, neighbors: ['mid_center', 'a_site'] },
  a_site: { id: 'a_site', x: 15.5, z: -9.5, neighbors: ['a_site_front', 'a_short', 'a_site_ct'] },
  a_site_ct: { id: 'a_site_ct', x: 15.0, z: -23, neighbors: ['ct_spawn', 'a_site'] },

  b_tunnel_entry: { id: 'b_tunnel_entry', x: -18, z: 16, neighbors: ['t_spawn', 'b_tunnel'] },
  b_tunnel: { id: 'b_tunnel', x: -25.5, z: 2, neighbors: ['b_tunnel_entry', 'b_site_front'] },
  b_site_front: { id: 'b_site_front', x: -24.0, z: -7.5, neighbors: ['b_tunnel', 'b_site'] },
  b_short: { id: 'b_short', x: -11, z: -4, neighbors: ['mid_center', 'b_site'] },
  b_site: { id: 'b_site', x: -15.5, z: -9.5, neighbors: ['b_site_front', 'b_short', 'b_site_ct'] },
  b_site_ct: { id: 'b_site_ct', x: -15.0, z: -23, neighbors: ['ct_spawn', 'b_site'] },
};

/**
 * Symmetric-asymmetric tactical Defusal arena (Dust2 / Mirage inspired).
 * Every corridor is >= 5m wide so players and bots move cleanly without snagging.
 * Wooden crates are penetrable for CS:GO wallbangs; sandstone/concrete walls block bullets.
 */
export const MAP_BOXES: readonly MapBox[] = [
  // Outer compound perimeter walls (solid sandstone)
  { id: 'wall_north', x: 0, y: 0, z: -34.5, w: 74, h: 6.5, d: 2, material: 'sandstone', penetrable: false, blocksSight: true },
  { id: 'wall_south', x: 0, y: 0, z: 34.5, w: 74, h: 6.5, d: 2, material: 'sandstone', penetrable: false, blocksSight: true },
  { id: 'wall_east', x: 36.5, y: 0, z: 0, w: 2, h: 6.5, d: 70, material: 'sandstone', penetrable: false, blocksSight: true },
  { id: 'wall_west', x: -36.5, y: 0, z: 0, w: 2, h: 6.5, d: 70, material: 'sandstone', penetrable: false, blocksSight: true },

  // Mid dividing blocks (leaving wide mid lane + left/right connectors)
  { id: 'mid_east_wall_south', x: 9.5, y: 0, z: 10, w: 3, h: 4.8, d: 12, material: 'sandstone', penetrable: false, blocksSight: true },
  { id: 'mid_west_wall_south', x: -9.5, y: 0, z: 10, w: 3, h: 4.8, d: 12, material: 'sandstone', penetrable: false, blocksSight: true },

  { id: 'mid_east_wall_north', x: 9.5, y: 0, z: -12, w: 3, h: 4.8, d: 10, material: 'sandstone', penetrable: false, blocksSight: true },
  { id: 'mid_west_wall_north', x: -9.5, y: 0, z: -12, w: 3, h: 4.8, d: 10, material: 'sandstone', penetrable: false, blocksSight: true },

  // Mid center cover (staggered wood double-door panels for wallbangs + narrow tactical peek gap)
  { id: 'mid_wood_door_l', x: -2.4, y: 0, z: -4.2, w: 3.4, h: 3.1, d: 0.45, material: 'wood', penetrable: true, blocksSight: true },
  { id: 'mid_wood_door_r', x: 2.5, y: 0, z: -3.2, w: 3.4, h: 3.1, d: 0.45, material: 'wood', penetrable: true, blocksSight: true },
  { id: 'mid_concrete_box', x: -2.2, y: 0, z: 4.5, w: 2.0, h: 1.35, d: 2.0, material: 'concrete', penetrable: false },
  { id: 'mid_wood_crate', x: 2.8, y: 0, z: 3.0, w: 1.7, h: 1.6, d: 1.7, material: 'wood', penetrable: true },

  // CT Spawn & T Spawn headglitch / cover barriers (positioned off center line so spawn sightlines & bot paths are open)
  { id: 't_spawn_cover_l', x: -6.0, y: 0, z: 18.2, w: 3.4, h: 1.25, d: 1.1, material: 'concrete', penetrable: false },
  { id: 't_spawn_cover_r', x: 6.0, y: 0, z: 18.2, w: 3.4, h: 1.25, d: 1.1, material: 'concrete', penetrable: false },
  { id: 'ct_spawn_cover_l', x: -6.0, y: 0, z: -18.2, w: 3.4, h: 1.25, d: 1.1, material: 'concrete', penetrable: false },
  { id: 'ct_spawn_cover_r', x: 6.0, y: 0, z: -18.2, w: 3.4, h: 1.25, d: 1.1, material: 'concrete', penetrable: false },

  // Bombsite A Architecture (East wing)
  { id: 'a_main_divider', x: 17, y: 0, z: -1.5, w: 6.5, h: 4.8, d: 2.8, material: 'sandstone', penetrable: false, blocksSight: true },
  { id: 'a_outer_bunker', x: 30.5, y: 0, z: -2, w: 4.5, h: 4.5, d: 9, material: 'sandstone', penetrable: false, blocksSight: true },
  { id: 'a_site_triple_1', x: 18.2, y: 0, z: -13.5, w: 2.1, h: 2.1, d: 2.1, material: 'wood', penetrable: true, blocksSight: true },
  { id: 'a_site_triple_2', x: 20.5, y: 0, z: -13.5, w: 2.1, h: 1.35, d: 2.1, material: 'wood', penetrable: true },
  { id: 'a_site_default_crate', x: 23.8, y: 0, z: -10.0, w: 2.0, h: 1.85, d: 2.0, material: 'wood', penetrable: true, blocksSight: true },
  { id: 'a_site_metal_container', x: 28.5, y: 0, z: -19.5, w: 6.0, h: 2.7, d: 2.6, material: 'metal', penetrable: false, blocksSight: true },
  { id: 'a_ct_pillar', x: 19.5, y: 0, z: -23.5, w: 2.6, h: 4.2, d: 2.6, material: 'concrete', penetrable: false, blocksSight: true },

  // Bombsite B Architecture (West wing)
  { id: 'b_tunnel_divider', x: -17, y: 0, z: -1.5, w: 6.5, h: 4.8, d: 2.8, material: 'sandstone', penetrable: false, blocksSight: true },
  { id: 'b_outer_bunker', x: -30.5, y: 0, z: -2, w: 4.5, h: 4.5, d: 9, material: 'sandstone', penetrable: false, blocksSight: true },
  { id: 'b_site_pillar', x: -20.5, y: 0, z: -14.5, w: 2.4, h: 4.4, d: 2.4, material: 'concrete', penetrable: false, blocksSight: true },
  { id: 'b_site_wood_box_1', x: -24.0, y: 0, z: -11.5, w: 1.9, h: 1.8, d: 1.9, material: 'wood', penetrable: true, blocksSight: true },
  { id: 'b_site_wood_box_2', x: -16.8, y: 0, z: -17.5, w: 2.0, h: 1.45, d: 2.0, material: 'wood', penetrable: true },
  { id: 'b_site_metal_container', x: -28.5, y: 0, z: -20.5, w: 6.0, h: 2.7, d: 2.6, material: 'metal', penetrable: false, blocksSight: true },
  { id: 'b_ct_pillar', x: -19.5, y: 0, z: -23.5, w: 2.6, h: 4.2, d: 2.6, material: 'concrete', penetrable: false, blocksSight: true },
];

export function isPointInBuyZone(x: number, z: number, team: 'CT' | 'T'): boolean {
  const zone = BUY_ZONES[team];
  const dx = x - zone.x;
  const dz = z - zone.z;
  return dx * dx + dz * dz <= zone.radius * zone.radius;
}

export function getBombsiteAt(x: number, z: number): 'A' | 'B' | null {
  for (const siteKey of ['A', 'B'] as const) {
    const site = BOMBSITES[siteKey];
    const dx = x - site.x;
    const dz = z - site.z;
    if (dx * dx + dz * dz <= site.radius * site.radius) {
      return siteKey;
    }
  }
  return null;
}

export function getFloorHeightAt(_x: number, _z: number): number {
  return 0;
}

export function getCoverPositionNearSite(siteId: 'A' | 'B', index: number): Vec3 {
  if (siteId === 'A') {
    const offsets: Vec3[] = [
      { x: 21.5, y: 0, z: -11.2 },
      { x: 16.5, y: 0, z: -15.5 },
      { x: 25.0, y: 0, z: -15.0 },
      { x: 18.0, y: 0, z: -8.5 },
    ];
    return offsets[index % offsets.length];
  }
  const offsets: Vec3[] = [
    { x: -18.2, y: 0, z: -12.0 },
    { x: -23.0, y: 0, z: -16.5 },
    { x: -16.5, y: 0, z: -15.0 },
    { x: -22.5, y: 0, z: -9.5 },
  ];
  return offsets[index % offsets.length];
}
