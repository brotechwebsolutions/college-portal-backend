import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  { v:'ADMIN',   l:'Admin',   c:'#7c3aed', g:['#7c3aed','#4f46e5'], i:'🛡️' },
  { v:'HOD',     l:'HOD',     c:'#06b6d4', g:['#06b6d4','#0891b2'], i:'🎓' },
  { v:'FACULTY', l:'Faculty', c:'#10b981', g:['#10b981','#059669'], i:'👨‍🏫' },
  { v:'STUDENT', l:'Student', c:'#ec4899', g:['#ec4899','#db2777'], i:'👨‍🎓' },
];

export default function LoginScreen() {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '', role: 'STUDENT' });
  const [loading, setLoading] = useState(false);

  const selectedRole = ROLES.find(r => r.v === form.role) || ROLES[3];

  const handleLogin = async () => {
    if (!form.email || !form.password) {
      Alert.alert('Error', 'Please enter email and password'); return;
    }
    setLoading(true);
    try {
      await login(form);
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed. Check your credentials.';
      Alert.alert('Login Failed', msg);
    } finally { setLoading(false); }
  };

  return (
    <LinearGradient colors={['#080818','#0d0d26','#080818']} style={s.bg}>
      <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={{ flex:1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          {/* Logo */}
          <View style={s.logoArea}>
            <LinearGradient colors={selectedRole.g} style={s.logoBox}>
              <Text style={{ fontSize:36 }}>🎓</Text>
            </LinearGradient>
            <Text style={s.title}>College Portal</Text>
            <Text style={s.subtitle}>Sign in to your account</Text>
          </View>

          {/* Role Selector */}
          <Text style={s.label}>SELECT ROLE</Text>
          <View style={s.roleRow}>
            {ROLES.map(r => (
              <TouchableOpacity key={r.v} onPress={() => setForm(f => ({...f, role:r.v}))}
                style={[s.roleBtn, form.role===r.v && { borderColor:r.c, backgroundColor:`${r.c}20` }]}>
                <Text style={s.roleEmoji}>{r.i}</Text>
                <Text style={[s.roleText, form.role===r.v && { color:r.c }]}>{r.l}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Form */}
          <View style={s.card}>
            <Text style={s.label}>EMAIL</Text>
            <TextInput
              style={s.input}
              placeholder="Enter your email"
              placeholderTextColor="#4b5675"
              value={form.email}
              onChangeText={t => setForm(f => ({...f, email:t}))}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={[s.label, {marginTop:16}]}>PASSWORD</Text>
            <TextInput
              style={s.input}
              placeholder="Enter your password"
              placeholderTextColor="#4b5675"
              value={form.password}
              onChangeText={t => setForm(f => ({...f, password:t}))}
              secureTextEntry
            />

            <TouchableOpacity onPress={handleLogin} disabled={loading} style={{ marginTop:24 }}>
              <LinearGradient colors={selectedRole.g} style={s.loginBtn}>
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={s.loginText}>Sign In →</Text>
                }
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <Text style={s.hint}>Default Admin: admin@college.edu / Admin@123</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  bg:      { flex:1 },
  scroll:  { flexGrow:1, padding:24, paddingTop:60 },
  logoArea:{ alignItems:'center', marginBottom:36 },
  logoBox: { width:80, height:80, borderRadius:24, alignItems:'center', justifyContent:'center', marginBottom:16, elevation:8 },
  title:   { fontSize:28, fontWeight:'900', color:'#f0f4ff', letterSpacing:-0.5 },
  subtitle:{ fontSize:14, color:'#4b5675', marginTop:4 },
  label:   { fontSize:11, fontWeight:'800', color:'#4b5675', letterSpacing:1.5, marginBottom:8 },
  roleRow: { flexDirection:'row', gap:8, marginBottom:24, flexWrap:'wrap' },
  roleBtn: { flex:1, minWidth:70, alignItems:'center', padding:12, borderRadius:12, borderWidth:2, borderColor:'rgba(255,255,255,0.08)', backgroundColor:'rgba(255,255,255,0.03)' },
  roleEmoji:{ fontSize:22, marginBottom:4 },
  roleText: { fontSize:11, fontWeight:'700', color:'#4b5675' },
  card:    { backgroundColor:'rgba(255,255,255,0.05)', borderRadius:20, padding:24, borderWidth:1, borderColor:'rgba(255,255,255,0.1)' },
  input:   { backgroundColor:'rgba(255,255,255,0.07)', borderWidth:1, borderColor:'rgba(255,255,255,0.1)', borderRadius:12, padding:14, fontSize:15, color:'#f0f4ff', marginBottom:4 },
  loginBtn:{ borderRadius:14, padding:16, alignItems:'center' },
  loginText:{ color:'#fff', fontSize:16, fontWeight:'800', letterSpacing:0.5 },
  hint:    { textAlign:'center', color:'#4b5675', fontSize:12, marginTop:24 },
});
