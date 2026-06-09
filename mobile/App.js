import './global.css';
import { StatusBar } from 'expo-status-bar';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AuthProvider, useAuth } from './src/context/AuthContext.js';
import { FullScreenLoader } from './src/components/ui.js';
import LoginScreen from './src/screens/LoginScreen.js';
import HomeScreen from './src/screens/HomeScreen.js';
import HistoryScreen from './src/screens/HistoryScreen.js';
import ProfileScreen from './src/screens/ProfileScreen.js';

const Tab = createBottomTabNavigator();

// Dark navigation theme matching the slate-900 palette.
const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#0f172a', // slate-900
    card: '#0f172a',
    text: '#f1f5f9', // slate-100
    border: '#1e293b', // slate-800
    primary: '#3b82f6', // brand
  },
};

const ICONS = {
  Beranda: '🏠',
  Riwayat: '📅',
  Profil: '👤',
};

function TabIcon({ name, focused }) {
  return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{ICONS[name]}</Text>;
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: '#0f172a' },
        headerTintColor: '#f1f5f9',
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
        sceneContainerStyle: { backgroundColor: '#0f172a' },
        tabBarStyle: { backgroundColor: '#0f172a', borderTopColor: '#1e293b' },
        tabBarActiveTintColor: '#60a5fa',
        tabBarInactiveTintColor: '#64748b',
        tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} />,
      })}
    >
      <Tab.Screen name="Beranda" component={HomeScreen} options={{ title: 'Absensi Mahija' }} />
      <Tab.Screen name="Riwayat" component={HistoryScreen} options={{ title: 'Riwayat Absensi' }} />
      <Tab.Screen name="Profil" component={ProfileScreen} options={{ title: 'Profil Saya' }} />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  return (
    <NavigationContainer theme={navTheme}>
      {user ? <MainTabs /> : <LoginScreen />}
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
