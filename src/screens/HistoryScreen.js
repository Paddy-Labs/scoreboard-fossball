import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { colors } from '../theme/colors';
import { getMatches, deleteMatch } from '../storage/storage';

const formatTime = (seconds) => {
  const m = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

const formatDate = (iso) => {
  const d = new Date(iso);
  return d.toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const MatchCard = ({ match, onDelete }) => {
  const { team1, team2, winner, duration, date } = match;
  const isDraw = winner === null;
  const team1Won = winner === 'team1';
  const borderColor = isDraw
    ? colors.border
    : team1Won
    ? colors.teamAlpha
    : colors.teamBravo;

  const winnerLabel = isDraw ? 'Empate' : team1Won ? team1.name : team2.name;

  return (
    <View style={[styles.matchCard, { borderLeftColor: borderColor, borderLeftWidth: 3 }]}>
      <View style={styles.matchCardTop}>
        {/* Score */}
        <View style={styles.scoreSection}>
          <View style={styles.teamScoreRow}>
            <View style={[styles.teamColorDot, { backgroundColor: colors.teamAlpha }]} />
            <Text style={[styles.teamNameMatch, team1Won && styles.teamNameMatchWinner]}>
              {team1.name}
            </Text>
            <Text style={[styles.teamScore, team1Won && styles.teamScoreWinner]}>
              {team1.score}
            </Text>
          </View>
          <View style={styles.teamScoreRow}>
            <View style={[styles.teamColorDot, { backgroundColor: colors.teamBravo }]} />
            <Text
              style={[
                styles.teamNameMatch,
                !team1Won && !isDraw && styles.teamNameMatchWinner,
              ]}
            >
              {team2.name}
            </Text>
            <Text
              style={[
                styles.teamScore,
                !team1Won && !isDraw && styles.teamScoreWinner,
              ]}
            >
              {team2.score}
            </Text>
          </View>
        </View>

        {/* Result Badge + Actions */}
        <View style={styles.matchCardRight}>
          <View
            style={[
              styles.resultBadge,
              {
                backgroundColor: isDraw
                  ? colors.cardBackgroundAlt
                  : team1Won
                  ? `${colors.teamAlpha}22`
                  : `${colors.teamBravo}22`,
              },
            ]}
          >
            <Text
              style={[
                styles.resultText,
                {
                  color: isDraw
                    ? colors.textSecondary
                    : team1Won
                    ? colors.teamAlpha
                    : colors.teamBravo,
                },
              ]}
            >
              {isDraw ? 'DRAW' : 'WIN'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() =>
              Alert.alert('Eliminar?', 'Tens a certeza que queres eliminar este jogo?', [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Eliminar', style: 'destructive', onPress: () => onDelete(match.id) },
              ])
            }
          >
            <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Meta row */}
      <View style={styles.matchMeta}>
        <View style={styles.metaItem}>
          <Ionicons name="timer-outline" size={12} color={colors.textMuted} />
          <Text style={styles.metaText}>{formatTime(duration || 0)}</Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="football-outline" size={12} color={colors.textMuted} />
          <Text style={styles.metaText}>{team1.score + team2.score} golos</Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="calendar-outline" size={12} color={colors.textMuted} />
          <Text style={styles.metaText}>{formatDate(date)}</Text>
        </View>
      </View>

      {/* Players */}
      {((team1.players && team1.players.length > 0) ||
        (team2.players && team2.players.length > 0)) && (
        <View style={styles.playersSection}>
          <Text style={styles.playersSectionLabel}>Jogadores:</Text>
          <Text style={styles.playersText}>
            {[...(team1.players || []), ...(team2.players || [])].map((p) => p.name).join(', ')}
          </Text>
        </View>
      )}
    </View>
  );
};

export default function HistoryScreen({ navigation }) {
  const [matches, setMatches] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const data = await getMatches();
    setMatches(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleDelete = async (matchId) => {
    await deleteMatch(matchId);
    load();
  };

  // Stats summary
  const totalMatches = matches.length;
  const totalGoals = matches.reduce((sum, m) => sum + m.team1.score + m.team2.score, 0);
  const avgDuration =
    totalMatches > 0
      ? Math.round(matches.reduce((sum, m) => sum + (m.duration || 0), 0) / totalMatches)
      : 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.appName}>KINETIC STADIUM</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
          <Ionicons name="settings-outline" size={24} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Title */}
      <View style={styles.titleSection}>
        <Text style={styles.screenTitle}>HISTÓRICO</Text>
        <Text style={styles.screenSubtitle}>{totalMatches} jogos disputados</Text>
      </View>

      {/* Summary Stats */}
      {totalMatches > 0 && (
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{totalMatches}</Text>
            <Text style={styles.summaryLabel}>Jogos</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{totalGoals}</Text>
            <Text style={styles.summaryLabel}>Golos</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{formatTime(avgDuration)}</Text>
            <Text style={styles.summaryLabel}>Média</Text>
          </View>
        </View>
      )}

      <FlatList
        data={matches}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent}
          />
        }
        renderItem={({ item }) => <MatchCard match={item} onDelete={handleDelete} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="time-outline" size={64} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>Sem jogos ainda</Text>
            <Text style={styles.emptySubtitle}>
              Os teus jogos vão aparecer aqui depois de os terminar.
            </Text>
            <TouchableOpacity
              style={styles.startGameBtn}
              onPress={() => navigation.navigate('Game')}
            >
              <Text style={styles.startGameBtnText}>Iniciar Jogo</Text>
            </TouchableOpacity>
          </View>
        }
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
  titleSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.textPrimary,
    letterSpacing: 2,
  },
  screenSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 10,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.cardBackground,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  summaryLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    fontWeight: '600',
    letterSpacing: 1,
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 10,
  },
  matchCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  matchCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  scoreSection: {
    gap: 6,
    flex: 1,
  },
  teamScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  teamColorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  teamNameMatch: {
    flex: 1,
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  teamNameMatchWinner: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
  teamScore: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
    width: 28,
    textAlign: 'right',
  },
  teamScoreWinner: {
    color: colors.textPrimary,
  },
  matchCardRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  resultBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  resultText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  deleteBtn: {
    padding: 4,
  },
  matchMeta: {
    flexDirection: 'row',
    gap: 14,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '500',
  },
  playersSection: {
    flexDirection: 'row',
    gap: 4,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
  },
  playersSectionLabel: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
  playersText: {
    fontSize: 11,
    color: colors.textSecondary,
    flex: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  startGameBtn: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 8,
  },
  startGameBtnText: {
    color: '#000',
    fontWeight: '700',
    fontSize: 14,
  },
});
