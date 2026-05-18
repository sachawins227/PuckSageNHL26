import { GoogleGenAI, Type } from "@google/genai";
import { PlayerTemplate } from "../data/players";
import { Player, TeamAnalysis } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function fetchPlayerFromNHL(playerName: string): Promise<PlayerTemplate | null> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Search for the NHL 25 or latest NHL ratings for the player "${playerName}" on nhlratings.net. 
      Extract their specific attributes: Overall (ovr), Position, Role, Age, Team, Speed, Shooting, Passing, Defense, Checking, and Faceoff (if applicable).
      Also estimate their current annual Salary Cap Hit (in millions, e.g., 8.5) based on real-world data.
      Return the data strictly as JSON.`,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            position: { type: Type.STRING, description: "LW, RW, C, LD, RD, or G" },
            ovr: { type: Type.NUMBER },
            role: { type: Type.STRING, description: "e.g., Sniper, Playmaker, Two-Way Forward, Power Forward, Grinder, Enforcer, Offensive Defenseman, Defensive Defenseman, Two-Way Defenseman, Hybrid (for goalies)" },
            age: { type: Type.NUMBER },
            team: { type: Type.STRING },
            speed: { type: Type.NUMBER },
            shooting: { type: Type.NUMBER },
            passing: { type: Type.NUMBER },
            defense: { type: Type.NUMBER },
            checking: { type: Type.NUMBER },
            faceoff: { type: Type.NUMBER },
            capHit: { type: Type.NUMBER, description: "Annual salary in millions" },
          },
          required: ["name", "position", "ovr", "role", "age", "team", "capHit"],
        },
      },
    });

    const text = response.text;
    if (!text) return null;
    
    return JSON.parse(text) as PlayerTemplate;
  } catch (error) {
    console.error("Error fetching player from Gemini:", error);
    return null;
  }
}

export async function analyzeRoster(players: Player[]): Promise<TeamAnalysis | null> {
  if (players.length === 0) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze this NHL roster: ${JSON.stringify(players)}. 
      Provide a comprehensive strategic report:
      1. Overall Grade (A-F)
      2. Summary of team identity and culture.
      3. CHEMISTRY SCORE: A value from 0-100 based on how well roles and player types complement each other on their assigned lines.
      4. COMPETITIVE TIER: One of 'Contender', 'Playoff', 'Rebuilding', 'Basement'.
      5. List of core weaknesses (be specific about depth, age, or skill gaps).
      6. TRADING BLOCK: Suggest exactly 2 Star players, 2 Bottom-six/Depth players, and 2 Role-specific Specialists (e.g., grinders, faceoff experts, PK specialists) who are current REAL NHL players.
      7. List 4 tactical role suggestions.
      
      Return strictly as JSON.`,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallGrade: { type: Type.STRING },
            summary: { type: Type.STRING },
            chemistryScore: { type: Type.NUMBER },
            competitiveTier: { type: Type.STRING, enum: ['Contender', 'Playoff', 'Rebuilding', 'Basement'] },
            weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
            tradeTargets: {
              type: Type.OBJECT,
              properties: {
                stars: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Elite level players" },
                depth: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Bottom six/working class depth" },
                rolePlayers: { type: Type.ARRAY, items: { type: Type.STRING }, description: "PK, Faceoff, or Physical specialists" }
              },
              required: ["stars", "depth", "rolePlayers"]
            },
            roleSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ["overallGrade", "summary", "chemistryScore", "competitiveTier", "weaknesses", "tradeTargets", "roleSuggestions"],
        },
      },
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text) as TeamAnalysis;
  } catch (error) {
    console.error("Error analyzing roster:", error);
    return null;
  }
}
