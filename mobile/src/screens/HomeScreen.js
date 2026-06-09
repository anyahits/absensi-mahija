import { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, RefreshControl } from 'react-native';
import { useAuth } from '../context/AuthContext.js';
import { api } from '../lib/api.js';
import { getCurrentPosition } from '../lib/location.js';
import { Button, Card, StatusBadge, Notice, FullScreenLoader } from '../components/ui.js';
import { fmtTime, fmtDate, fmtDuration } from '../lib/format.js';

export default function HomeScreen() {
  const { user } = useAuth();
  const [today, setToday] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [action, setAction] = useState(null); // 'in' | 'out' | null
  const [notice, setNotice] = useState(null); // { message, type }

  const load = useCallback(async () => {
    try {
      const data = await api.get('/employee/attendance/today');
      setToday(data.attendance);
    } catch (err) {
      setNotice({ message: err.message, type: 'error' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const doAttendance = async (kind) => {
    setAction(kind);
    setNotice(null);
    try {
      const pos = await getCurrentPosition();
      const path = kind === 'in' ? '/employee/attendance/check-in' : '/employee/attendance/check-out';
      const data = await api.post(path, pos);
      setToday(data.attendance);
      setNotice({
        message: kind === 'in' ? 'Check-in berhasil!' : 'Check-out berhasil!',
        type: 'success',
      });
    } catch (err) {
      setNotice({ message: err.message, type: 'error' });
    } finally {
      setAction(null);
    }
  };

  if (loading) return <FullScreenLoader />;

  const hasCheckedIn = !!today?.check_in_time;
  const hasCheckedOut = !!today?.check_out_time;

  return (
    <ScrollView
      className="flex-1 bg-slate-900"
      contentContainerStyle={{ padding: 16 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#60a5fa" />
      }
    >
      {/* Greeting */}
      <View className="mb-5">
        <Text className="text-sm text-slate-400">{fmtDate(new Date().toISOString())}</Text>
        <Text className="text-2xl font-bold text-slate-100">Halo, {user?.name?.split(' ')[0]} 👋</Text>
      </View>

      {/* Status card */}
      <Card className="mb-5">
        <View className="mb-4 flex-row items-center justify-between">
          <Text className="text-base font-semibold text-slate-200">Status Hari Ini</Text>
          {today ? <StatusBadge status={today.status} /> : (
            <View className="self-start rounded-full bg-slate-700 px-3 py-1">
              <Text className="text-xs font-semibold text-slate-300">Belum Absen</Text>
            </View>
          )}
        </View>

        <View className="flex-row">
          <View className="flex-1 items-center border-r border-slate-700">
            <Text className="text-xs text-slate-400">Check-in</Text>
            <Text className="mt-1 text-xl font-bold text-slate-100">{fmtTime(today?.check_in_time)}</Text>
          </View>
          <View className="flex-1 items-center">
            <Text className="text-xs text-slate-400">Check-out</Text>
            <Text className="mt-1 text-xl font-bold text-slate-100">{fmtTime(today?.check_out_time)}</Text>
          </View>
        </View>

        {hasCheckedIn && (
          <View className="mt-4 border-t border-slate-700 pt-3">
            <Text className="text-center text-xs text-slate-400">
              Durasi kerja: {fmtDuration(today?.work_duration_minutes)}
              {today?.check_in_distance_meter != null && `  ·  jarak ${today.check_in_distance_meter}m`}
            </Text>
          </View>
        )}
      </Card>

      {notice && (
        <View className="mb-5">
          <Notice message={notice.message} type={notice.type} />
        </View>
      )}

      {/* Action */}
      {!hasCheckedIn && (
        <Button title="📍 Check-in Sekarang" onPress={() => doAttendance('in')} loading={action === 'in'} />
      )}
      {hasCheckedIn && !hasCheckedOut && (
        <Button title="🏃 Check-out Sekarang" variant="danger" onPress={() => doAttendance('out')} loading={action === 'out'} />
      )}
      {hasCheckedIn && hasCheckedOut && (
        <Card>
          <Text className="text-center text-slate-300">
            ✅ Anda sudah menyelesaikan absensi hari ini. Sampai jumpa besok!
          </Text>
        </Card>
      )}

      <Text className="mt-4 text-center text-xs text-slate-500">
        Lokasi Anda divalidasi oleh server saat absensi. Pastikan GPS aktif & akurat.
      </Text>
    </ScrollView>
  );
}
