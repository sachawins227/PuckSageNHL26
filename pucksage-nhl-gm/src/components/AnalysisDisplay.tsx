/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from "motion/react";
import { AlertCircle, ArrowUpRight, ShieldAlert, Sparkles, UserPlus, Loader2, Plus } from "lucide-react";
import { TeamAnalysis, Player } from "../types";
import { useState } from "react";
import { fetchPlayerFromNHL } from "../services/geminiService";

interface AnalysisDisplayProps {
  analysis: TeamAnalysis;
  onAddPlayer: (player: Player) => void;
}

export default function AnalysisDisplay({ analysis, onAddPlayer }: AnalysisDisplayProps) {
  const [syncingPlayer, setSyncingPlayer] = useState<string | null>(null);

  const handleSyncSuggestion = async (name: string) => {
    setSyncingPlayer(name);
    try {
      const template = await fetchPlayerFromNHL(name);
      if (template) {
        const newPlayer: Player = {
          ...template,
          id: crypto.randomUUID(),
        };
        onAddPlayer(newPlayer);
      }
    } catch (error) {
      console.error("Failed to sync player:", error);
    } finally {
      setSyncingPlayer(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="space-y-6"
    >
      <div className="grid md:grid-cols-4 gap-6 items-stretch">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-center relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/10 blur-3xl rounded-full -mr-12 -mt-12 group-hover:bg-sky-500/20 transition-all duration-700" />
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-2">Team Grade</p>
          <div className="text-6xl font-black font-display text-sky-400 drop-shadow-[0_0_15px_rgba(56,189,248,0.3)]">
            {analysis.overallGrade || "B"}
          </div>
          <div className="mt-4 px-3 py-1 bg-sky-500/10 border border-sky-500/20 rounded-full">
            <span className="text-[9px] font-black uppercase tracking-widest text-sky-400 italic">{analysis.competitiveTier || 'Playoff Team'}</span>
          </div>
        </div>

        <div className="md:col-span-3 bg-slate-900/40 p-6 rounded-2xl border border-slate-800 border-l-4 border-l-sky-500 flex flex-col justify-center gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sky-400">
              <Sparkles size={20} />
              <h2 className="text-sm font-bold uppercase tracking-[0.2em]">Neural Summary</h2>
            </div>
            
            <div className="flex flex-col items-end">
              <span className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-500 mb-1">Neural Chemistry</span>
              <div className="w-32 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${analysis.chemistryScore || 50}%` }}
                  className={`h-full ${ (analysis.chemistryScore || 0) > 80 ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 'bg-sky-500 shadow-[0_0_10px_#0ea5e9]' }`}
                />
              </div>
              <span className="text-[10px] font-black text-white mt-1">{analysis.chemistryScore || 50}% SYNERGY</span>
            </div>
          </div>
          <p className="text-slate-300 leading-relaxed italic border-l border-slate-800 pl-4 py-1">
            "{analysis.summary}"
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Weaknesses */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center gap-2 text-rose-400 mb-4">
            <ShieldAlert size={18} />
            <h3 className="font-bold text-[10px] uppercase tracking-widest">Vulnerabilities</h3>
          </div>
          <ul className="space-y-3">
            {(analysis.weaknesses || []).map((w, i) => (
              <li key={i} className="text-sm text-slate-300 p-3 bg-slate-800/50 border-l-2 border-rose-500 rounded-r-lg">
                {w}
              </li>
            ))}
          </ul>
        </div>

        {/* Trade Targets */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center gap-2 text-sky-400 mb-4">
            <UserPlus size={18} />
            <h3 className="font-bold text-[10px] uppercase tracking-widest">Trade Block</h3>
          </div>
          <div className="space-y-6">
            <SuggestionGroup title="Star Talent" players={analysis.tradeTargets?.stars} syncingPlayer={syncingPlayer} onSync={handleSyncSuggestion} />
            <SuggestionGroup title="Depth / Bottom Six" players={analysis.tradeTargets?.depth} syncingPlayer={syncingPlayer} onSync={handleSyncSuggestion} />
            <SuggestionGroup title="Role Specialists" players={analysis.tradeTargets?.rolePlayers} syncingPlayer={syncingPlayer} onSync={handleSyncSuggestion} />
          </div>
        </div>

        {/* Role Suggestions */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center gap-2 text-amber-400 mb-4">
            <ArrowUpRight size={18} />
            <h3 className="font-bold text-[10px] uppercase tracking-widest">Tactical Guidance</h3>
          </div>
          <ul className="space-y-3">
            {(analysis.roleSuggestions || []).map((s, i) => (
              <li key={i} className="text-sm text-slate-300 p-3 bg-slate-800/50 border-l-2 border-amber-500/50 rounded-r-lg">
                {s}
              </li>
            ))}
          </ul>
        </div>
      </div>
      
      <div className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-lg text-xs text-blue-300">
        <AlertCircle size={14} />
        <span>Insights based on NHL 26 game meta and current roster composition.</span>
      </div>
    </motion.div>
  );
}

function SuggestionGroup({ title, players, syncingPlayer, onSync }: { title: string; players?: string[]; syncingPlayer: string | null; onSync: (name: string) => void }) {
  if (!players || players.length === 0) return null;
  return (
    <div>
      <h4 className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 mb-2 border-b border-slate-800/50 pb-1 italic">{title}</h4>
      <ul className="space-y-2">
        {players.map((t, i) => (
          <li key={i} className="group flex items-center justify-between p-2 bg-slate-950 border border-slate-800/30 rounded-lg hover:border-sky-500/20 transition-all">
            <span className="text-xs font-bold text-slate-300 truncate pr-2">{t}</span>
            <button
              onClick={() => onSync(t)}
              disabled={syncingPlayer === t}
              className="px-2 py-1 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 text-[8px] font-black uppercase rounded flex items-center gap-1 opacity-0 group-hover:opacity-100 disabled:opacity-100 transition-all"
            >
              {syncingPlayer === t ? <Loader2 size={10} className="animate-spin" /> : <Plus size={10} />}
              {syncingPlayer === t ? "Syncing" : "Sync"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
