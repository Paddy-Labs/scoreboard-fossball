import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { colors } from '../theme/colors';
import { getPlayers } from '../storage/storage';
import { getEloRank } from '../utils/elo';

const Avatar = ({ player, size = 44 }) => {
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

const MedalIcon = ({ rank }) => {
  if (rank === 1) return <Text style={styles.medal}>🥇</Text>;
  if (rank === 2) return <Text style={styles.medal}>🥈</Text>;
  if (rank === 3) return <Text style={styles.medal}>🥉</Text>;
  return <Text style={styles.rankNumber}>{rank}</Text>;
};

const StatChip = ({ label, value, color }) => (
  <View style={[styles.statChip, { borderColor: color || colors.border }]}>
    <Text style={[styles.statChipValue, { color: color || colors.textPrimary }]}>{value}</Text>
    <Text style={styles.statChipLabel}>{label}</Text>
  </View>
);

const PlayerCard = ({ player, rank }) => {
  const eloRank = getEloRank(player.elo);
  const winRate =
    player.wins + player.losses + player.draws > 0
      ? Math.round((player.wins / (player.wins + player.losses + player.draws)) * 100)
      : 0;

  return (
    <View style={[styles.playerCard, rank === 1 && styles.playerCardFirst]}>
      {/* Rank */}
      <View style={styles.rankContainer}>
        <MedalIcon rank={rank} />
      </View>

      {/* Avatar */}
      <Avatar player={player} size={44} />

      {/* Info */}
      <View style={styles.playerInfo}>
        <View style={styles.playerNameRow}>
          <Text style={styles.playerName}>{player.name}</Text>
          <View style={[styles.rankBadge, { backgroundColor: `${eloRank.color}22`, borderColor: `${eloRank.color}44` }]}>
            <Text style={[styles.rankBadgeText, { color: eloRank.color }]}>{eloRank.label}</Text>
          </View>
        </View>
        <View style={styles.statsRow}>
          <StatChip label="ELO" value={player.elo} color={eloRank.color} />
          <StatChip label="V" value={player.wins} color={colors.accent} />
          <StatChip label="D" value={player.losses} color={colors.danger} />
          <StatChip label="Win%" value={`${winRate}%`} />
        </View>
      </View>
    </View>
  );
};

export default function LeaderboardScreen({ navigation }) {
  const [players, setPlayers] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [sortBy, setSortBy] = useState('elo'); // 'elo' | 'wins' | 'winRate'

  const load = useCallback(async () => {
    const data = await getPlayers();
    setPlayers(data);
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

  const sortedPlayers = [...players].sort((a, b) => {
    if (sortBy === 'elo') return b.elo - a.elo;
    if (sortBy === 'wins') return b.wins - a.wins;
    if (sortBy === 'winRate') {
      const aRate = a.wins + a.losses > 0 ? a.wins / (a.wins + a.losses) : 0;
      const bRate = b.wins + b.losses > 0 ? b.wins / (b.wins + b.losses) : 0;
      return bRate - aRate;
    }
    return 0;
  });

  const SortButton = ({ label, value }) => (
    <TouchableOpacity
      style={[styles.sortBtn, sortBy === value && styles.sortBtnActive]}
      onPress={() => setSortBy(value)}
    >
      <Text style={[styles.sortBtnText, sortBy === value && styles.sortBtnTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.appName}>KINETIC STADIUM</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
          <Ionicons name="settings-outline" size={24} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Title */}
      <View style={styles.titleSection}>
        <Text style={styles.screenTitle}>LEADERBOARD</Text>
        <Text style={styles.screenSubtitle}>{players.length} jogadores</Text>
      </View>

      {/* Sort Tabs */}
      <View style={styles.sortRow}>
        <SortButton label="ELO" value="elo" />
        <SortButton label="Vitórias" value="wins" />
        <SortButton label="Win Rate" value="winRate" />
      </View>

      <FlatList
        data={sortedPlayers}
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
        renderItem={({ item, index }) => <PlayerCard player={item} rank={index + 1} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="trophy-outline" size={64} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>Sem jogadores ainda</Text>
            <Text style={styles.emptySubtitle}>
              Adiciona jogadores ao iniciar um jogo para ver o ranking aqui.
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
  sortRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  sortBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: colors.cardBackground,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sortBtnActive: {
    backgroundColor: colors.accentDark,
    borderColor: colors.accent,
  },
  sortBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  sortBtnTextActive: {
    color: colors.accent,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 10,
  },
  playerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  playerCardFirst: {
    borderColor: '#FFD700',
    backgroundColor: '#1A1600',
  },
  rankContainer: {
    width: 32,
    alignItems: 'center',
  },
  medal: {
    fontSize: 22,
  },
  rankNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textMuted,
  },
  playerInfo: {
    flex: 1,
    gap: 8,
  },
  playerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  playerName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
  },
  rankBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  rankBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  statChip: {
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 44,
  },
  statChipValue: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  statChipLabel: {
    fontSize: 9,
    color: colors.textMuted,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#000',
    fontWeight: '800',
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
