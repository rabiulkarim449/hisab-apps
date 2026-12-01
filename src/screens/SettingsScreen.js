import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useData } from '../store';
import { colors } from '../theme';
import { notify } from '../utils';
import { exportBackup, pickBackup } from '../backup';
import { Card } from '../components';

export default function SettingsScreen({ onClose }) {
  const insets = useSafeAreaInsets();
  const { data, importData } = useData();
  const [busy, setBusy] = useState(null); // 'export' | 'import' | null

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  const doExport = async () => {
    setBusy('export');
    try {
      await exportBackup(data);
    } catch (e) {
      notify('Backup হয়নি', String(e?.message ?? e));
    } finally {
      setBusy(null);
    }
  };

  const doImport = async () => {
    setBusy('import');
    try {
      const incoming = await pickBackup();
      if (!incoming) return;
      const added = importData(incoming);
      notify(
        'Backup ফেরত আনা হয়েছে ✓',
        added > 0
          ? `${added}টা নতুন এন্ট্রি যোগ হয়েছে।`
          : 'নতুন কিছু পাওয়া যায়নি — সব এন্ট্রি আগে থেকেই আছে।',
      );
    } catch (e) {
      notify('ফেরত আনা যায়নি', String(e?.message ?? e));
    } finally {
      setBusy(null);
    }
  };

  const income = data.transactions.filter((t) => t.kind === 'income').length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={onClose} hitSlop={12} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>ব্যাকআপ ও সেটিংস</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: insets.bottom + 30 }}>
        <Card style={styles.stats}>
          <Stat value={data.transactions.length} label="মোট এন্ট্রি" />
          <Stat value={data.transactions.length - income} label="খরচ" />
          <Stat value={income} label="আয়" />
          <Stat value={data.categories.length} label="ধরন" />
        </Card>

        <Card>
          <View style={styles.rowHead}>
            <View style={[styles.bigIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="cloud-download-outline" size={24} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Backup নিন (JSON)</Text>
              <Text style={styles.text}>
                সব হিসাব একটা .json ফাইলে সেভ হবে। ফাইলটা Google Drive, WhatsApp বা Files-এ রেখে দিন।
              </Text>
            </View>
          </View>
          <Btn label="Backup ফাইল নিন" icon="download" onPress={doExport} loading={busy === 'export'} />
        </Card>

        <Card>
          <View style={styles.rowHead}>
            <View style={[styles.bigIcon, { backgroundColor: colors.incomeSoft }]}>
              <Ionicons name="cloud-upload-outline" size={24} color={colors.income} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Backup থেকে ফেরত আনুন</Text>
              <Text style={styles.text}>
                আগের backup ফাইল বাছাই করুন। এখনকার কোনো হিসাব মুছবে না — শুধু যা নেই তা যোগ হবে।
              </Text>
            </View>
          </View>
          <Btn
            label="Backup ফাইল বাছাই করুন"
            icon="folder-open"
            onPress={doImport}
            loading={busy === 'import'}
            color={colors.income}
          />
        </Card>

        <View style={styles.tip}>
          <Ionicons name="information-circle" size={18} color={colors.primary} />
          <Text style={styles.tipText}>
            App আপডেট করলে হিসাব মুছে যায় না। কিন্তু app uninstall করলে বা phone বদলালে মুছে যাবে — তাই মাঝে মাঝে
            backup নিয়ে রাখুন।
          </Text>
        </View>

        <Text style={styles.version}>হিসাব খাতা · v{Constants.expoConfig?.version ?? '1.0.0'}</Text>
      </ScrollView>
    </View>
  );
}

function Stat({ value, label }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Btn({ label, icon, onPress, loading, color = colors.primary }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={({ pressed }) => [styles.btn, { backgroundColor: color, opacity: pressed || loading ? 0.75 : 1 }]}
    >
      {loading ? <ActivityIndicator color="#fff" /> : <Ionicons name={icon} size={18} color="#fff" />}
      <Text style={styles.btnText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 12, paddingBottom: 8,
  },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: colors.text },

  stats: { flexDirection: 'row', paddingVertical: 18 },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: 12, color: colors.sub, marginTop: 2 },

  rowHead: { flexDirection: 'row', gap: 14, marginBottom: 14 },
  bigIcon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  text: { fontSize: 13, color: colors.sub, marginTop: 4, lineHeight: 20 },

  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 13, borderRadius: 14,
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  tip: {
    flexDirection: 'row', gap: 10, backgroundColor: colors.primarySoft, padding: 14, borderRadius: 16,
  },
  tipText: { flex: 1, fontSize: 13, color: colors.primaryDark, lineHeight: 20 },
  version: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 6 },
});
