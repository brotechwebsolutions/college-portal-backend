import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const ROLE_THEME = {
  ADMIN:   { c:'#7c3aed', g:['#7c3aed','#4f46e5'], label:'Administrator', emoji:'🛡️' },
  HOD:     { c:'#06b6d4', g:['#06b6d4','#0891b2'], label:'Head of Dept',  emoji:'🎓' },
  FACULTY: { c:'#10b981', g:['#10b981','#059669'], label:'Faculty',       emoji:'👨‍🏫' },
  STUDENT: { c:'#ec4899', g:['#ec4899','#db2777'], label:'Student',       emoji:'👨‍🎓' },
};

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const theme = ROLE_THEME[user?.role] || ROLE_THEME.STUDENT;
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/profile');
      setProfile(res.data.data);
    } catch (e) {}
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  if (loading) return (
    <View style={[s.container, {alignItems:'center', justifyContent:'center'}]}>
      <ActivityIndicator size="large" color={theme.c} />
    </View>
  );

  const infoItems = [
    { label:'Email',      value:profile?.email,        icon:'📧' },
    { label:'Phone',      value:profile?.phone || '—', icon:'📱' },
    { label:'Department', value:profile?.departmentName || '—', icon:'🏢' },
    ...(user?.role === 'STUDENT' ? [
      { label:'Roll No.',   value:profile?.rollNumber || '—', icon:'🔢' },
      { label:'Semester',   value:profile?.semester ? `Sem ${profile.semester}` : '—', icon:'📅' },
      { label:'Section',    value:profile?.section || '—',   icon:'📌' },
      { label:'Batch',      value:profile?.batch || '—',     icon:'🎓' },
    ] : [
      { label:'Designation',   value:profile?.designation || '—',   icon:'🏷️' },
      { label:'Qualification', value:profile?.qualification || '—', icon:'📜' },
    ]),
    { label:'Address',    value:profile?.address || '—', icon:'📍' },
  ];

  return (
    <ScrollView
      style={s.container}
      contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.c} />}
    >
      {/* Hero */}
      <LinearGradient colors={[`${theme.c}30`, `${theme.c}08`]} style={s.hero}>
        <View style={[s.avatar, {borderColor:theme.c}]}>
          <Text style={{ fontSize:32, fontWeight:'900', color:'#fff' }}>
            {profile?.name?.charAt(0)?.toUpperCase() || '?'}
          </Text>
        </View>
        <Text style={s.name}>{profile?.name || 'Unknown'}</Text>
        <View style={[s.roleBadge, {borderColor:`${theme.c}40`, backgroundColor:`${theme.c}15`}]}>
          <Text style={{ color:theme.c, fontSize:12, fontWeight:'800' }}>{theme.emoji} {theme.label}</Text>
        </View>
        <View style={[s.idBox, {borderColor:`${theme.c}25`}]}>
          <Text style={[s.idText, {color:theme.c}]}>{profile?.generatedId || '——'}</Text>
          <Text style={s.idLabel}>{user?.role === 'STUDENT' ? 'Enrollment ID' : 'Employee ID'}</Text>
        </View>
      </LinearGradient>

      {/* Info */}
      <Text style={s.sectionTitle}>Profile Information</Text>
      <View style={s.infoCard}>
        {infoItems.map((item, i) => (
          <View key={item.label} style={[s.infoRow, i < infoItems.length-1 && s.infoRowBorder]}>
            <View style={s.infoLeft}>
              <Text style={s.infoIcon}>{item.icon}</Text>
              <Text style={s.infoLabel}>{item.label}</Text>
            </View>
            <Text style={s.infoValue} numberOfLines={2}>{item.value || '—'}</Text>
          </View>
        ))}
      </View>

      <Text style={s.sectionTitle}>Account</Text>
      <View style={s.infoCard}>
        <View style={[s.infoRow, s.infoRowBorder]}>
          <View style={s.infoLeft}><Text style={s.infoIcon}>📅</Text><Text style={s.infoLabel}>Member Since</Text></View>
          <Text style={s.infoValue}>
            {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-IN', {month:'short',year:'numeric'}) : '—'}
          </Text>
        </View>
        <View style={s.infoRow}>
          <View style={s.infoLeft}><Text style={s.infoIcon}>✅</Text><Text style={s.infoLabel}>Status</Text></View>
          <View style={[s.statusBadge, {backgroundColor: profile?.isActive ? '#10b98120' : '#ef444420', borderColor: profile?.isActive ? '#10b981' : '#ef4444'}]}>
            <Text style={{ color: profile?.isActive ? '#10b981' : '#ef4444', fontSize:12, fontWeight:'800' }}>
              {profile?.isActive ? '● Active' : '● Inactive'}
            </Text>
          </View>
        </View>
      </View>

      {/* Logout */}
      <TouchableOpacity onPress={handleLogout} style={s.logoutBtn}>
        <Text style={{ color:'#f87171', fontSize:15, fontWeight:'700' }}>⏻  Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container:  { flex:1, backgroundColor:'#080818' },
  content:    { padding:20, paddingBottom:40 },
  hero:       { borderRadius:20, padding:24, marginBottom:24, alignItems:'center', borderWidth:1, borderColor:'rgba(255,255,255,0.08)', gap:10 },
  avatar:     { width:80, height:80, borderRadius:40, backgroundColor:'rgba(255,255,255,0.1)', alignItems:'center', justifyContent:'center', borderWidth:3 },
  name:       { color:'#f0f4ff', fontSize:22, fontWeight:'900', letterSpacing:-0.3 },
  roleBadge:  { paddingHorizontal:14, paddingVertical:5, borderRadius:20, borderWidth:1 },
  idBox:      { marginTop:8, padding:12, borderRadius:12, borderWidth:1, alignItems:'center', backgroundColor:'rgba(255,255,255,0.04)' },
  idText:     { fontSize:18, fontWeight:'900', fontFamily:Platform.OS==='ios'?'Courier':'monospace', letterSpacing:3 },
  idLabel:    { color:'rgba(255,255,255,0.3)', fontSize:10, fontWeight:'700', marginTop:2, letterSpacing:1, textTransform:'uppercase' },
  sectionTitle:{ color:'rgba(255,255,255,0.4)', fontSize:11, fontWeight:'800', letterSpacing:1.5, textTransform:'uppercase', marginBottom:10 },
  infoCard:   { backgroundColor:'rgba(255,255,255,0.04)', borderRadius:16, borderWidth:1, borderColor:'rgba(255,255,255,0.08)', marginBottom:24, overflow:'hidden' },
  infoRow:    { flexDirection:'row', justifyContent:'space-between', alignItems:'center', padding:14 },
  infoRowBorder:{ borderBottomWidth:1, borderBottomColor:'rgba(255,255,255,0.05)' },
  infoLeft:   { flexDirection:'row', alignItems:'center', gap:8 },
  infoIcon:   { fontSize:16, width:22 },
  infoLabel:  { color:'rgba(255,255,255,0.4)', fontSize:13, fontWeight:'600' },
  infoValue:  { color:'#f0f4ff', fontSize:13, fontWeight:'600', flex:1, textAlign:'right', paddingLeft:16 },
  statusBadge:{ paddingHorizontal:10, paddingVertical:4, borderRadius:20, borderWidth:1 },
  logoutBtn:  { backgroundColor:'rgba(239,68,68,0.08)', borderWidth:1, borderColor:'rgba(239,68,68,0.25)', borderRadius:14, padding:16, alignItems:'center', marginTop:8 },
});
