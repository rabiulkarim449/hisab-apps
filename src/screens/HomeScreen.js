import { useMemo } from 'react';
import { Alert, Platform, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useCategoryMap, useData } from '../store';
import { colors, shadow } from '../theme';
import { dayLabel, money, monthLabel, shiftMonth, totals, txTitle } from '../utils';
import { EmptyState, Switcher, TxRow } from '../components';

export default function HomeScreen({ month, setMonth, onAdd, onEdit, onSettings }) {
  const insets = useSafeAreaInsets();
  const { data, deleteTransaction } = useData();
  const catMap = useCategoryMap();

  const monthTx = useMemo(
    () =>
      data.transactions
        .filter((t) => t.date.startsWith(month))
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
    [data.transactions, month],
  );

  const sections = useMemo(() => {
    const byDay = [];
    for (const t of monthTx) {
      const last = byDay[byDay.length - 1];
      if (last && last.date === t.date) last.data.push(t);
      else byDay.push({ date: t.date, data: [t] });
    }
    return byDay.map((s) => ({ ...s, ...totals(s.data) }));
  }, [monthTx]);

  const m = totals(monthTx);
  const allTime = totals(data.transactions);

  const confirmDelete = (tx) => {
    const msg = `${txTitle(tx, catMap[tx.categoryId])} — ${money(tx.amount)}`;
    if (Platform.OS === 'web') {
      // Alert buttons don't work in the browser.
      if (window.confirm(`মুছে ফেলবেন?\n${msg}`)) deleteTransaction(tx.id);
      return;
    }
    Alert.alert('মুছে ফেলবেন?', msg, [
      { text: 'না', style: 'cancel' },
      { text: 'মুছুন', style: 'destructive', onPress: () => deleteTransaction(tx.id) },
    ]);
  };

  const header = (
    <View>
      <View style={[styles.hero, { paddingTop: insets.top + 14 }]}>
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.hello}>হিসাব খাতা</Text>
            <Text style={styles.helloSub}>আপনার দৈনন্দিন আয়-ব্যয়</Text>
          </View>
          <Pressable onPress={onSettings} hitSlop={10} style={styles.gear}>
            <Ionicons name="settings-outline" size={20} color="#fff" />
          </Pressable>
        </View>

        <Switcher
          light
          label={monthLabel(month)}
          onPrev={() => setMonth(shiftMonth(month, -1))}
          onNext={() => setMonth(shiftMonth(month, 1))}
        />

        <Text style={styles.balanceLabel}>এই মাসের ব্যালেন্স</Text>
        <Text style={[styles.balance, m.balance < 0 && styles.negative]}>{money(m.balance)}</Text>

        <View style={styles.walletPill}>
          <Ionicons name="wallet" size={13} color="#fff" />
          <Text style={styles.walletText}>
            সব মিলিয়ে জমা{' '}
            <Text style={allTime.balance < 0 && styles.negative}>{money(allTime.balance)}</Text>
          </Text>
        </View>

        <View style={styles.heroStats}>
          <Stat icon="arrow-down" label="আয়" value={m.income} color="#4ADE80" />
          <View style={styles.divider} />
          <Stat icon="arrow-up" label="খরচ" value={m.expense} color="#FCA5A5" />
        </View>
      </View>

      <View style={styles.quickRow}>
        <QuickButton
          label="খরচ লিখুন"
          icon="remove-circle"
          color={colors.expense}
          bg={colors.expenseSoft}
          onPress={() => onAdd('expense')}
        />
        <QuickButton
          label="আয় লিখুন"
          icon="add-circle"
          color={colors.income}
          bg={colors.incomeSoft}
          onPress={() => onAdd('income')}
        />
      </View>

      <Text style={styles.sectionTitle}>লেনদেন</Text>
    </View>
  );

  return (
    <SectionList
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingBottom: 24 }}
      sections={sections}
      keyExtractor={(t) => t.id}
      ListHeaderComponent={header}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => (
        <View style={styles.dayHeader}>
          <Text style={styles.dayLabel}>{dayLabel(section.date)}</Text>
          {section.expense > 0 && (
            <Text style={styles.dayTotal}>খরচ {money(section.expense)}</Text>
          )}
        </View>
      )}
      renderItem={({ item, index, section }) => (
        <View
          style={[
            styles.rowWrap,
            index === 0 && styles.rowFirst,
            index === section.data.length - 1 && styles.rowLast,
          ]}
        >
          <TxRow
            tx={item}
            cat={catMap[item.categoryId]}
            onPress={() => onEdit(item)}
            onLongPress={() => confirmDelete(item)}
          />
        </View>
      )}
      ListEmptyComponent={
        <EmptyState
          title="এই মাসে কোনো হিসাব নেই"
          text={'নিচের + বাটনে চাপ দিয়ে প্রথম খরচ বা আয় লিখে ফেলুন।\nকোনো লেনদেন ঠিক করতে বা মুছতে সেটার উপর চাপ দিন।'}
        />
      }
    />
  );
}

function Stat({ icon, label, value, color }) {
  return (
    <View style={styles.stat}>
      <View style={[styles.statIcon, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
        <Ionicons name={icon} size={14} color={color} />
      </View>
      <View>
        <Text style={styles.statLabel}>{label}</Text>
        <Text style={styles.statValue}>{money(value)}</Text>
      </View>
    </View>
  );
}

function QuickButton({ label, icon, color, bg, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.quick, { opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={[styles.quickIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.quickText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingBottom: 56,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  hello: { color: '#fff', fontSize: 22, fontWeight: '800' },
  helloSub: { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginTop: 2 },
  gear: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center', justifyContent: 'center',
  },
  walletPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', marginTop: 8,
    backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20,
  },
  walletText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  balanceLabel: { color: 'rgba(255,255,255,0.75)', textAlign: 'center', marginTop: 12, fontSize: 13 },
  negative: { color: '#FF8A8A' },
  balance: { color: '#fff', textAlign: 'center', fontSize: 38, fontWeight: '800', marginTop: 2 },
  heroStats: {
    flexDirection: 'row', marginTop: 18, backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16, paddingVertical: 12,
  },
  divider: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)' },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  statIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  statLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 12 },
  statValue: { color: '#fff', fontSize: 16, fontWeight: '700' },

  quickRow: { flexDirection: 'row', gap: 12, marginHorizontal: 20, marginTop: -34 },
  quick: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.card, borderRadius: 18, padding: 14, ...shadow,
  },
  quickIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  quickText: { fontSize: 15, fontWeight: '700', color: colors.text },

  sectionTitle: { fontSize: 18, fontWeight: '800', color: colors.text, marginHorizontal: 20, marginTop: 24 },
  dayHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginHorizontal: 22, marginTop: 16, marginBottom: 8,
  },
  dayLabel: { fontSize: 13, fontWeight: '700', color: colors.sub },
  dayTotal: { fontSize: 12, color: colors.sub },
  rowWrap: { backgroundColor: colors.card, marginHorizontal: 16, paddingHorizontal: 14 },
  rowFirst: { borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingTop: 4 },
  rowLast: { borderBottomLeftRadius: 18, borderBottomRightRadius: 18, paddingBottom: 4 },
});
