import { useState } from 'react';
import { View, Text, TextInput, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useAuth } from '../context/AuthContext.js';
import { Button, Notice } from '../components/ui.js';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setError('');
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-slate-900"
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} className="px-6">
        <View className="mb-8 items-center">
          <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-brand-600">
            <Text className="text-2xl font-bold text-white">M</Text>
          </View>
          <Text className="text-2xl font-bold text-slate-100">Absensi Mahija</Text>
          <Text className="text-slate-400">Masuk untuk melakukan absensi</Text>
        </View>

        <View className="rounded-2xl border border-slate-800 bg-slate-800/60 p-6">
          <Text className="mb-1 text-sm font-medium text-slate-300">Email</Text>
          <TextInput
            className="mb-4 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-base text-slate-100"
            placeholder="nama@mahija.test"
            placeholderTextColor="#64748b"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Text className="mb-1 text-sm font-medium text-slate-300">Password</Text>
          <TextInput
            className="mb-4 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-base text-slate-100"
            placeholder="••••••••"
            placeholderTextColor="#64748b"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          {!!error && (
            <View className="mb-4">
              <Notice message={error} />
            </View>
          )}
          <Button title="Masuk" onPress={onSubmit} loading={busy} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
