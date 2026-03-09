import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, ActivityIndicator
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function AttendanceScreen({ navigation }) {
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const url = isStudent ? '/attendance/student/summary' : '/attendance/faculty/sessions';
      const res = await api.get(url);
      setData(Array.isArray(res.data.data) ? res.data.data : []);
    } catch (e) { setData([]); }
    setLoading(false); setRefreshing(false);
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  if (loading) return (
    <View style={[s.container, {alignItems:'center', justifyContent:'center'}]}>
      <ActivityIndicator size="large" color="#10b981" />
    </View>
  );

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {setRefreshing(true);load();}} tintColor="#10b981" />}>
      <View style={s.header}>
        <Text style={s.title}>✅ Attendance</Text>
        {!isStudent && (
          <TouchableOpacity onPress={() => navigation.navigate('TakeAttendance')}
            style={s.actionBtn}>
            <LinearGradient colors={['#10b981','#059669']} style={s.actionBtnInner}>
              <Text style={{ color:'#fff', fontWeight:'800', fontSize:13 }}>+ QR Session</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>

      {data.length === 0 ? (
        <View style={s.empty}>
          <Text style={{ fontSize:48, marginBottom:12 }}>✅</Text>
          <Text style={{ color:'rgba(255,255,255,0.3)', fontSize:16, fontWeight:'700' }}>No data yet</Text>
        </View>
      ) : isStudent ? (
        data.map(item => {
          if (!item) return null;
          const pct = item.percentage || 0;
          const color = pct >= 75 ? '#10b981' : pct >= 60 ? '#f59e0b' : '#ef4444';
          return (
            <View key={item.subjectId || item.subjectName} style={s.card}>
              <View style={s.cardHeader}>
                <Text style={s.subjectName}>{item.subjectName || 'Subject'}</Text>
                <Text style={[s.pct, {color}]}>{pct.toFixed(1)}%</Text>
              </View>
              <Text style={s.subCode}>{item.subjectCode || ''}</Text>
              <View style={s.progressTrack}>
                <View style={[s.progressFill, {width:`${Math.min(pct,100)}%`, backgroundColor:color}]} />
              </View>
              <Text style={s.classesTxt}>{item.attended || 0} / {item.total || 0} classes</Text>
            </View>
          );
        })
      ) : (
        data.map(session => {
          if (!session) return null;
          return (
            <View key={session.id} style={s.card}>
              <View style={s.cardHeader}>
                <Text style={s.subjectName}>{session.subjectName || session.subject?.name || 'Session'}</Text>
                <View style={[s.statusBadge, {backgroundColor: session.status==='ACTIVE' ? '#10b98120' : '#6366f120', borderColor: session.status==='ACTIVE' ? '#10b981' : '#6366f1'}]}>
                  <Text style={{ color: session.status==='ACTIVE' ? '#10b981' : '#818cf8', fontSize:11, fontWeight:'800' }}>
                    {session.status || 'CLOSED'}
                  </Text>
                </View>
              </View>
              <Text style={s.subCode}>
                {session.startTime ? new Date(session.startTime).toLocaleDateString('en-IN', {day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}) : ''}
              </Text>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container:   { flex:1, backgroundColor:'#080818' },
  content:     { padding:20, paddingBottom:40 },
  header:      { flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:20 },
  title:       { color:'#f0f4ff', fontSize:22, fontWeight:'900' },
  actionBtn:   { borderRadius:12, overflow:'hidden' },
  actionBtnInner: { paddingHorizontal:16, paddingVertical:10 },
  empty:       { alignItems:'center', paddingVertical:60 },
  card:        { backgroundColor:'rgba(255,255,255,0.05)', borderRadius:16, padding:16, marginBottom:12, borderWidth:1, borderColor:'rgba(255,255,255,0.08)' },
  cardHeader:  { flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:4 },
  subjectName: { color:'#f0f4ff', fontSize:15, fontWeight:'800', flex:1, marginRight:8 },
  pct:         { fontSize:18, fontWeight:'900' },
  subCode:     { color:'rgba(255,255,255,0.35)', fontSize:12, marginBottom:10 },
  progressTrack:{ height:6, backgroundColor:'rgba(255,255,255,0.08)', borderRadius:3, overflow:'hidden', marginBottom:6 },
  progressFill: { height:'100%', borderRadius:3 },
  classesTxt:  { color:'rgba(255,255,255,0.35)', fontSize:12 },
  statusBadge: { paddingHorizontal:8, paddingVertical:3, borderRadius:20, borderWidth:1 },
});
