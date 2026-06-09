import { Text, View, TouchableOpacity, ActivityIndicator } from 'react-native';
import { statusStyle } from '../lib/format.js';

export function StatusBadge({ status }) {
  if (!status) return null;
  const s = statusStyle(status);
  return (
    <View className={`self-start rounded-full px-3 py-1 ${s.box}`}>
      <Text className={`text-xs font-semibold ${s.text}`}>{status}</Text>
    </View>
  );
}

export function Button({ title, onPress, variant = 'primary', loading, disabled }) {
  const base = 'flex-row items-center justify-center rounded-xl px-5 py-4';
  const styles = {
    primary: 'bg-brand-600',
    danger: 'bg-red-600',
    ghost: 'bg-slate-800 border border-slate-700',
  };
  const textStyles = {
    primary: 'text-white',
    danger: 'text-white',
    ghost: 'text-slate-200',
  };
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={disabled || loading}
      className={`${base} ${styles[variant]} ${disabled || loading ? 'opacity-50' : ''}`}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'ghost' ? '#cbd5e1' : '#fff'} />
      ) : (
        <Text className={`text-base font-semibold ${textStyles[variant]}`}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

export function Card({ children, className = '' }) {
  return (
    <View className={`rounded-2xl border border-slate-800 bg-slate-800/60 p-5 ${className}`}>
      {children}
    </View>
  );
}

export function FullScreenLoader() {
  return (
    <View className="flex-1 items-center justify-center bg-slate-900">
      <ActivityIndicator size="large" color="#60a5fa" />
    </View>
  );
}

export function Notice({ message, type = 'error' }) {
  if (!message) return null;
  const styles =
    type === 'success'
      ? 'bg-emerald-500/15 border-emerald-500/40'
      : type === 'info'
        ? 'bg-blue-500/15 border-blue-500/40'
        : 'bg-red-500/15 border-red-500/40';
  const text =
    type === 'success' ? 'text-emerald-300' : type === 'info' ? 'text-blue-300' : 'text-red-300';
  return (
    <View className={`rounded-xl border px-4 py-3 ${styles}`}>
      <Text className={`text-sm ${text}`}>{message}</Text>
    </View>
  );
}
