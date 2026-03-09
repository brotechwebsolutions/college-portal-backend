import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, ActivityIndicator
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const ROLE_THEME = {
  ADMIN:   { c:'#7c3aed', g:['#7c3aed','#4f46e5'],  label:'Administrator',     emoji:'🛡️' },
  HOD:     { c:'#06b6d4', g:['#06b6d4','#0891b2'],  label:'Head of Department', emoji:'🎓' },
  FACULTY: { c:'#10b981', g:['#10b981','#059669'],  label:'Faculty Member',     emoji:'👨‍🏫' },
  STUDENT: { c:'#ec4899', g:['#ec4899','#db2777'],  label:'Student',            emoji:'👨‍🎓' },
};

export default function DashboardScreen({ navigation }) {
  const { user } = useAuth();
  const theme = ROLE_THEME[user?.role] || ROLE_THEME.STUDENT;
  const [notifications, setNotifications] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [nRes, aRes] = await Promise.allSettled([
        api.get('/notifications'),
        api.get('/announcements/global'),
      ]);
      if (nRes.status === 'fulfilled') setNotifications(nRes.value.data.data?.slice(0,5) || []);
      if (aRes.status === 'fulfilled') setAnnouncements(aRes.value.data.data?.slice(0,3) || []);

      if (user?.role === 'ADMIN') {
        const dRes = await api.get('/admin/dashboard');
        setStats(dRes.data.data || {});
      }
    } catch (e) {}
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const onRefresh = () => { setRefreshing(true); load(); };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  if (loading) return (
    <View style={[s.container, {alignItems:'center', justifyContent:'center'}]}>
      <ActivityIndicator size="large" color={theme.c} />
    </View>
  );

  return (
    <ScrollView
      style={s.container}
      contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.c} />}
    >
      {/* Hero */}
      <LinearGradient colors={[`${theme.c}30`, `${theme.c}08`]} style={s.hero}>
        <View>
          <Text style={s.greeting}>Good {getGreeting()}, 👋</Text>
          <Text style={s.name}>{user?.name?.split(' ')[0] || 'User'}</Text>
          <View style={[s.roleBadge, {borderColor:`${theme.c}40`, backgroundColor:`${theme.c}15`}]}>
            <Text style={{ color:theme.c, fontSize:12, fontWeight:'800' }}>{theme.emoji} {theme.label}</Text>
          </View>
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity onPress={() => navigation.navigate('Notifications')}
            style={[s.notifBadge, {backgroundColor:theme.c}]}>
            <Text style={{ color:'#fff', fontWeight:'800', fontSize:13 }}>{unreadCount}</Text>
          </TouchableOpacity>
        )}
      </LinearGradient>

      {/* Admin Stats */}
      {user?.role === 'ADMIN' && Object.keys(stats).length > 0 && (
        <View style={s.statsGrid}>
          {[
            { l:'Students', v:stats.totalStudents, c:'#ec4899' },
            { l:'Faculty',  v:stats.totalFaculty,  c:'#10b981' },
            { l:'Depts',    v:stats.totalDepartments, c:'#06b6d4' },
            { l:'Subjects', v:stats.totalSubjects, c:'#f59e0b' },
          ].map(item => (
            <View key={item.l} style={[s.statCard, {borderColor:`${item.c}25`}]}>
              <Text style={[s.statNum, {color:item.c}]}>{item.v || 0}</Text>
              <Text style={s.statLabel}>{item.l}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Quick Actions */}
      <Text style={s.sectionTitle}>Quick Actions</Text>
      <View style={s.actionsGrid}>
        {getActions(user?.role).map(action => (
          <TouchableOpacity key={action.label} style={s.actionCard}
            onPress={() => navigation.navigate(action.screen)}>
            <LinearGradient colors={action.g} style={s.actionIcon}>
              <Text style={{ fontSize:22 }}>{action.emoji}</Text>
            </LinearGradient>
            <Text style={s.actionLabel}>{action.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Announcements */}
      {announcements.length > 0 && (
        <>
          <Text style={s.sectionTitle}>📢 Announcements</Text>
          {announcements.map(a => (
            <View key={a.id} style={s.announceCard}>
              <Text style={s.announceTitle}>{a.title}</Text>
              <Text style={s.announceContent} numberOfLines={2}>{a.content}</Text>
              <Text style={s.announceDate}>{a.createdAt ? new Date(a.createdAt).toLocaleDateString('en-IN') : ''}</Text>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  return 'Evening';
}

function getActions(role) {
  const all = {
    ADMIN: [
      { label:'Users',        screen:'Users',         emoji:'👥', g:['#7c3aed','#4f46e5'] },
      { label:'Departments',  screen:'Departments',   emoji:'🏢', g:['#06b6d4','#0891b2'] },
      { label:'Fees',         screen:'Fees',          emoji:'💰', g:['#10b981','#059669'] },
      { label:'Library',      screen:'Library',       emoji:'📖', g:['#ec4899','#db2777'] },
    ],
    HOD: [
      { label:'Faculty',      screen:'Users',         emoji:'👨‍🏫', g:['#06b6d4','#0891b2'] },
      { label:'Subjects',     screen:'Subjects',      emoji:'📚', g:['#7c3aed','#4f46e5'] },
      { label:'Leave Mgmt',   screen:'Leave',         emoji:'🏖️', g:['#f59e0b','#d97706'] },
      { label:'Library',      screen:'Library',       emoji:'📖', g:['#10b981','#059669'] },
    ],
    FACULTY: [
      { label:'Attendance',   screen:'Attendance',    emoji:'✅', g:['#10b981','#059669'] },
      { label:'Marks',        screen:'Marks',         emoji:'📝', g:['#6366f1','#4f46e5'] },
      { label:'Assignments',  screen:'Assignments',   emoji:'📌', g:['#f59e0b','#d97706'] },
      { label:'Leave',        screen:'Leave',         emoji:'🏖️', g:['#06b6d4','#0891b2'] },
    ],
    STUDENT: [
      { label:'Attendance',   screen:'Attendance',    emoji:'✅', g:['#10b981','#059669'] },
      { label:'Scan QR',      screen:'ScanQR',        emoji:'📱', g:['#7c3aed','#4f46e5'] },
      { label:'My Marks',     screen:'Marks',         emoji:'📝', g:['#6366f1','#4f46e5'] },
      { label:'Assignments',  screen:'Assignments',   emoji:'📌', g:['#f59e0b','#d97706'] },
      { label:'Fees',         screen:'Fees',          emoji:'💰', g:['#ec4899','#db2777'] },
      { label:'Library',      screen:'Library',       emoji:'📖', g:['#06b6d4','#0891b2'] },
    ],
  };
  return all[role] || all.STUDENT;
}

const s = StyleSheet.create({
  container:  { flex:1, backgroundColor:'#080818' },
  content:    { padding:20, paddingBottom:40 },
  hero:       { borderRadius:20, padding:24, marginBottom:24, flexDirection:'row', justifyContent:'space-between', alignItems:'flex-start', borderWidth:1, borderColor:'rgba(255,255,255,0.08)' },
  greeting:   { color:'rgba(255,255,255,0.5)', fontSize:14, marginBottom:4 },
  name:       { color:'#f0f4ff', fontSize:26, fontWeight:'900', letterSpacing:-0.5, marginBottom:10 },
  roleBadge:  { alignSelf:'flex-start', paddingHorizontal:12, paddingVertical:4, borderRadius:20, borderWidth:1 },
  notifBadge: { width:40, height:40, borderRadius:20, alignItems:'center', justifyContent:'center' },
  statsGrid:  { flexDirection:'row', flexWrap:'wrap', gap:10, marginBottom:24 },
  statCard:   { flex:1, minWidth:70, backgroundColor:'rgba(255,255,255,0.05)', borderRadius:14, padding:14, alignItems:'center', borderWidth:1 },
  statNum:    { fontSize:22, fontWeight:'900' },
  statLabel:  { color:'rgba(255,255,255,0.4)', fontSize:11, fontWeight:'700', marginTop:2 },
  sectionTitle:{ color:'rgba(255,255,255,0.6)', fontSize:11, fontWeight:'800', letterSpacing:1.5, textTransform:'uppercase', marginBottom:12 },
  actionsGrid:{ flexDirection:'row', flexWrap:'wrap', gap:10, marginBottom:28 },
  actionCard: { width:'22%', alignItems:'center' },
  actionIcon: { width:56, height:56, borderRadius:16, alignItems:'center', justifyContent:'center', marginBottom:8, elevation:4 },
  actionLabel:{ color:'rgba(255,255,255,0.6)', fontSize:10, fontWeight:'700', textAlign:'center' },
  announceCard:{ backgroundColor:'rgba(255,255,255,0.04)', borderRadius:14, padding:16, marginBottom:10, borderLeftWidth:3, borderLeftColor:'#7c3aed', borderWidth:1, borderColor:'rgba(255,255,255,0.07)' },
  announceTitle:{ color:'#f0f4ff', fontWeight:'800', fontSize:14, marginBottom:4 },
  announceContent:{ color:'rgba(255,255,255,0.5)', fontSize:13, lineHeight:18 },
  announceDate:{ color:'rgba(255,255,255,0.25)', fontSize:11, marginTop:8 },
});
