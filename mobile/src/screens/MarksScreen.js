import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function MarksScreen() {
  const { user } = useAuth();
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const url = user?.role === 'STUDENT' ? '/marks/student/my' : '/faculty/marks';
      const res = await api.get(url);
      setMarks(Array.isArray(res.data.data) ? res.data.data : []);
    } catch (e) { setMarks([]); }
    setLoading(false); setRefreshing(false);
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  if (loading) return (
    <View style={[s.container, {alignItems:'center', justifyContent:'center'}]}>
      <ActivityIndicator size="large" color="#6366f1" />
    </View>
  );

  // Group by subject for students
  const grouped = {};
  if (user?.role === 'STUDENT') {
    marks.forEach(m => {
      const key = m.subjectName || m.subject?.name || 'Unknown';
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(m);
    });
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {setRefreshing(true);load();}} tintColor="#6366f1" />}>
      <Text style={s.title}>📝 Marks</Text>

      {marks.length === 0 ? (
        <View style={s.empty}>
          <Text style={{ fontSize:48, marginBottom:12 }}>📝</Text>
          <Text style={{ color:'rgba(255,255,255,0.3)', fontSize:16, fontWeight:'700' }}>No marks available</Text>
        </View>
      ) : user?.role === 'STUDENT' ? (
        Object.entries(grouped).map(([subj, entries]) => {
          const avg = entries.reduce((a, m) => a + ((m.marksObtained || 0) / (m.totalMarks || 100) * 100), 0) / entries.length;
          const color = avg >= 75 ? '#10b981' : avg >= 50 ? '#f59e0b' : '#ef4444';
          return (
            <View key={subj} style={s.card}>
              <View style={s.cardHeader}>
                <Text style={s.subjectName}>{subj}</Text>
                <Text style={[s.avg, {color}]}>{avg.toFixed(1)}%</Text>
              </View>
              {entries.map(m => (
                <View key={m.id} style={s.markRow}>
                  <Text style={s.examType}>{m.examType || 'Exam'}</Text>
                  <Text style={s.markValue}>
                    {m.marksObtained ?? '—'} / {m.totalMarks || '—'}
                  </Text>
                </View>
              ))}
            </View>
          );
        })
      ) : (
        marks.slice(0, 30).map(m => (
          <View key={m.id} style={s.card}>
            <View style={s.cardHeader}>
              <Text style={s.subjectName}>{m.studentName || m.student?.name || 'Student'}</Text>
              <Text style={{ color:'#818cf8', fontWeight:'700', fontSize:14 }}>
                {m.marksObtained ?? '—'} / {m.totalMarks || '—'}
              </Text>
            </View>
            <Text style={s.subCode}>{m.subjectName || ''} · {m.examType || ''}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex:1, backgroundColor:'#080818' },
  content:   { padding:20, paddingBottom:40 },
  title:     { color:'#f0f4ff', fontSize:22, fontWeight:'900', marginBottom:20 },
  empty:     { alignItems:'center', paddingVertical:60 },
  card:      { backgroundColor:'rgba(255,255,255,0.05)', borderRadius:16, padding:16, marginBottom:12, borderWidth:1, borderColor:'rgba(255,255,255,0.08)' },
  cardHeader:{ flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:8 },
  subjectName:{ color:'#f0f4ff', fontSize:15, fontWeight:'800', flex:1, marginRight:8 },
  avg:       { fontSize:18, fontWeight:'900' },
  markRow:   { flexDirection:'row', justifyContent:'space-between', paddingVertical:6, borderTopWidth:1, borderTopColor:'rgba(255,255,255,0.05)' },
  examType:  { color:'rgba(255,255,255,0.5)', fontSize:13 },
  markValue: { color:'#f0f4ff', fontWeight:'700', fontSize:13 },
  subCode:   { color:'rgba(255,255,255,0.35)', fontSize:12, marginTop:2 },
});
