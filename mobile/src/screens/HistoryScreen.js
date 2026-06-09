import { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, RefreshControl } from 'react-native';
import { api } from '../lib/api.js';
import { StatusBadge, FullScreenLoader, Notice } from '../components/ui.js';
import { fmtTime, fmtShortDate, fmtDuration } from '../lib/format.js';

function Row({ item }) {
  return (
    <View className="mb-3 rounded-2xl border border-slate-800 bg-slate-800/60 p-4">
      <View className="flex-row items-center justify-between">
        <Text className="font-semibold text-slate-100">{fmtShortDate(item.local_date)}</Text>
        <StatusBadge status={item.status} />
      </View>
      <View className="mt-3 flex-row">
        <View className="flex-1">
          <Text className="text-xs text-slate-400">Masuk</Text>
          <Text className="font-medium text-slate-200">{fmtTime(item.check_in_time)}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-xs text-slate-400">Pulang</Text>
          <Text className="font-medium text-slate-200">{fmtTime(item.check_out_time)}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-xs text-slate-400">Durasi</Text>
          <Text className="font-medium text-slate-200">{fmtDuration(item.work_duration_minutes)}</Text>
        </View>
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const [history, setHistory] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await api.get('/employee/attendance/history?limit=60');
      setHistory(data.history);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!history && !error) return <FullScreenLoader />;

  return (
    <View className="flex-1 bg-slate-900">
      <FlatList
        data={history || []}
        keyExtractor={(item) => item.attendance_id}
        renderItem={({ item }) => <Row item={item} />}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor="#60a5fa"
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
        ListHeaderComponent={
          error ? (
            <View className="mb-4">
              <Notice message={error} />
            </View>
          ) : null
        }
        ListEmptyComponent={
          !error ? (
            <View className="mt-20 items-center">
              <Text className="text-slate-500">Belum ada riwayat absensi.</Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}
