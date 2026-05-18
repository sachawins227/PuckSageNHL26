/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from "motion/react";
import { Trash2, User, Activity, Gauge, Trophy } from "lucide-react";
import { Player } from "../types";

interface PlayerCardProps {
  player: Player;
  onDelete: (id: string) => void;
  onUpdateLine?: (id: string, line: number | undefined) => void;
  key?: string;
}

export default function PlayerCard({ player, onDelete, onUpdateLine }: PlayerCardProps) {
  const isForward = ['C', 'LW', 'RW'].includes(player.position);
  const isDefense = ['LD', 'RD'].includes(player.position);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`bg-slate-900/40 p-4 rounded-xl border border-slate-800 card-hover transition-all group border-l-4 ${
        player.ovr >= 90 ? 'border-l-sky-500 shadow-[0_0_15px_rgba(14,165,233,0.1)]' : 
        player.ovr >= 85 ? 'border-l-slate-400' : 
        'border-l-amber-500/50'
      }`}
    >
      <div className="flex justify-between items-start mb-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-slate-100 uppercase tracking-tight text-sm truncate w-40">{player.name}</h3>
            {player.capHit && (
              <span className="text-[8px] bg-emerald-500/10 text-emerald-500 px-1.5 py-0.5 rounded border border-emerald-500/20 font-black">
                ${player.capHit}M
              </span>
            )}
          </div>
          {player.team && (
            <div className="text-[9px] text-sky-500 font-black uppercase tracking-wider -mt-0.5 mb-1 opacity-80">
              {player.team}
            </div>
          )}
          <div className="flex items-center gap-2 text-[10px] text-slate-500 font-bold uppercase transition-all">
            <span className={player.ovr >= 90 ? 'text-sky-400' : ''}>{player.position}</span>
            <span>•</span>
            <span>{player.role}</span>
          </div>
        </div>
        <div className="text-right">
          <div className={`text-xl font-black italic tracking-tighter leading-none ${player.ovr >= 90 ? 'text-sky-400' : 'text-slate-100'}`}>
            {player.ovr}
          </div>
          <div className="text-[9px] uppercase font-bold text-slate-600 tracking-widest">OVR</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1 mb-4">
        {player.speed !== undefined && (
          <StatBox label="SPD" val={player.speed} />
        )}
        {player.shooting !== undefined && (
          <StatBox label="SHT" val={player.shooting} />
        )}
        {player.passing !== undefined && (
          <StatBox label="PAS" val={player.passing} />
        )}
        {player.defense !== undefined && (
          <StatBox label="DEF" val={player.defense} />
        )}
        {player.checking !== undefined && (
          <StatBox label="CHK" val={player.checking} />
        )}
        {player.faceoff !== undefined && (
          <StatBox label="FO" val={player.faceoff} />
        )}
      </div>

      <div className="flex items-center gap-2 mb-2">
        <div className="flex-grow flex gap-1 h-6">
          {isForward && [1, 2, 3, 4].map(lineNum => (
            <button
              key={lineNum}
              onClick={() => onUpdateLine?.(player.id, player.line === lineNum ? undefined : lineNum)}
              className={`flex-1 rounded text-[8px] font-black uppercase transition-all ${
                player.line === lineNum 
                  ? 'bg-sky-500 text-slate-950 border border-sky-400' 
                  : 'bg-slate-800/50 text-slate-500 hover:text-slate-300 border border-transparent opacity-0 group-hover:opacity-100'
              }`}
            >
              L{lineNum}
            </button>
          ))}
          {isDefense && [1, 2, 3].map(pairNum => (
            <button
              key={pairNum}
              onClick={() => onUpdateLine?.(player.id, player.line === pairNum ? undefined : pairNum)}
              className={`flex-1 rounded text-[8px] font-black uppercase transition-all ${
                player.line === pairNum 
                  ? 'bg-emerald-500 text-slate-950 border border-emerald-400' 
                  : 'bg-slate-800/50 text-slate-500 hover:text-slate-300 border border-transparent opacity-0 group-hover:opacity-100'
              }`}
            >
              P{pairNum}
            </button>
          ))}
        </div>

        <button
          onClick={() => onDelete(player.id)}
          className="p-1 text-slate-700 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
          title="Release Player"
        >
          <Trash2 size={12} />
        </button>
      </div>
    </motion.div>
  );
}

function StatBox({ label, val }: { label: string; val: number }) {
  return (
    <div className="bg-slate-800/30 p-1 rounded border border-slate-700/20 text-center">
      <div className="text-[7px] text-slate-500 uppercase font-black">{label}</div>
      <div className="text-[10px] font-mono font-bold text-slate-300">{val}</div>
    </div>
  );
}
