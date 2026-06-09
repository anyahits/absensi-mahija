import { useState, useEffect } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useAuth } from '../context/AuthContext.js';
import { api } from '../lib/api.js';
import { Button, Card, Notice } from '../components/ui.js';
import { fmtShortDate } from '../lib/format.js';

function InfoRow({ label, value }) {
  return (
    <View className="flex-row justify-between border-b border-slate-700 py-3">
      <Text className="text-slate-400">{label}</Text>
      <Text className="font-medium text-slate-100">{value || '—'}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const { user, logout, setUser } = useAuth();
  const [profile, setProfile] = useState(user);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/employee/profile')
      .then((p) => {
        setProfile(p);
        setUser(p);
      })
      .catch((e) => setError(e.message));
  }, [setUser]);

  return (
    <ScrollView className="flex-1 bg-slate-900" contentContainerStyle={{ padding: 16 }}>
      <View className="mb-6 items-center">
        <View className="mb-3 h-20 w-20 items-center justify-center rounded-full bg-brand-600">
          <Text className="text-3xl font-bold text-white">{profile?.name?.[0]?.toUpperCase()}</Text>
        </View>
        <Text className="text-xl font-bold text-slate-100">{profile?.name}</Text>
        <Text className="text-slate-400">{profile?.email}</Text>
      </View>

      {!!error && (
        <View className="mb-4">
          <Notice message={error} />
        </View>
      )}

      <Card className="mb-6">
        <InfoRow label="Telepon" value={profile?.phone} />
        <InfoRow label="Role" value={profile?.role} />
        <InfoRow label="Status" value={profile?.status} />
        <InfoRow label="Bergabung" value={fmtShortDate(profile?.created_at)} />
      </Card>

      <Button title="Keluar" variant="ghost" onPress={logout} />
    </ScrollView>
  );
}
