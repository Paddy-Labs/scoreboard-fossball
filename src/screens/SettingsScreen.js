import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Switch,
  TextInput,
  FlatList,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { colors } from '../theme/colors';
import {
  getSettings,
  saveSettings,
  getPlayers,
  deletePlayer,
  clearAllData,
} from '../storage/storage';

const AVATAR_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
  '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
  '#BB8FCE', '#85C1E9', '#39D98A', '#FF9500',
];

const Avatar = ({ player, size = 36 }) => {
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

const SettingRow = ({ icon, label, right, onPress, destructive }) => (
  <TouchableOpacity
    style={styles.settingRow}
    onPress={onPress}
    disabled={!onPress}
    activeOpacity={onPress ? 0.7 : 1}
  >
    <View style={styles.settingRowLeft}>
      <View style={[styles.settingIcon, destructive && styles.settingIconDestructive]}>
        <Ionicons name={icon} size={18} color={destructive ? colors.danger : colors.accent} />
      </View>
      <Text style={[styles.settingLabel, destructive && { color: colors.danger }]}>{label}</Text>
    </View>
    {right}
  </TouchableOpacity>
);

export default function SettingsScreen({ navigation }) {
  const [settings, setSettings] = useState({ maxScore: 10 });
  const [players, setPlayers] = useState([]);
  const [maxScoreInput, setMaxScoreInput] = useState('10');
  const [editingScore, setEditingScore] = useState(false);

  const load = useCallback(async () => {
    const s = await getSettings();
    const p = await getPlayers();
    setSettings(s);
    setMaxScoreInput(String(s.maxScore));
    setPlayers(p);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleSaveMaxScore = async () => {
    const val = parseInt(maxScoreInput, 10);
    if (!val || val < 1 || val > 99) {
      Alert.alert('Inválido', 'Introduz um valor entre 1 e 99');
      return;
    }
    const updated = { ...settings, maxScore: val };
    await saveSettings(updated);
    setSettings(updated);
    setEditingScore(false);
  };

  const handleDeletePlayer = async (player) => {
    Alert.alert(
      `Eliminar ${player.name}?`,
      'O histórico ELO deste jogador será perdido.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await deletePlayer(player.id);
            load();
          },
        },
      ]
    );
  };

  const handleClearData = () => {
    Alert.alert(
      'Apagar todos os dados?',
      'Todos os jogadores, partidas e rankings serão eliminados permanentemente.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar Tudo',
          style: 'destructive',
          onPress: async () => {
            await clearAllData();
            load();
            Alert.alert('Feito', 'Todos os dados foram apagados.');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.appName}>KINETIC STADIUM</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.screenTitle}>DEFINIÇÕES</Text>

        {/* Game Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>JOGO</Text>
          <View style={styles.sectionCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingRowLeft}>
                <View style={styles.settingIcon}>
                  <Ionicons name="flag" size={18} color={colors.accent} />
                </View>
                <Text style={styles.settingLabel}>Pontuação Máxima</Text>
              </View>
              {editingScore ? (
                <View style={styles.scoreEditRow}>
                  <TextInput
                    style={styles.scoreInput}
                    value={maxScoreInput}
                    onChangeText={setMaxScoreInput}
                    keyboardType="number-pad"
                    autoFocus
                    selectTextOnFocus
                  />
                  <TouchableOpacity style={styles.saveScoreBtn} onPress={handleSaveMaxScore}>
                    <Ionicons name="checkmark" size={18} color="#000" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setEditingScore(false)}>
                    <Ionicons name="close" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.scoreValueBtn}
                  onPress={() => setEditingScore(true)}
                >
                  <Text style={styles.scoreValue}>{settings.maxScore}</Text>
                  <Ionicons name="pencil" size={14} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        {/* Players */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>JOGADORES ({players.length})</Text>
          <View style={styles.sectionCard}>
            {players.length === 0 ? (
              <View style={styles.emptyPlayers}>
                <Text style={styles.emptyPlayersText}>
                  Nenhum jogador criado ainda. Adiciona jogadores ao iniciar um jogo.
                </Text>
              </View>
            ) : (
              players.map((player, index) => (
                <View
                  key={player.id}
                  style={[
                    styles.playerRow,
                    index < players.length - 1 && styles.playerRowBorder,
                  ]}
                >
                  <Avatar player={player} size={36} />
                  <View style={styles.playerRowInfo}>
                    <Text style={styles.playerRowName}>{player.name}</Text>
                    <Text style={styles.playerRowElo}>ELO {player.elo} · {player.wins}V {player.losses}D</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.deletePlayerBtn}
                    onPress={() => handleDeletePlayer(player)}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </View>

        {/* Sobre */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SOBRE</Text>
          <View style={styles.sectionCard}>
            <View style={styles.aboutRow}>
              <Text style={styles.aboutLabel}>App</Text>
              <Text style={styles.aboutValue}>Kinetic Stadium</Text>
            </View>
            <View style={[styles.aboutRow, styles.aboutRowBorder]}>
              <Text style={styles.aboutLabel}>Versão</Text>
              <Text style={styles.aboutValue}>1.0.0</Text>
            </View>
            <View style={[styles.aboutRow, styles.aboutRowBorder]}>
              <Text style={styles.aboutLabel}>Sistema ELO</Text>
              <Text style={styles.aboutValue}>K=32, Base 1200</Text>
            </View>
            <View style={[styles.aboutRow, styles.aboutRowBorder]}>
              <Text style={styles.aboutLabel}>Desenvolvido por</Text>
              <Text style={styles.aboutValue}>Paddy Labs</Text>
            </View>
          </View>
        </View>

        {/* Danger Zone */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.danger }]}>ZONA DE PERIGO</Text>
          <View style={styles.sectionCard}>
            <SettingRow
              icon="trash"
              label="Apagar Todos os Dados"
              destructive
              onPress={handleClearData}
              right={<Ionicons name="chevron-forward" size={18} color={colors.danger} />}
            />
          </View>
        </View>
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
    paddingTop: 24,
    paddingBottom: 48,
    gap: 24,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.textPrimary,
    letterSpacing: 2,
    marginBottom: 4,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 2,
    paddingHorizontal: 4,
  },
  sectionCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  settingRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  settingIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.accentDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingIconDestructive: {
    backgroundColor: `${colors.danger}22`,
  },
  settingLabel: {
    fontSize: 15,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  scoreEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scoreInput: {
    width: 52,
    height: 36,
    backgroundColor: colors.surface,
    borderRadius: 8,
    textAlign: 'center',
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    borderWidth: 1,
    borderColor: colors.accent,
  },
  saveScoreBtn: {
    width: 36,
    height: 36,
    backgroundColor: colors.accent,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreValueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.surface,
    borderRadius: 8,
  },
  scoreValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  playerRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  playerRowInfo: {
    flex: 1,
  },
  playerRowName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  playerRowElo: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  deletePlayerBtn: {
    padding: 4,
  },
  emptyPlayers: {
    padding: 20,
  },
  emptyPlayersText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  aboutRowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  aboutLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  aboutValue: {
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#000',
    fontWeight: '800',
  },
});
