import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import api from '../services/api';

export default function NotificationsScreen() {
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifs(Array.isArray(res.data.data) ? res.data.data : []);
    } catch (e) { setNotifs([]); }
    setLoading(false); setRefreshing(false);
  };

  const markAll = async () => {
    try { await api.post('/notifications/mark-read'); load(); } catch (e) {}
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const unread = notifs.filter(n => !n.isRead).length;

  if (loading) return (
    <View style={[s.container, {alignItems:'center', justifyContent:'center'}]}>
      <ActivityIndicator size="large" color="#7c3aed" />
    </View>
  );

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {setRefreshing(true);load();}} tintColor="#7c3aed" />}>
      <View style={s.header}>
        <View>
          <Text style={s.title}>🔔 Notifications</Text>
          <Text style={s.sub}>{unread > 0 ? `${unread} unread` : 'All caught up!'}</Text>
        </View>
        {unread > 0 && (
          <TouchableOpacity onPress={markAll} style={s.markAllBtn}>
            <Text style={{ color:'#818cf8', fontWeight:'700', fontSize:13 }}>Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>

      {notifs.length === 0 ? (
        <View style={s.empty}>
          <Text style={{ fontSize:48, marginBottom:12 }}>🔔</Text>
          <Text style={{ color:'rgba(255,255,255,0.3)', fontSize:16, fontWeight:'700' }}>No notifications</Text>
        </View>
      ) : notifs.map(n => (
        <View key={n.id} style={[s.card, !n.isRead && s.unread]}>
          {!n.isRead && <View style={s.dot} />}
          <Text style={s.notifTitle}>{n.title || 'Notification'}</Text>
          <Text style={s.notifMsg}>{n.message || ''}</Text>
          <Text style={s.notifTime}>
            {n.createdAt ? new Date(n.createdAt).toLocaleDateString('en-IN', {day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}) : ''}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container:  { flex:1, backgroundColor:'#080818' },
  content:    { padding:20, paddingBottom:40 },
  header:     { flexDirection:'row', justifyContent:'space-between', alignItems:'flex-start', marginBottom:20 },
  title:      { color:'#f0f4ff', fontSize:22, fontWeight:'900' },
  sub:        { color:'rgba(255,255,255,0.35)', fontSize:13, marginTop:2 },
  markAllBtn: { padding:8 },
  empty:      { alignItems:'center', paddingVertical:60 },
  card:       { backgroundColor:'rgba(255,255,255,0.04)', borderRadius:14, padding:14, marginBottom:10, borderWidth:1, borderColor:'rgba(255,255,255,0.07)', position:'relative' },
  unread:     { backgroundColor:'rgba(99,102,241,0.08)', borderColor:'rgba(99,102,241,0.2)' },
  dot:        { position:'absolute', top:14, right:14, width:8, height:8, borderRadius:4, backgroundColor:'#7c3aed' },
  notifTitle: { color:'#f0f4ff', fontWeight:'700', fontSize:14, marginBottom:4, paddingRight:16 },
  notifMsg:   { color:'rgba(255,255,255,0.5)', fontSize:13, lineHeight:18, marginBottom:6 },
  notifTime:  { color:'rgba(255,255,255,0.25)', fontSize:11 },
});
