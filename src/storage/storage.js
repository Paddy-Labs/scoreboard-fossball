import AsyncStorage from '@react-native-async-storage/async-storage';
import { STARTING_ELO_VALUE } from '../utils/elo';

const KEYS = {
  PLAYERS: '@kinetic_stadium/players',
  MATCHES: '@kinetic_stadium/matches',
  SETTINGS: '@kinetic_stadium/settings',
};

// ─── Default Data ────────────────────────────────────────────────────────────

const DEFAULT_PLAYERS = [];

const DEFAULT_SETTINGS = {
  maxScore: 10,
  appName: 'Kinetic Stadium',
};

// ─── Players ─────────────────────────────────────────────────────────────────

export const getPlayers = async () => {
  try {
    const json = await AsyncStorage.getItem(KEYS.PLAYERS);
    return json ? JSON.parse(json) : DEFAULT_PLAYERS;
  } catch {
    return DEFAULT_PLAYERS;
  }
};

export const savePlayers = async (players) => {
  await AsyncStorage.setItem(KEYS.PLAYERS, JSON.stringify(players));
};

export const addPlayer = async (name, avatarColor) => {
  const players = await getPlayers();
  const newPlayer = {
    id: Date.now().toString(),
    name,
    avatarColor: avatarColor || '#39D98A',
    elo: STARTING_ELO_VALUE,
    wins: 0,
    losses: 0,
    draws: 0,
    goalsScored: 0,
    goalsConceded: 0,
    createdAt: new Date().toISOString(),
  };
  const updated = [...players, newPlayer];
  await savePlayers(updated);
  return newPlayer;
};

export const updatePlayers = async (updatedPlayers) => {
  const players = await getPlayers();
  const map = new Map(players.map((p) => [p.id, p]));
  for (const up of updatedPlayers) {
    if (map.has(up.id)) {
      map.set(up.id, { ...map.get(up.id), ...up });
    }
  }
  const updated = Array.from(map.values());
  await savePlayers(updated);
  return updated;
};

export const deletePlayer = async (playerId) => {
  const players = await getPlayers();
  const updated = players.filter((p) => p.id !== playerId);
  await savePlayers(updated);
};

// ─── Matches ─────────────────────────────────────────────────────────────────

export const getMatches = async () => {
  try {
    const json = await AsyncStorage.getItem(KEYS.MATCHES);
    return json ? JSON.parse(json) : [];
  } catch {
    return [];
  }
};

export const saveMatch = async (match) => {
  const matches = await getMatches();
  const newMatch = {
    id: Date.now().toString(),
    ...match,
    date: new Date().toISOString(),
  };
  const updated = [newMatch, ...matches];
  await AsyncStorage.setItem(KEYS.MATCHES, JSON.stringify(updated));
  return newMatch;
};

export const deleteMatch = async (matchId) => {
  const matches = await getMatches();
  const updated = matches.filter((m) => m.id !== matchId);
  await AsyncStorage.setItem(KEYS.MATCHES, JSON.stringify(updated));
};

export const clearAllData = async () => {
  await AsyncStorage.multiRemove([KEYS.PLAYERS, KEYS.MATCHES]);
};

// ─── Settings ─────────────────────────────────────────────────────────────────

export const getSettings = async () => {
  try {
    const json = await AsyncStorage.getItem(KEYS.SETTINGS);
    return json ? { ...DEFAULT_SETTINGS, ...JSON.parse(json) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const saveSettings = async (settings) => {
  await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
};
