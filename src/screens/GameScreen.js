import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Modal,
  TextInput,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors } from '../theme/colors';
import { getPlayers, addPlayer, getSettings } from '../storage/storage';
import { calculateTeamElo } from '../utils/elo';
import { updatePlayers, saveMatch } from '../storage/storage';

// ─── Avatar Component ─────────────────────────────────────────────────────────
const Avatar = ({ player, size = 32 }) => {
  const initials = player.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: player.avatarColor },
      ]}
    >
      <Text style={[styles.avatarText, { fontSize: size * 0.38 }]}>{initials}</Text>
    </View>
  );
};

// ─── Team Score Card ──────────────────────────────────────────────────────────
const TeamScoreCard = ({ team, score, onIncrement, onDecrement, disabled }) => {
  const tc = team.color;
  return (
    <View style={[styles.scoreCard, { borderTopColor: tc, borderTopWidth: 3 }]}>
      <Text style={[styles.teamLabel, { color: colors.textSecondary }]}>
        {team.name.toUpperCase()}
      </Text>
      <Text style={styles.scoreNumber}>{score}</Text>
      <TouchableOpacity
        style={[styles.scoreButton, { backgroundColor: tc }]}
        onPress={onIncrement}
        disabled={disabled}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color="#000" />
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.scoreButtonMinus]}
        onPress={onDecrement}
        disabled={disabled || score === 0}
        activeOpacity={0.8}
      >
        <Ionicons name="remove" size={22} color={score === 0 ? colors.textMuted : colors.textPrimary} />
      </TouchableOpacity>
    </View>
  );
};

