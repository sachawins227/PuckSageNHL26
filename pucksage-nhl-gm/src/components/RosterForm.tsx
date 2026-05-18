/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { Plus, X, Search, User, Sparkles, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Player, Position, PlayerRole } from "../types";
import { PLAYER_DATABASE, PlayerTemplate } from "../data/players";
import { fetchPlayerFromNHL } from "../services/geminiService";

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
  const [suggestions, setSuggestions] = useState<PlayerTemplate[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const suggestionRef = useRef<HTMLDivElement>(null);

  const LOADING_MESSAGES = [
    "Contacting NHL Central Scouting...",
    "Analyzing nhlratings.net metadata...",
    "Calibrating performance metrics...",
    "Retrieving latest season trajectory...",
    "Finalizing attribute extraction..."
  ];

  const handleAiFetch = async () => {
    if (!search || search.length < 3) return;
    
    setIsAiLoading(true);
    let messageIndex = 0;
    const interval = setInterval(() => {
      setLoadingMessage(LOADING_MESSAGES[messageIndex % LOADING_MESSAGES.length]);
      messageIndex++;
    }, 1500);

    try {
      const player = await fetchPlayerFromNHL(search);
      if (player) {
        handleSelectPlayer(player);
      }
    } finally {
      clearInterval(interval);
      setIsAiLoading(false);
      setLoadingMessage("");
    }
  };

  useEffect(() => {
    if (search.length > 1) {
      const filtered = PLAYER_DATABASE.filter(p => 
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.team && p.team.toLowerCase().includes(search.toLowerCase()))
      ).slice(0, 10);
      setSuggestions(filtered);
    } else {
      setSuggestions([]);
    }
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
      defense: p.defense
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
          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Search Database</label>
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
              disabled={isAiLoading}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-11 pr-32 py-3 focus:outline-none focus:border-sky-500 transition-colors text-slate-100 placeholder:text-slate-700 disabled:opacity-50"
              placeholder="Search NHL Ratings..."
            />
            <button
              onClick={handleAiFetch}
              disabled={isAiLoading || search.length < 3}
              className="absolute right-2 top-1/2 -translate-y-1/2 h-9 px-3 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 rounded-lg text-[10px] font-black uppercase tracking-widest border border-sky-500/20 transition-all flex items-center gap-2 disabled:opacity-30"
            >
              {isAiLoading ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Sparkles size={12} />
              )}
              AI Sync
            </button>
          </div>

          <AnimatePresence>
            {isAiLoading && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="mt-3 flex items-center gap-3 px-4 py-2 bg-sky-500/5 border border-sky-500/10 rounded-lg"
              >
                <Loader2 size={12} className="animate-spin text-sky-500" />
                <span className="text-[10px] font-bold text-sky-400 uppercase tracking-widest animate-pulse">
                  {loadingMessage}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
          
          <AnimatePresence>
            {showSuggestions && suggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute z-10 w-full mt-2 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden"
              >
                {suggestions.map((p, i) => (
                  <button
                    key={i}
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
