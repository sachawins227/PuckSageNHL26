/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Position, PlayerRole } from "../types";

export interface PlayerTemplate {
  name: string;
  position: Position;
  ovr: number;
  role: PlayerRole;
  age: number;
  team?: string;
  speed?: number;
  shooting?: number;
  passing?: number;
  defense?: number;
  checking?: number;
  faceoff?: number;
}

/**
 * FEATURED NHL TALENT
 * This list represents the core database for quick suggestions.
 * All other players can be fetched dynamically via AI Sync.
 */
export const PLAYER_DATABASE: PlayerTemplate[] = [
  // --- CENTER ---
  { name: "Connor McDavid", position: "C", ovr: 97, role: "Playmaker", age: 27, team: "Edmonton Oilers", speed: 98, shooting: 94, passing: 98, defense: 84, checking: 78, faceoff: 85 },
  { name: "Nathan MacKinnon", position: "C", ovr: 96, role: "Power Forward", age: 28, team: "Colorado Avalanche", speed: 97, shooting: 95, passing: 92, defense: 82, checking: 88, faceoff: 82 },
  { name: "Auston Matthews", position: "C", ovr: 96, role: "Sniper", age: 26, team: "Toronto Maple Leafs", speed: 91, shooting: 98, passing: 88, defense: 88, checking: 85, faceoff: 88 },
  { name: "Leon Draisaitl", position: "C", ovr: 95, role: "Playmaker", age: 28, team: "Edmonton Oilers", speed: 88, shooting: 94, passing: 97, defense: 80, checking: 82, faceoff: 92 },
  
  // --- LEFT WING ---
  { name: "Artemi Panarin", position: "LW", ovr: 95, role: "Playmaker", age: 32, team: "New York Rangers", speed: 91, shooting: 90, passing: 98, defense: 78, checking: 72 },
  { name: "Kirill Kaprizov", position: "LW", ovr: 93, role: "Sniper", age: 27, team: "Minnesota Wild", speed: 93, shooting: 94, passing: 91, defense: 80, checking: 80 },
  
  // --- RIGHT WING ---
  { name: "Nikita Kucherov", position: "RW", ovr: 95, role: "Playmaker", age: 31, team: "Tampa Bay Lightning", speed: 92, shooting: 92, passing: 98, defense: 80, checking: 75 },
  { name: "David Pastrnak", position: "RW", ovr: 95, role: "Sniper", age: 28, team: "Boston Bruins", speed: 92, shooting: 97, passing: 90, defense: 78, checking: 80 },
  
  // --- DEFENSE ---
  { name: "Cale Makar", position: "RD", ovr: 95, role: "Offensive Defenseman", age: 25, team: "Colorado Avalanche", speed: 97, shooting: 88, passing: 95, defense: 92, checking: 80 },
  { name: "Quinn Hughes", position: "LD", ovr: 94, role: "Offensive Defenseman", age: 24, team: "Vancouver Canucks", speed: 95, shooting: 84, passing: 98, defense: 88, checking: 72 },
  
  // --- GOALIE ---
  { name: "Igor Shesterkin", position: "G", ovr: 92, role: "Hybrid", age: 28, team: "New York Rangers", speed: 92, shooting: 0, passing: 0, defense: 94 },
  { name: "Connor Hellebuyck", position: "G", ovr: 91, role: "Hybrid", age: 31, team: "Winnipeg Jets", speed: 88, shooting: 0, passing: 0, defense: 96 },
];
