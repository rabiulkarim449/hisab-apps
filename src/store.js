import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { palette } from './theme';
import { uid } from './utils';

/*
  All app data lives in ONE JSON object saved on the phone (AsyncStorage):

  {
    categories: [{ id, name, kind: 'expense' | 'income', icon, color, items: ['মাছ', 'চাল', ...] }],
    transactions: [{ id, kind, categoryId, items: ['salt', 'rice'], amount: 1520, date: '2026-11-25', createdAt }]
  }
*/
const STORAGE_KEY = 'hisab.data.v1';

const cat = (id, name, kind, icon, color, items = []) => ({ id, name, kind, icon, color, items });

export const DEFAULT_DATA = {
  categories: [
    cat('bazar', 'বাজার', 'expense', 'cart', '#F59E0B',
      ['মাছ', 'মাংস', 'চাল', 'ডাল', 'তেল', 'পটল', 'আলু', 'পেঁয়াজ', 'ডিম', 'সবজি']),
    cat('family', 'পরিবার', 'expense', 'people', '#3B82F6', ['বাবা-মা', 'বাচ্চা']),
    cat('personal', 'ব্যক্তিগত', 'expense', 'person', '#8B5CF6', ['মোবাইল রিচার্জ', 'নাস্তা', 'কাপড়']),
    cat('wife', 'স্ত্রী', 'expense', 'heart', '#EC4899', ['হাত খরচ', 'কসমেটিকস']),
    cat('transport', 'যাতায়াত', 'expense', 'bus', '#06B6D4', ['রিকশা', 'বাস', 'সিএনজি']),
    cat('bills', 'বিল', 'expense', 'flash', '#EF4444', ['বিদ্যুৎ', 'গ্যাস', 'পানি', 'ইন্টারনেট', 'বাসা ভাড়া']),
    cat('health', 'চিকিৎসা', 'expense', 'medkit', '#10B981', ['ওষুধ', 'ডাক্তার']),
    cat('salary', 'বেতন', 'income', 'briefcase', '#16A34A'),
    cat('business', 'ব্যবসা', 'income', 'storefront', '#0EA5E9'),
    cat('other-income', 'অন্যান্য আয়', 'income', 'wallet', '#84CC16'),
  ],
  transactions: [],
};

const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

// Merge a backup into existing data. Nothing existing is deleted; entries that are
// already present (same id) are skipped, so importing the same file twice is safe.
export function mergeData(d, incoming) {
  const categories = d.categories.map((c) => ({ ...c, items: [...c.items] }));
  const idMap = {};
  for (const ic of incoming.categories) {
    if (!ic?.id || !ic?.name) continue;
    const match =
      categories.find((c) => c.id === ic.id) ||
      categories.find((c) => c.kind === ic.kind && sameName(c.name, ic.name));
    if (match) {
      idMap[ic.id] = match.id;
      for (const it of ic.items || []) {
        if (!match.items.some((x) => sameName(x, it))) match.items.push(it);
      }
    } else {
      idMap[ic.id] = ic.id;
      categories.push({
        icon: ic.kind === 'income' ? 'cash' : 'pricetag',
        color: palette[categories.length % palette.length],
        ...ic,
        items: Array.isArray(ic.items) ? ic.items : [],
      });
    }
  }

  const have = new Set(d.transactions.map((t) => t.id));
  const fresh = [];
  for (const t of incoming.transactions) {
    if (!t?.id || have.has(t.id) || !(Number(t.amount) > 0) || !t.date) continue;
    have.add(t.id);
    fresh.push({
      ...t,
      amount: Number(t.amount),
      items: Array.isArray(t.items) ? t.items : [],
      categoryId: idMap[t.categoryId] ?? t.categoryId,
      createdAt: t.createdAt ?? 0,
    });
  }
  return {
    data: { ...d, categories, transactions: [...d.transactions, ...fresh] },
    added: fresh.length,
  };
}

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [data, setData] = useState(null);
  const loaded = useRef(false);
  const dataRef = useRef(null);
  dataRef.current = data;

  useEffect(() => {
    (async () => {
      let d = DEFAULT_DATA;
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) d = { ...DEFAULT_DATA, ...JSON.parse(raw) };
      } catch (e) {
        console.warn('Could not read saved data', e);
      }
      loaded.current = true;
      setData(d);
    })();
  }, []);

  // Save to the phone whenever data changes.
  useEffect(() => {
    if (!loaded.current || !data) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch((e) =>
      console.warn('Could not save data', e),
    );
  }, [data]);

  const addCategory = useCallback((kind, name) => {
    const id = uid();
    setData((d) => {
      const existing = d.categories.find((c) => c.kind === kind && sameName(c.name, name));
      if (existing) return d;
      const color = palette[d.categories.length % palette.length];
      const icon = kind === 'income' ? 'cash' : 'pricetag';
      return { ...d, categories: [...d.categories, cat(id, name.trim(), kind, icon, color)] };
    });
    return id;
  }, []);

  const addItem = useCallback((categoryId, name) => {
    setData((d) => ({
      ...d,
      categories: d.categories.map((c) =>
        c.id === categoryId && !c.items.some((i) => sameName(i, name))
          ? { ...c, items: [...c.items, name.trim()] }
          : c,
      ),
    }));
  }, []);

  const addTransactions = useCallback((list) => {
    const now = Date.now();
    setData((d) => ({
      ...d,
      transactions: [
        ...d.transactions,
        ...list.map((t, i) => ({ ...t, id: uid(), createdAt: now + i })),
      ],
    }));
  }, []);

  const updateTransaction = useCallback((id, patch) => {
    setData((d) => ({
      ...d,
      transactions: d.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const deleteTransaction = useCallback((id) => {
    setData((d) => ({ ...d, transactions: d.transactions.filter((t) => t.id !== id) }));
  }, []);

  // Merge a backup into the current data; returns how many entries were added.
  const importData = useCallback((incoming) => {
    const { data: merged, added } = mergeData(dataRef.current, incoming);
    dataRef.current = merged;
    setData(merged);
    return added;
  }, []);

  const value = useMemo(
    () => ({ data, addCategory, addItem, addTransactions, updateTransaction, deleteTransaction, importData }),
    [data, addCategory, addItem, addTransactions, updateTransaction, deleteTransaction, importData],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => useContext(DataContext);

// Quick lookup: categoryId -> category
export function useCategoryMap() {
  const { data } = useData();
  return useMemo(
    () => Object.fromEntries(data.categories.map((c) => [c.id, c])),
    [data.categories],
  );
}
