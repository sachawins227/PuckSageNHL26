/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from "react";
import { Plus, X, Search, User } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Player, Position, PlayerRole } from "../types";
import { PLAYER_DATABASE, PlayerTemplate } from "../data/players";

const POSITIONS: Position[] = ['C', 'LW', 'RW', 'LD', 'RD', 'G'];
const ROLES: PlayerRole[] = [
  'Sniper', 'Playmaker', 'Power Forward', 'Two-Way Forward', 'Grinder', 'Enforcer',
  'Two-Way Defenseman', 'Offensive Defenseman', 'Defensive Defenseman',
  'Butterfly', 'Standup', 'Hybrid'
];

interface RosterFormProps {
  onAdd: (player: Player) => void;
  onClose: () => void;
}

export default function RosterForm({ onAdd, onClose }: RosterFormProps) {
  const [formData, setFormData] = useState<Partial<Player>>({
    name: "",
    position: 'C',
    ovr: 85,
    age: 25,
    role: 'Two-Way Forward',
  });

  const [search, setSearch] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo<PlayerTemplate[]>(() => {
    const q = search.toLowerCase().trim();
    if (q.length < 2) return [];
    const scored = PLAYER_DATABASE.map(p => {
      const name = p.name.toLowerCase();
      const team = p.team?.toLowerCase() ?? "";
      let score = 0;
      if (name.startsWith(q)) score = 100;
      else if (name.includes(q)) score = 70;
      else if (team.startsWith(q)) score = 40;
      else if (team.includes(q)) score = 25;
      return { p, score };
    })
      .filter(s => s.score > 0)
      .sort((a, b) => b.score - a.score || b.p.ovr - a.p.ovr)
      .slice(0, 12)
      .map(s => s.p);
    return scored;
  }, [search]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (suggestionRef.current && !suggestionRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectPlayer = (p: PlayerTemplate) => {
    setFormData({
      ...formData,
      name: p.name,
      position: p.position,
      ovr: p.ovr,
      role: p.role,
      age: p.age,
      team: p.team,
      faceoff: p.faceoff,
      checking: p.checking,
      speed: p.speed,
      shooting: p.shooting,
      passing: p.passing,
      defense: p.defense,
      capHit: p.capHit,
    });
    setSearch(p.name);
    setShowSuggestions(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;

    onAdd({
      ...formData as Player,
      id: crypto.randomUUID(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-slate-900 w-full max-w-lg rounded-2xl p-6 border border-slate-800 shadow-2xl overflow-y-auto max-h-[90vh] glow-blue/10">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="w-2 h-6 bg-sky-500 rounded-full"></div>
            <h2 className="text-lg font-bold uppercase tracking-widest text-slate-200">Register Athlete</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-500">
            <X size={20} />
          </button>
        </div>

        <div className="relative mb-6" ref={suggestionRef}>
          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Search NHL 26 Database</label>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setShowSuggestions(true);
                setFormData(prev => ({ ...prev, name: e.target.value }));
              }}
              onFocus={() => setShowSuggestions(true)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:border-sky-500 transition-colors text-slate-100 placeholder:text-slate-700"
              placeholder="Search by player or team..."
            />
          </div>

          <AnimatePresence>
            {showSuggestions && suggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute z-10 w-full mt-2 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden max-h-80 overflow-y-auto"
              >
                {suggestions.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSelectPlayer(p)}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-800 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <User size={14} className="text-sky-500" />
                      <div>
                        <p className="text-sm font-bold text-slate-100">{p.name}</p>
                        <p className="text-[10px] text-slate-500 font-bold">
                          {p.team ? `${p.team} • ` : ''}{p.position} • {p.role}
                        </p>
                      </div>
                    </div>
                    <div className="text-sky-400 font-black italic">{p.ovr}</div>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <div className="h-px bg-slate-800 flex-1"></div>
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">Manual Override</span>
          <div className="h-px bg-slate-800 flex-1"></div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Identity Tag</label>
            <input
              autoFocus
              type="text"
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-sky-500 transition-colors text-slate-100 placeholder:text-slate-800"
              placeholder="PLAYER_NAME_ENTRY"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Positional Node</label>
              <select
                value={formData.position}
                onChange={e => setFormData({ ...formData, position: e.target.value as Position })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-sky-500 transition-colors appearance-none text-slate-100"
              >
                {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Performance (OVR)</label>
              <input
                type="number"
                min="50"
                max="99"
                value={formData.ovr}
                onChange={e => setFormData({ ...formData, ovr: parseInt(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-sky-500 transition-colors text-slate-100 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Cycle Count (Age)</label>
              <input
                type="number"
                min="18"
                max="45"
                value={formData.age}
                onChange={e => setFormData({ ...formData, age: parseInt(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-sky-500 transition-colors text-slate-100 font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Strategic Role</label>
              <select
                value={formData.role}
                onChange={e => setFormData({ ...formData, role: e.target.value as PlayerRole })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-sky-500 transition-colors appearance-none text-slate-100"
              >
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Speed</label>
                <input
                  type="number"
                  min="0"
                  max="99"
                  value={formData.speed || ""}
                  onChange={e => setFormData({ ...formData, speed: e.target.value ? parseInt(e.target.value) : undefined })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-sky-500 transition-colors text-slate-100 font-mono"
                  placeholder="---"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Shooting</label>
                <input
                  type="number"
                  min="0"
                  max="99"
                  value={formData.shooting || ""}
                  onChange={e => setFormData({ ...formData, shooting: e.target.value ? parseInt(e.target.value) : undefined })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-sky-500 transition-colors text-slate-100 font-mono"
                  placeholder="---"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Passing</label>
                <input
                  type="number"
                  min="0"
                  max="99"
                  value={formData.passing || ""}
                  onChange={e => setFormData({ ...formData, passing: e.target.value ? parseInt(e.target.value) : undefined })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-sky-500 transition-colors text-slate-100 font-mono"
                  placeholder="---"
                />
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Defense</label>
                <input
                  type="number"
                  min="0"
                  max="99"
                  value={formData.defense || ""}
                  onChange={e => setFormData({ ...formData, defense: e.target.value ? parseInt(e.target.value) : undefined })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-sky-500 transition-colors text-slate-100 font-mono"
                  placeholder="---"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Checking</label>
                <input
                  type="number"
                  min="0"
                  max="99"
                  value={formData.checking || ""}
                  onChange={e => setFormData({ ...formData, checking: e.target.value ? parseInt(e.target.value) : undefined })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-sky-500 transition-colors text-slate-100 font-mono"
                  placeholder="---"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Faceoff</label>
                <input
                  type="number"
                  min="0"
                  max="99"
                  value={formData.faceoff || ""}
                  onChange={e => setFormData({ ...formData, faceoff: e.target.value ? parseInt(e.target.value) : undefined })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-sky-500 transition-colors text-slate-100 font-mono"
                  placeholder="---"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-black uppercase tracking-widest py-4 rounded-xl glow-blue transition-all flex items-center justify-center gap-3 mt-4"
          >
            <Plus size={18} /> Initialize Node
          </button>
        </form>
      </div>
    </div>
  );
}
