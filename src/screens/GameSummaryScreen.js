import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { getEloRank } from '../utils/elo';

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

const formatTime = (seconds) => {
  const m = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

export default function GameSummaryScreen({ route, navigation }) {
  const { match, elapsed } = route.params || {};

  if (!match) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={{ color: colors.textPrimary, textAlign: 'center', marginTop: 40 }}>
          Nenhum jogo encontrado.
        </Text>
      </SafeAreaView>
    );
  }

  const { team1, team2, winner, eloUpdates = [] } = match;
  const isDraw = winner === null;
  const team1Won = winner === 'team1';
  const winnerTeam = team1Won ? team1 : team2;
  const loserTeam = team1Won ? team2 : team1;

  const getVictoryTagline = (scoreDiff) => {
    if (isDraw) return 'Equal Match';
    if (scoreDiff >= 7) return 'Domination Secured';
    if (scoreDiff >= 4) return 'Convincing Victory';
    if (scoreDiff >= 2) return 'Hard Fought Win';
    return 'Close Call';
  };

  const scoreDiff = Math.abs(team1.score - team2.score);
  const tagline = getVictoryTagline(scoreDiff);
  const totalGoals = team1.score + team2.score;
  const winnerColor = team1Won ? colors.teamAlpha : colors.teamBravo;

  const getEloDelta = (playerId) => {
    const update = eloUpdates.find((u) => u.id === playerId);
    return update ? update.delta : 0;
  };

  const allPlayers = [...(team1.players || []), ...(team2.players || [])];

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
        {/* Victory Banner */}
        <View style={styles.victorySection}>
          <Text style={styles.matchCompleteLabel}>MATCH COMPLETE</Text>
          <Text style={[styles.victoryText, isDraw && { color: colors.textSecondary }]}>
            {isDraw ? 'DRAW' : 'VICTORY'}
          </Text>

          {/* Trophy icon */}
          <View style={[styles.trophyContainer, { backgroundColor: isDraw ? colors.cardBackground : colors.accentDark }]}>
            <Ionicons
              name={isDraw ? 'remove-circle' : 'trophy'}
              size={40}
              color={isDraw ? colors.textSecondary : colors.accent}
            />
          </View>

          {!isDraw && (
            <>
              <Text style={[styles.winnerName, { color: winnerColor }]}>
                {winnerTeam.name.toUpperCase()}
              </Text>
              <Text style={styles.tagline}>{tagline}</Text>
            </>
          )}
        </View>

        {/* Final Score Card */}
        <View style={[styles.scoreCard, { borderTopColor: isDraw ? colors.border : winnerColor }]}>
          <Text style={styles.scoreCardLabel}>FINAL SCORE</Text>
          <View style={styles.scoreRow}>
            <Text style={[styles.scoreValue, team1Won && styles.scoreValueWinner]}>
              {team1.score}
            </Text>
            <Text style={styles.scoreDash}>–</Text>
            <Text style={[styles.scoreValue, !team1Won && !isDraw && styles.scoreValueWinner]}>
              {team2.score}
            </Text>
          </View>
          <View style={styles.teamNamesRow}>
            <Text style={[styles.teamNameSmall, { color: colors.teamAlpha }]}>
              {team1.name}
            </Text>
            <Text style={[styles.teamNameSmall, { color: colors.teamBravo }]}>
              {team2.name}
            </Text>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Ionicons name="timer-outline" size={20} color={colors.accent} />
            <Text style={styles.statLabel}>DURATION</Text>
            <Text style={styles.statValue}>{formatTime(elapsed || match.duration || 0)}</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="football-outline" size={20} color={colors.teamBravo} />
            <Text style={styles.statLabel}>TOTAL GOALS</Text>
            <Text style={styles.statValue}>{totalGoals}</Text>
          </View>
        </View>

        {/* ELO Changes */}
        {allPlayers.length > 0 && eloUpdates.length > 0 && (
          <View style={styles.eloCard}>
            <Text style={styles.eloCardTitle}>MUDANÇAS ELO</Text>
            {allPlayers.map((player) => {
              const delta = getEloDelta(player.id);
              const isPositive = delta >= 0;
              return (
                <View key={player.id} style={styles.eloRow}>
                  <Avatar player={player} size={32} />
                  <Text style={styles.eloPlayerName}>{player.name}</Text>
                  <Text
                    style={[
                      styles.eloDelta,
                      { color: isPositive ? colors.accent : colors.danger },
                    ]}
                  >
                    {isPositive ? '+' : ''}{delta}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Action Buttons */}
        <TouchableOpacity
          style={styles.newGameButton}
          onPress={() => navigation.navigate('Game')}
          activeOpacity={0.85}
        >
          <Ionicons name="refresh" size={18} color="#000" />
          <Text style={styles.newGameText}>NEW GAME</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.breakdownButton}
          onPress={() => navigation.navigate('History')}
        >
          <Text style={styles.breakdownText}>VIEW MATCH HISTORY</Text>
        </TouchableOpacity>
      </ScrollView>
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
    paddingTop: 32,
    paddingBottom: 40,
    gap: 16,
  },
  victorySection: {
    alignItems: 'center',
    paddingBottom: 8,
  },
  matchCompleteLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
    letterSpacing: 3,
    marginBottom: 4,
  },
  victoryText: {
    fontSize: 52,
    fontWeight: '900',
    color: colors.textPrimary,
    letterSpacing: 2,
    marginBottom: 16,
  },
  trophyContainer: {
    width: 80,
    height: 80,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  winnerName: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  tagline: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  scoreCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderTopWidth: 3,
  },
  scoreCardLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 2,
    marginBottom: 8,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  scoreValue: {
    fontSize: 64,
    fontWeight: '800',
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  scoreValueWinner: {
    color: colors.textPrimary,
  },
  scoreDash: {
    fontSize: 32,
    color: colors.textMuted,
    fontWeight: '300',
  },
  teamNamesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '80%',
    marginTop: 8,
  },
  teamNameSmall: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.cardBackground,
    borderRadius: 14,
    padding: 16,
    alignItems: 'flex-start',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 1.5,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  eloCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  eloCardTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 2,
    marginBottom: 4,
  },
  eloRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  eloPlayerName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  eloDelta: {
    fontSize: 16,
    fontWeight: '800',
  },
  newGameButton: {
    backgroundColor: colors.textPrimary,
    borderRadius: 14,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  newGameText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#000',
    letterSpacing: 1.5,
  },
  breakdownButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  breakdownText: {
    fontSize: 13,
    color: colors.textSecondary,
    letterSpacing: 0.5,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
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
});
