import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, ActivityIndicator, View } from 'react-native';
import { useAuth } from '../context/AuthContext';

import LoginScreen        from '../screens/LoginScreen';
import DashboardScreen    from '../screens/DashboardScreen';
import ProfileScreen      from '../screens/ProfileScreen';
import AttendanceScreen   from '../screens/AttendanceScreen';
import ScanQRScreen       from '../screens/ScanQRScreen';
import MarksScreen        from '../screens/MarksScreen';
import NotificationsScreen from '../screens/NotificationsScreen';

const Stack = createStackNavigator();
const Tab   = createBottomTabNavigator();

const ROLE_COLOR = {
  ADMIN:'#7c3aed', HOD:'#06b6d4', FACULTY:'#10b981', STUDENT:'#ec4899'
};

function StudentTabs({ user }) {
  const c = ROLE_COLOR[user?.role] || '#7c3aed';
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor:'#0d0d26', borderTopColor:'rgba(255,255,255,0.07)', paddingBottom:6, paddingTop:6, height:62 },
        tabBarActiveTintColor: c,
        tabBarInactiveTintColor: 'rgba(255,255,255,0.25)',
        tabBarLabelStyle: { fontSize:10, fontWeight:'700', marginTop:2 },
      }}>
      <Tab.Screen name="Dashboard" component={DashboardScreen}
        options={{ tabBarLabel:'Home', tabBarIcon:({color})=><Text style={{fontSize:20,color}}>🏠</Text> }}
      />
      {user?.role === 'STUDENT' && (
        <Tab.Screen name="Attendance" component={AttendanceScreen}
          options={{ tabBarLabel:'Attendance', tabBarIcon:({color})=><Text style={{fontSize:20,color}}>✅</Text> }}
        />
      )}
      {user?.role === 'STUDENT' && (
        <Tab.Screen name="ScanQR" component={ScanQRScreen}
          options={{ tabBarLabel:'Scan QR', tabBarIcon:({color})=><Text style={{fontSize:20,color}}>📱</Text> }}
        />
      )}
      {(user?.role === 'FACULTY' || user?.role === 'HOD') && (
        <Tab.Screen name="Attendance" component={AttendanceScreen}
          options={{ tabBarLabel:'Attendance', tabBarIcon:({color})=><Text style={{fontSize:20,color}}>✅</Text> }}
        />
      )}
      <Tab.Screen name="Marks" component={MarksScreen}
        options={{ tabBarLabel:'Marks', tabBarIcon:({color})=><Text style={{fontSize:20,color}}>📝</Text> }}
      />
      <Tab.Screen name="Notifications" component={NotificationsScreen}
        options={{ tabBarLabel:'Alerts', tabBarIcon:({color})=><Text style={{fontSize:20,color}}>🔔</Text> }}
      />
      <Tab.Screen name="Profile" component={ProfileScreen}
        options={{ tabBarLabel:'Profile', tabBarIcon:({color})=><Text style={{fontSize:20,color}}>👤</Text> }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) return (
    <View style={{ flex:1, backgroundColor:'#080818', alignItems:'center', justifyContent:'center' }}>
      <ActivityIndicator size="large" color="#7c3aed" />
    </View>
  );

  return (
    <NavigationContainer
      theme={{
        dark: true,
        colors: {
          primary:'#7c3aed', background:'#080818', card:'#0d0d26',
          text:'#f0f4ff', border:'rgba(255,255,255,0.08)', notification:'#7c3aed',
        }
      }}>
      {!user ? (
        <Stack.Navigator screenOptions={{ headerShown:false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
        </Stack.Navigator>
      ) : (
        <StudentTabs user={user} />
      )}
    </NavigationContainer>
  );
}
