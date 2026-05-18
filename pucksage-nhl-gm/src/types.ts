/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Position = 'C' | 'LW' | 'RW' | 'LD' | 'RD' | 'G';

export type PlayerRole = 
  | 'Sniper' 
  | 'Playmaker' 
  | 'Power Forward' 
  | 'Two-Way Forward' 
  | 'Grinder' 
  | 'Enforcer' 
  | 'Two-Way Defenseman' 
  | 'Offensive Defenseman' 
  | 'Defensive Defenseman' 
  | 'Butterfly' 
  | 'Standup' 
  | 'Hybrid';

export interface Player {
  id: string;
  name: string;
  position: Position;
  ovr: number;
  age: number;
  role: PlayerRole;
  team?: string;
  faceoff?: number;
  checking?: number;
  speed?: number;
  shooting?: number;
  passing?: number;
  defense?: number;
  line?: number;   // 1-4 for forwards
  pair?: number;   // 1-3 for defense
  isStarter?: boolean; // For goalies
  capHit?: number; // Estimated in millions
}

export interface TeamAnalysis {
  overallGrade: string;
  summary: string;
  weaknesses: string[];
  tradeTargets: {
    stars: string[];
    depth: string[];
    rolePlayers: string[];
  };
  roleSuggestions: string[];
  chemistryScore: number; // 0-100
  competitiveTier: 'Contender' | 'Playoff' | 'Rebuilding' | 'Basement';
}

export interface SavedRoster {
  id: string;
  name: string;
  players: Player[];
  createdAt: number;
}