// ─── Player Picker Modal ──────────────────────────────────────────────────────
const PlayerPickerModal = ({ visible, onClose, onSelectPlayer, selectedIds, title }) => {
  const [players, setPlayers] = useState([]);
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);

  const AVATAR_COLORS = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
    '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
  ];

  useEffect(() => {
    if (visible) loadPlayers();
  }, [visible]);

  const loadPlayers = async () => {
    const data = await getPlayers();
    setPlayers(data);
  };

  const handleAddPlayer = async () => {
    if (!newName.trim()) return;
    const color = AVATAR_COLORS[players.length % AVATAR_COLORS.length];
    await addPlayer(newName.trim(), color);
    setNewName('');
    setAdding(false);
    loadPlayers();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <FlatList
            data={players}
            keyExtractor={(item) => item.id}
            style={styles.playerList}
            renderItem={({ item }) => {
              const selected = selectedIds.includes(item.id);
              return (
                <TouchableOpacity
                  style={[styles.playerItem, selected && styles.playerItemSelected]}
                  onPress={() => !selected && onSelectPlayer(item)}
                >
                  <Avatar player={item} size={40} />
                  <View style={styles.playerInfo}>
                    <Text style={styles.playerName}>{item.name}</Text>
                    <Text style={styles.playerElo}>ELO {item.elo}</Text>
                  </View>
                  {selected && (
                    <Ionicons name="checkmark-circle" size={22} color={colors.accent} />
                  )}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <Text style={styles.emptyText}>Nenhum jogador. Adiciona um abaixo.</Text>
            }
          />

          {adding ? (
            <View style={styles.addPlayerRow}>
              <TextInput
                style={styles.playerInput}
                placeholder="Nome do jogador"
                placeholderTextColor={colors.textMuted}
                value={newName}
                onChangeText={setNewName}
                autoFocus
                onSubmitEditing={handleAddPlayer}
              />
              <TouchableOpacity style={styles.addBtn} onPress={handleAddPlayer}>
                <Text style={styles.addBtnText}>Adicionar</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.newPlayerBtn} onPress={() => setAdding(true)}>
              <Ionicons name="person-add" size={18} color={colors.accent} />
              <Text style={styles.newPlayerBtnText}>Novo jogador</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};

// ─── Main Game Screen ─────────────────────────────────────────────────────────
export default function GameScreen({ navigation }) {
  const [score, setScore] = useState({ team1: 0, team2: 0 });
  const [gameActive, setGameActive] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [settings, setSettings] = useState({ maxScore: 10 });
  const [team1Players, setTeam1Players] = useState([]);
  const [team2Players, setTeam2Players] = useState([]);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerTarget, setPickerTarget] = useState(null); // 'team1' | 'team2'
  const timerRef = useRef(null);

  const team1 = { name: 'Team Alpha', color: colors.teamAlpha };
  const team2 = { name: 'Team Bravo', color: colors.teamBravo };

  useEffect(() => {
    getSettings().then(setSettings);
    return () => clearInterval(timerRef.current);
  }, []);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const startGame = () => {
    setScore({ team1: 0, team2: 0 });
    setElapsed(0);
    setGameActive(true);
    timerRef.current = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
  };

  const endGame = useCallback(
    async (finalScore) => {
      clearInterval(timerRef.current);
      setGameActive(false);

      const team1Won = finalScore.team1 > finalScore.team2;
      const isDraw = finalScore.team1 === finalScore.team2;

      // Update ELO if players are selected
      let eloUpdates = [];
      if (team1Players.length > 0 && team2Players.length > 0 && !isDraw) {
        const result = calculateTeamElo(team1Players, team2Players, team1Won);
        const allUpdated = [...result.team1, ...result.team2];
        await updatePlayers(allUpdated);
        eloUpdates = allUpdated.map((p) => ({ id: p.id, delta: p.delta }));
      }

      // Save match
      const match = await saveMatch({
        team1: {
          name: team1.name,
          score: finalScore.team1,
          players: team1Players,
          color: team1.color,
        },
        team2: {
          name: team2.name,
          score: finalScore.team2,
          players: team2Players,
          color: team2.color,
        },
        duration: elapsed,
        eloUpdates,
        winner: isDraw ? null : team1Won ? 'team1' : 'team2',
      });

      navigation.navigate('GameSummary', {
        match,
        team1Won,
        isDraw,
        elapsed,
        eloUpdates,
      });
    },
    [elapsed, team1Players, team2Players, navigation]
  );

  const incrementScore = async (team) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setScore((prev) => {
      const newScore = { ...prev, [team]: prev[team] + 1 };
      if (newScore[team] >= settings.maxScore) {
        endGame(newScore);
      }
      return newScore;
    });
  };

  const decrementScore = async (team) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setScore((prev) => ({
      ...prev,
      [team]: Math.max(0, prev[team] - 1),
    }));
  };

  const handleReset = () => {
    Alert.alert('Reiniciar?', 'Tens a certeza que queres reiniciar o jogo?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Reiniciar',
        style: 'destructive',
        onPress: () => {
          clearInterval(timerRef.current);
          setScore({ team1: 0, team2: 0 });
          setElapsed(0);
          setGameActive(false);
        },
      },
    ]);
  };

  const allSelectedIds = [...team1Players, ...team2Players].map((p) => p.id);

  const openPicker = (target) => {
    setPickerTarget(target);
    setPickerVisible(true);
  };

  const handleSelectPlayer = (player) => {
    if (pickerTarget === 'team1') {
      if (team1Players.length < 2) {
        setTeam1Players((prev) => [...prev, player]);
        if (team1Players.length === 1) setPickerVisible(false);
      }
    } else {
      if (team2Players.length < 2) {
        setTeam2Players((prev) => [...prev, player]);
        if (team2Players.length === 1) setPickerVisible(false);
      }
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('History')}>
          <Ionicons name="time-outline" size={24} color={colors.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.appName}>KINETIC STADIUM</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
          <Ionicons name="settings-outline" size={24} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Timer */}
        <View style={styles.timerContainer}>
          <View style={[styles.timerPill, gameActive && styles.timerPillActive]}>
            <Text style={styles.timerText}>{formatTime(elapsed)}</Text>
          </View>
          <Text style={styles.matchStatus}>
            {gameActive ? 'MATCH IN PROGRESS' : 'READY TO PLAY'}
          </Text>
        </View>

        {/* Score Cards */}
        <View style={styles.cardsRow}>
          <TeamScoreCard
            team={team1}
            score={score.team1}
            onIncrement={() => incrementScore('team1')}
            onDecrement={() => decrementScore('team1')}
            disabled={!gameActive}
          />
          <TeamScoreCard
            team={team2}
            score={score.team2}
            onIncrement={() => incrementScore('team2')}
            onDecrement={() => decrementScore('team2')}
            disabled={!gameActive}
          />
        </View>

        {/* Players Selection */}
        <View style={styles.playersCard}>
          <Text style={styles.playersCardLabel}>JOGADORES</Text>
          <View style={styles.playersRow}>
            {/* Team 1 players */}
            <TouchableOpacity
              style={styles.teamPlayersGroup}
              onPress={() => openPicker('team1')}
              disabled={gameActive}
            >
              {team1Players.length > 0 ? (
                <View style={styles.avatarGroup}>
                  {team1Players.map((p, i) => (
                    <View key={p.id} style={{ marginLeft: i > 0 ? -10 : 0 }}>
                      <Avatar player={p} size={36} />
                    </View>
                  ))}
                </View>
              ) : (
                <View style={[styles.addPlayerCircle, { borderColor: colors.teamAlpha }]}>
                  <Ionicons name="add" size={18} color={colors.teamAlpha} />
                </View>
              )}
              <Text style={[styles.teamPlayerLabel, { color: colors.teamAlpha }]}>Alpha</Text>
            </TouchableOpacity>

            <View style={styles.vsText}>
              <Text style={styles.vsLabel}>VS</Text>
            </View>

            {/* Team 2 players */}
            <TouchableOpacity
              style={[styles.teamPlayersGroup, styles.teamPlayersGroupRight]}
              onPress={() => openPicker('team2')}
              disabled={gameActive}
            >
              <Text style={[styles.teamPlayerLabel, { color: colors.teamBravo }]}>Bravo</Text>
              {team2Players.length > 0 ? (
                <View style={styles.avatarGroup}>
                  {team2Players.map((p, i) => (
                    <View key={p.id} style={{ marginLeft: i > 0 ? -10 : 0 }}>
                      <Avatar player={p} size={36} />
                    </View>
                  ))}
                </View>
              ) : (
                <View style={[styles.addPlayerCircle, { borderColor: colors.teamBravo }]}>
                  <Ionicons name="add" size={18} color={colors.teamBravo} />
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Action Buttons */}
        {!gameActive ? (
          <TouchableOpacity style={styles.startButton} onPress={startGame} activeOpacity={0.85}>
            <Ionicons name="football" size={20} color="#000" />
            <Text style={styles.startButtonText}>INICIAR JOGO</Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity
              style={styles.endButton}
              onPress={() => endGame(score)}
              activeOpacity={0.85}
            >
              <Ionicons name="flag" size={18} color={colors.textPrimary} />
              <Text style={styles.endButtonText}>TERMINAR JOGO</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
              <Text style={styles.resetButtonText}>Reiniciar Pontuação</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      {/* Player Picker Modal */}
      <PlayerPickerModal
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        onSelectPlayer={handleSelectPlayer}
        selectedIds={allSelectedIds}
        title={pickerTarget === 'team1' ? 'Team Alpha – Jogadores' : 'Team Bravo – Jogadores'}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  appName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: 2,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 16,
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: 8,
  },
  timerPill: {
    backgroundColor: colors.cardBackground,
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timerPillActive: {
    backgroundColor: colors.accentDark,
    borderColor: colors.accent,
  },
  timerText: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.accent,
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
  },
  matchStatus: {
    marginTop: 6,
    fontSize: 11,
    color: colors.textSecondary,
    letterSpacing: 2,
    fontWeight: '600',
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  scoreCard: {
    flex: 1,
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  teamLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  scoreNumber: {
    fontSize: 72,
    fontWeight: '800',
    color: colors.textPrimary,
    lineHeight: 82,
    fontVariant: ['tabular-nums'],
  },
  scoreButton: {
    width: '100%',
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreButtonMinus: {
    width: '100%',
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.buttonDark,
    borderWidth: 1,
    borderColor: colors.border,
  },
  playersCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  playersCardLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 2,
    marginBottom: 12,
  },
  playersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  teamPlayersGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  teamPlayersGroupRight: {
    justifyContent: 'flex-end',
  },
  avatarGroup: {
    flexDirection: 'row',
  },
  addPlayerCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamPlayerLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  vsText: {
    paddingHorizontal: 12,
  },
  vsLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 1,
  },
  startButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  startButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#000',
    letterSpacing: 1.5,
  },
  endButton: {
    backgroundColor: colors.cardBackground,
    borderRadius: 14,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 8,
  },
  endButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: 1,
  },
  resetButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  resetButtonText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  // Avatar
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.background,
  },
  avatarText: {
    color: '#000',
    fontWeight: '800',
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: colors.cardBackgroundAlt,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '75%',
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  playerList: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  playerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 12,
    marginBottom: 4,
  },
  playerItemSelected: {
    backgroundColor: colors.accentLight,
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  playerElo: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  emptyText: {
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 24,
    fontSize: 14,
  },
  addPlayerRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 10,
  },
  playerInput: {
    flex: 1,
    backgroundColor: colors.cardBackground,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 44,
    color: colors.textPrimary,
    fontSize: 15,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingHorizontal: 16,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    color: '#000',
    fontWeight: '700',
    fontSize: 14,
  },
  newPlayerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  newPlayerBtnText: {
    color: colors.accent,
    fontWeight: '600',
    fontSize: 14,
  },
});
