import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../services/api';

export default function ScanQRScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!permission?.granted) requestPermission();
  }, []); // eslint-disable-line

  const handleBarCodeScanned = async ({ data }) => {
    if (scanned || processing) return;
    setScanned(true); setProcessing(true);
    try {
      const coords = await getLocation();
      const res = await api.post('/attendance/student/mark', {
        qrToken: data,
        latitude: coords?.latitude,
        longitude: coords?.longitude,
      });
      setResult({ success: true, message: res.data.message || '✅ Attendance marked!' });
    } catch (e) {
      setResult({ success: false, message: e.response?.data?.message || '❌ Failed to mark attendance' });
    } finally { setProcessing(false); }
  };

  const getLocation = async () => {
    try {
      const { Location } = await import('expo-location');
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return null;
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      return loc.coords;
    } catch (e) { return null; }
  };

  if (!permission) return (
    <View style={[s.container, s.centered]}>
      <ActivityIndicator size="large" color="#7c3aed" />
    </View>
  );

  if (!permission.granted) return (
    <View style={[s.container, s.centered, {padding:30}]}>
      <Text style={{ fontSize:48, marginBottom:20 }}>📷</Text>
      <Text style={s.permText}>Camera access is needed to scan QR codes</Text>
      <TouchableOpacity onPress={requestPermission} style={s.permBtn}>
        <Text style={{ color:'#fff', fontWeight:'800' }}>Grant Permission</Text>
      </TouchableOpacity>
    </View>
  );

  if (result) return (
    <View style={[s.container, s.centered, {padding:30}]}>
      <Text style={{ fontSize:64, marginBottom:20 }}>{result.success ? '✅' : '❌'}</Text>
      <Text style={[s.resultMsg, {color: result.success ? '#10b981' : '#ef4444'}]}>
        {result.message}
      </Text>
      <TouchableOpacity onPress={() => { setResult(null); setScanned(false); }}
        style={[s.rescanBtn, {borderColor: result.success ? '#10b981' : '#ef4444'}]}>
        <Text style={{ color: result.success ? '#10b981' : '#ef4444', fontWeight:'800' }}>
          {result.success ? '✓ Done' : '↩ Try Again'}
        </Text>
      </TouchableOpacity>
      {result.success && (
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Text style={{ color:'rgba(255,255,255,0.5)', fontWeight:'700' }}>← Back</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={s.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={handleBarCodeScanned}
      />
      <View style={s.overlay}>
        <View style={s.topArea}>
          <Text style={s.scanTitle}>📱 Scan QR Code</Text>
          <Text style={s.scanSub}>Point at the QR code shown by your faculty</Text>
        </View>
        <View style={s.frameArea}>
          <View style={s.frame}>
            <View style={[s.corner, s.cornerTL]} /><View style={[s.corner, s.cornerTR]} />
            <View style={[s.corner, s.cornerBL]} /><View style={[s.corner, s.cornerBR]} />
          </View>
        </View>
        <View style={s.bottomArea}>
          {processing
            ? <ActivityIndicator size="large" color="#fff" />
            : <Text style={s.scanHint}>Position QR code within the frame</Text>
          }
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container:  { flex:1, backgroundColor:'#000' },
  centered:   { alignItems:'center', justifyContent:'center', backgroundColor:'#080818' },
  overlay:    { ...StyleSheet.absoluteFillObject, justifyContent:'space-between' },
  topArea:    { alignItems:'center', paddingTop:60, padding:20, backgroundColor:'rgba(0,0,0,0.6)' },
  scanTitle:  { color:'#fff', fontSize:22, fontWeight:'900', marginBottom:6 },
  scanSub:    { color:'rgba(255,255,255,0.6)', fontSize:13, textAlign:'center' },
  frameArea:  { alignItems:'center', justifyContent:'center', flex:1 },
  frame:      { width:240, height:240, position:'relative' },
  corner:     { position:'absolute', width:30, height:30, borderColor:'#7c3aed', borderWidth:3 },
  cornerTL:   { top:0, left:0, borderRightWidth:0, borderBottomWidth:0 },
  cornerTR:   { top:0, right:0, borderLeftWidth:0, borderBottomWidth:0 },
  cornerBL:   { bottom:0, left:0, borderRightWidth:0, borderTopWidth:0 },
  cornerBR:   { bottom:0, right:0, borderLeftWidth:0, borderTopWidth:0 },
  bottomArea: { alignItems:'center', paddingBottom:60, padding:20, backgroundColor:'rgba(0,0,0,0.6)' },
  scanHint:   { color:'rgba(255,255,255,0.5)', fontSize:13 },
  permText:   { color:'rgba(255,255,255,0.6)', fontSize:15, textAlign:'center', marginBottom:24, lineHeight:22 },
  permBtn:    { backgroundColor:'#7c3aed', padding:16, borderRadius:12, paddingHorizontal:32 },
  resultMsg:  { fontSize:18, fontWeight:'700', textAlign:'center', marginBottom:24, lineHeight:26 },
  rescanBtn:  { borderWidth:2, borderRadius:12, padding:14, paddingHorizontal:32, marginBottom:12 },
  backBtn:    { padding:14 },
});
