/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import { Plus, LayoutDashboard, ScrollText, Users, Loader2, Trophy, Save, FolderOpen, Trash2, BrainCircuit } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Player, TeamAnalysis, SavedRoster } from "./types";
import { analyzeRoster } from "./services/analysisService";
import PlayerCard from "./components/PlayerCard";
import RosterForm from "./components/RosterForm";
import AnalysisDisplay from "./components/AnalysisDisplay";

export default function App() {
  const [roster, setRoster] = useState<Player[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [analysis, setAnalysis] = useState<TeamAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [tab, setTab] = useState<'roster' | 'analysis'>('roster');
  const [rosterName, setRosterName] = useState("My Franchise");
  const [savedRosters, setSavedRosters] = useState<SavedRoster[]>([]);
  const [showLoadModal, setShowLoadModal] = useState(false);

  const [activeSaveId, setActiveSaveId] = useState<string | null>(null);

  // Persistence
  useEffect(() => {
    const saved = localStorage.getItem('nhl-saved-rosters');
    if (saved) {
      const parsed = JSON.parse(saved);
      setSavedRosters(parsed);
      // Don't auto-load the first one, let the user decide or keep current
    }
  }, []);

  const saveRoster = () => {
    const id = activeSaveId || crypto.randomUUID();
    const newRoster: SavedRoster = {
      id,
      name: rosterName,
      players: roster,
      createdAt: Date.now()
    };
    
    const updated = activeSaveId 
      ? savedRosters.map(r => r.id === activeSaveId ? newRoster : r)
      : [...savedRosters, newRoster];

    setSavedRosters(updated);
    setActiveSaveId(id);
    localStorage.setItem('nhl-saved-rosters', JSON.stringify(updated));
  };

  const saveAsNewRoster = () => {
    const id = crypto.randomUUID();
    const newRoster: SavedRoster = {
      id,
      name: `${rosterName} (Copy)`,
      players: [...roster],
      createdAt: Date.now()
    };
    const updated = [...savedRosters, newRoster];
    setSavedRosters(updated);
    setRosterName(newRoster.name);
    setActiveSaveId(id);
    localStorage.setItem('nhl-saved-rosters', JSON.stringify(updated));
  };

  const loadRoster = (r: SavedRoster) => {
    setRoster(r.players);
    setRosterName(r.name);
    setActiveSaveId(r.id);
    setShowLoadModal(false);
    setAnalysis(null);
  };

  const deleteSavedRoster = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedRosters.filter(r => r.id !== id);
    setSavedRosters(updated);
    localStorage.setItem('nhl-saved-rosters', JSON.stringify(updated));
  };

  const addPlayer = (player: Player) => {
    setRoster(prev => [...prev, player]);
    setAnalysis(null);
  };

  const removePlayer = (id: string) => {
    setRoster(prev => prev.filter(p => p.id !== id));
    setAnalysis(null);
  };

  const runAnalysis = () => {
    if (roster.length === 0) return;
    setIsLoading(true);
    setTab('analysis');
    try {
      const result = analyzeRoster(roster);
      setAnalysis(result);
    } catch (error) {
      console.error("Analysis failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateLine = (id: string, line: number | undefined) => {
    setRoster(prev => prev.map(p => p.id === id ? { ...p, line } : p));
  };

  const updatePair = (id: string, pair: number | undefined) => {
    setRoster(prev => prev.map(p => p.id === id ? { ...p, pair } : p));
  };

  const totalCap = useMemo(() => {
    return roster.reduce((sum, p) => sum + (p.capHit || 0), 0);
  }, [roster]);

  const CAP_LIMIT = 88.0; // NHL Salary Cap Limit in millions

  return (
    <div className="min-h-screen pb-20 bg-[#020617] text-slate-100 font-sans">
      {/* Header Bar */}
      <header className="h-20 border-b border-slate-800 bg-slate-900/50 flex items-center px-8 justify-between sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-sky-500 rounded-lg flex items-center justify-center font-bold text-slate-950 glow-blue text-xl">GM</div>
            <div>
              <input 
                value={rosterName}
                onChange={(e) => setRosterName(e.target.value)}
                className="bg-transparent border-none focus:outline-none text-xl font-black italic uppercase tracking-tighter text-white w-48"
              />
              <div className="flex items-center gap-2">
                <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Franchise Architect</p>
                <div className="h-2 w-px bg-slate-800" />
                <p className={`text-[10px] font-black uppercase tracking-widest ${totalCap > CAP_LIMIT ? 'text-rose-500' : 'text-emerald-500'}`}>
                  ${totalCap.toFixed(1)}M / ${CAP_LIMIT}M
                </p>
              </div>
            </div>
          </div>
          
          <div className="hidden lg:flex items-center gap-2 bg-slate-950/50 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setTab('roster')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${tab === 'roster' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'}`}
            >
              <Users size={14} /> Roster
            </button>
            <button
              onClick={() => setTab('analysis')}
              disabled={roster.length === 0}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${tab === 'analysis' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white disabled:opacity-50'}`}
            >
              <LayoutDashboard size={14} /> Analysis
            </button>
          </div>
        </div>

        <div className="flex gap-4 md:gap-8 items-center">
          <div className="hidden xl:flex items-center gap-6">
            <PositionBadge label="F" count={roster.filter(p => ['C','LW','RW'].includes(p.position)).length} target={12} />
            <PositionBadge label="D" count={roster.filter(p => ['LD','RD'].includes(p.position)).length} target={6} />
            <PositionBadge label="G" count={roster.filter(p => p.position === 'G').length} target={2} />
          </div>

          <div className="flex bg-slate-950/50 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => { if(confirm("Discard active roster?")) setRoster([]); }}
              className="p-3 text-slate-700 hover:text-red-500 transition-all border-r border-slate-800"
              title="Clear Active Roster"
            >
              <Trash2 size={16} />
            </button>
            <button 
              onClick={saveRoster}
              className="p-3 text-slate-400 hover:text-sky-400 transition-all border-r border-slate-800"
              title="Save Changes"
            >
              <Save size={18} />
            </button>
            <button 
              onClick={saveAsNewRoster}
              className="p-3 text-slate-400 hover:text-emerald-400 transition-all"
              title="Save as New"
            >
              <Plus size={18} />
            </button>
          </div>
          
          <button 
            onClick={() => setShowLoadModal(true)}
            className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-slate-400 hover:text-white hover:border-slate-700 transition-all"
            title="Load Roster"
          >
            <FolderOpen size={18} />
          </button>
          
          <div className="w-px h-8 bg-slate-800 mx-2" />
          
          <button
            onClick={() => setIsFormOpen(true)}
            className="flex items-center gap-2 bg-sky-500 hover:bg-sky-400 text-slate-950 px-5 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all glow-blue"
          >
            <Plus size={18} /> <span className="hidden sm:inline">Recruit</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 pt-8">
        <AnimatePresence mode="wait">
          {tab === 'roster' ? (
            <motion.div
              key="roster"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="space-y-12"
            >
              {roster.length === 0 ? (
                <div className="py-40 glass rounded-3xl flex flex-col items-center justify-center text-slate-500 gap-4 border-2 border-dashed border-slate-800">
                  <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center border border-slate-800">
                    <Users size={32} className="opacity-20" />
                  </div>
                  <div className="text-center">
                    <p className="font-black uppercase tracking-widest text-sm">Squad Empty</p>
                    <p className="text-[10px] text-slate-600 font-bold uppercase mt-1">Recruit players or search in the database</p>
                  </div>
                  <button 
                    onClick={() => setIsFormOpen(true)}
                    className="mt-4 px-6 py-2 bg-slate-900 border border-slate-800 rounded-lg text-sky-400 text-xs font-bold uppercase tracking-widest hover:bg-slate-800 transition-colors"
                  >
                    Start Scouting
                  </button>
                </div>
              ) : (
                <>
                  {/* Forwards Zone */}
                  <section className="space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-md">
                        <span className="text-[10px] font-black uppercase tracking-[0.3em] text-red-400 italic">Offensive Zone</span>
                      </div>
                      <div className="h-px flex-grow bg-slate-800" />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {/* Left Wings */}
                      <div className="space-y-4">
                        <h3 className="text-[9px] font-bold uppercase tracking-widest text-slate-500 text-center">Left Wing</h3>
                        <div className="space-y-4">
                          {roster.filter(p => p.position === 'LW').map(p => (
                            <PlayerCard key={p.id} player={p} onDelete={removePlayer} onUpdateLine={updateLine} />
                          ))}
                        </div>
                      </div>
                      {/* Centers */}
                      <div className="space-y-4">
                        <h3 className="text-[9px] font-bold uppercase tracking-widest text-slate-500 text-center">Center</h3>
                        <div className="space-y-4">
                          {roster.filter(p => p.position === 'C').map(p => (
                            <PlayerCard key={p.id} player={p} onDelete={removePlayer} onUpdateLine={updateLine} />
                          ))}
                        </div>
                      </div>
                      {/* Right Wings */}
                      <div className="space-y-4">
                        <h3 className="text-[9px] font-bold uppercase tracking-widest text-slate-500 text-center">Right Wing</h3>
                        <div className="space-y-4">
                          {roster.filter(p => p.position === 'RW').map(p => (
                            <PlayerCard key={p.id} player={p} onDelete={removePlayer} onUpdateLine={updateLine} />
                          ))}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Defense Zone */}
                  <section className="space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-md">
                        <span className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-400 italic">Neutral / Defensive Zone</span>
                      </div>
                      <div className="h-px flex-grow bg-slate-800" />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
                      <div className="space-y-4">
                        <h3 className="text-[9px] font-bold uppercase tracking-widest text-slate-500 text-center">Left Defense</h3>
                        <div className="space-y-4">
                          {roster.filter(p => p.position === 'LD').map(p => (
                            <PlayerCard key={p.id} player={p} onDelete={removePlayer} onUpdateLine={updateLine} />
                          ))}
                        </div>
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-[9px] font-bold uppercase tracking-widest text-slate-500 text-center">Right Defense</h3>
                        <div className="space-y-4">
                          {roster.filter(p => p.position === 'RD').map(p => (
                            <PlayerCard key={p.id} player={p} onDelete={removePlayer} onUpdateLine={updateLine} />
                          ))}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Goalie Crease */}
                  <section className="space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-md">
                        <span className="text-[10px] font-black uppercase tracking-[0.3em] text-amber-400 italic">The Crease</span>
                      </div>
                      <div className="h-px flex-grow bg-slate-800" />
                    </div>
                    <div className="max-w-sm mx-auto space-y-4">
                      {roster.filter(p => p.position === 'G').map(p => (
                        <PlayerCard key={p.id} player={p} onDelete={removePlayer} onUpdateLine={updateLine} />
                      ))}
                    </div>
                  </section>

                  {/* Scratched Players */}
                  {roster.filter(p => p.line === undefined && p.pair === undefined).length > 0 && (
                    <section className="space-y-6 pt-12 border-t border-slate-900">
                      <div className="flex items-center gap-4">
                        <div className="px-3 py-1 bg-slate-500/10 border border-slate-500/20 rounded-md">
                          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 italic">Scratched / Prospect Reserve</span>
                        </div>
                        <div className="h-px flex-grow bg-slate-800" />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 opacity-60 hover:opacity-100 transition-opacity">
                        {roster.filter(p => !p.line && !p.pair).map(p => (
                          <PlayerCard key={p.id} player={p} onDelete={removePlayer} onUpdateLine={updateLine} />
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Analysis Trigger */}
                  <div className="pt-20 border-t border-slate-900 flex flex-col items-center">
                    <button
                      onClick={runAnalysis}
                      className="group relative px-12 py-5 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden transition-all hover:border-sky-500/50"
                    >
                      <div className="absolute inset-0 bg-sky-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="flex items-center gap-3 relative z-10">
                        {isLoading ? <Loader2 className="animate-spin text-sky-400" /> : <BrainCircuit className="text-sky-400" />}
                        <span className="font-black uppercase italic tracking-[0.2em] text-sm">Initiate Strategic Analysis</span>
                      </div>
                    </button>
                    <p className="text-[10px] text-slate-600 font-bold uppercase mt-4 tracking-widest">Local NHL 26 Scouting Engine • Zero Latency</p>
                  </div>
                </>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="analysis"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {isLoading ? (
                <div className="py-40 flex flex-col items-center justify-center gap-6">
                  <div className="relative">
                    <div className="w-24 h-24 border-4 border-sky-500/10 border-t-sky-500 rounded-full animate-spin" />
                    <BrainCircuit className="absolute inset-0 m-auto text-sky-500 animate-pulse" size={32} />
                  </div>
                  <div className="text-center">
                    <p className="text-white font-black uppercase italic tracking-[0.3em] text-lg">Scouting Report...</p>
                    <p className="text-slate-500 text-xs font-bold uppercase mt-2">Computing top-six, top-4 D, and goaltending metrics</p>
                  </div>
                </div>
              ) : analysis ? (
                <AnalysisDisplay analysis={analysis} onAddPlayer={addPlayer} />
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Load Modal */}
      <AnimatePresence>
        {showLoadModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-sm bg-slate-950/50">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8"
            >
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-xl font-black uppercase italic italic tracking-tight">Saved Data</h2>
                  <p className="text-[10px] text-slate-500 font-bold uppercase">Archived Franchise States</p>
                </div>
                <button onClick={() => setShowLoadModal(false)} className="w-8 h-8 flex items-center justify-center bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
                  <Plus className="rotate-45" size={20} />
                </button>
              </div>
              
              <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                {savedRosters.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-10 italic">No save files detected.</p>
                ) : (
                  savedRosters.map(r => (
                    <div 
                      key={r.id}
                      onClick={() => loadRoster(r)}
                      className="group flex items-center justify-between p-4 bg-slate-950 border border-slate-800 rounded-2xl hover:border-sky-500 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-sky-500/10 flex items-center justify-center text-sky-500 group-hover:bg-sky-500 group-hover:text-slate-950 transition-colors">
                          <Trophy size={14} />
                        </div>
                        <div>
                          <p className="font-bold text-sm text-white group-hover:text-sky-400 transition-colors uppercase italic tracking-tight">{r.name}</p>
                          <p className="text-[10px] text-slate-500 font-bold uppercase">{r.players.length} Players • {new Date(r.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <button 
                        onClick={(e) => deleteSavedRoster(r.id, e)}
                        className="p-2 text-slate-700 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isFormOpen && (
          <RosterForm onAdd={addPlayer} onClose={() => setIsFormOpen(false)} />
        )}
      </AnimatePresence>

      <footer className="fixed bottom-0 left-0 right-0 h-12 bg-slate-950/80 backdrop-blur-md border-t border-slate-800 px-8 flex items-center justify-between text-[10px] text-slate-600 font-mono z-30">
        <div className="flex gap-6 uppercase tracking-widest">
          <span className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div> System Online</span>
          <span className="hidden md:inline">NHL 26 Database • Offline Ready</span>
        </div>
        <div className="flex gap-4 font-black">
          <span className="text-sky-500/50">LOCAL_ENGINE</span>
          <span className="text-slate-800">|</span>
          <span>© 2026 PUCKSAGE</span>
        </div>
      </footer>
    </div>
  );
}

function PositionBadge({ label, count, target }: { label: string; count: number; target: number }) {
  const isOptimal = count === target;
  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-1.5">
        <span className="text-[10px] font-black text-slate-600">{label}</span>
        <span className={`text-xs font-black ${isOptimal ? 'text-sky-400' : count > target ? 'text-amber-500' : 'text-slate-400'}`}>
          {count}<span className="text-slate-700 mx-0.5">/</span>{target}
        </span>
      </div>
      <div className="w-10 h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
        <div 
          className={`h-full transition-all duration-500 ${isOptimal ? 'bg-sky-500' : count > target ? 'bg-amber-500' : 'bg-slate-600'}`}
          style={{ width: `${Math.min((count / target) * 100, 100)}%` }}
        />
      </div>
    </div>
  );
}
