import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { DataProvider, useData } from './src/store';
import { colors, shadow } from './src/theme';
import { thisMonthKey } from './src/utils';
import HomeScreen from './src/screens/HomeScreen';
import EntryScreen from './src/screens/EntryScreen';
import ReportScreen from './src/screens/ReportScreen';
import SettingsScreen from './src/screens/SettingsScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <DataProvider>
        <Root />
      </DataProvider>
    </SafeAreaProvider>
  );
}

function Root() {
  const { data } = useData();
  const [tab, setTab] = useState('home');
  const [month, setMonth] = useState(thisMonthKey());
  const [entryKind, setEntryKind] = useState(null); // null = entry page closed
  const [editTx, setEditTx] = useState(null); // transaction being edited
  const [showSettings, setShowSettings] = useState(false);
  const closeEntry = useCallback(() => {
    setEntryKind(null);
    setEditTx(null);
  }, []);
  const closeSettings = useCallback(() => setShowSettings(false), []);

  if (!data) {
    return (
      <View style={[styles.fill, styles.center]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (entryKind || editTx) {
    return (
      <>
        <StatusBar style="dark" />
        <EntryScreen
          key={editTx?.id ?? 'new'}
          initialKind={entryKind ?? 'expense'}
          editTx={editTx}
          onClose={closeEntry}
        />
      </>
    );
  }

  if (showSettings) {
    return (
      <>
        <StatusBar style="dark" />
        <SettingsScreen onClose={closeSettings} />
      </>
    );
  }

  return (
    <View style={styles.fill}>
      <StatusBar style={tab === 'home' ? 'light' : 'dark'} />
      {tab === 'home' ? (
        <HomeScreen
          month={month}
          setMonth={setMonth}
          onAdd={setEntryKind}
          onEdit={setEditTx}
          onSettings={() => setShowSettings(true)}
        />
      ) : (
        <ReportScreen month={month} setMonth={setMonth} />
      )}
      <TabBar tab={tab} setTab={setTab} onAdd={() => setEntryKind('expense')} />
    </View>
  );
}

function TabBar({ tab, setTab, onAdd }) {
  const insets = useSafeAreaInsets();
  const item = (key, icon, label) => {
    const active = tab === key;
    return (
      <Pressable onPress={() => setTab(key)} style={styles.tab}>
        <Ionicons name={active ? icon : `${icon}-outline`} size={22} color={active ? colors.primary : colors.muted} />
        <Text style={[styles.tabText, active && { color: colors.primary }]}>{label}</Text>
      </Pressable>
    );
  };
  return (
    <View style={[styles.tabBar, { paddingBottom: insets.bottom + 6 }]}>
      {item('home', 'home', 'হোম')}
      <View style={styles.tab}>
        <Pressable onPress={onAdd} style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.95 }] }]}>
          <Ionicons name="add" size={32} color="#fff" />
        </Pressable>
      </View>
      {item('report', 'pie-chart', 'রিপোর্ট')}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  tabBar: {
    flexDirection: 'row', backgroundColor: colors.card, paddingTop: 8,
    borderTopLeftRadius: 22, borderTopRightRadius: 22, ...shadow,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontSize: 11, color: colors.muted, marginTop: 2, fontWeight: '600' },
  fab: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary, marginTop: -30,
    alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: colors.bg,
    boxShadow: '0px 6px 16px rgba(79, 70, 229, 0.35)',
  },
});
