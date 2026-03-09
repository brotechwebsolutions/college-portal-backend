import React, { useState, useEffect, useRef } from 'react';
import { studentService } from '../services/studentService';

export default function StudentScanQR() {
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState(null);
  const [locationError, setLocationError] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [showManual, setShowManual] = useState(false);
  const scannerRef = useRef(null);
  const html5QrRef = useRef(null);

  // Get GPS on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => setLocationError('Location denied. Attendance may be rejected by server.')
      );
    } else {
      setLocationError('Geolocation not supported in this browser.');
    }
  }, []);

  // Start camera scanner
  const startScanner = async () => {
    setResult(''); setError(''); setScanning(true);

    // Dynamically import html5-qrcode to avoid SSR issues
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      html5QrRef.current = new Html5Qrcode('qr-reader-container');
      await html5QrRef.current.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        async (decodedText) => {
          await stopScanner();
          await handleQRData(decodedText);
        },
        () => {} // ignore decode errors
      );
    } catch (err) {
      setError('Camera error: ' + (err.message || 'Could not access camera. Try manual entry below.'));
      setScanning(false);
    }
  };

  const stopScanner = async () => {
    try {
      if (html5QrRef.current) {
        await html5QrRef.current.stop();
        html5QrRef.current = null;
      }
    } catch (e) {}
    setScanning(false);
  };

  useEffect(() => {
    return () => { stopScanner(); };
  }, []);

  const handleQRData = async (text) => {
    setLoading(true); setError(''); setResult('');
    try {
      let parsed;
      try { parsed = JSON.parse(text); }
      catch { throw new Error('Invalid QR code format'); }

      const payload = {
        sessionId: parsed.sessionId,
        token: parsed.token,
        latitude: location?.lat || null,
        longitude: location?.lng || null,
      };
      const res = await studentService.markAttendance(payload);
      setResult(res.data.message || res.data.data || 'Attendance marked successfully!');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to mark attendance');
    } finally { setLoading(false); }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    await handleQRData(manualInput.trim());
  };

  return (
    <div style={{ maxWidth: 520, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24 }}>📱 Scan QR Attendance</h1>

      {/* Location status */}
      <div style={{ marginBottom: 16 }}>
        {location ? (
          <div className="alert alert-success">
            📍 Location detected — {location?.lat.toFixed(4)}, {location?.lng.toFixed(4)}
          </div>
        ) : (
          <div className="alert alert-error">
            ⚠️ {locationError || 'Getting your location...'}
          </div>
        )}
      </div>

      <div className="card">
        {/* Result display */}
        {result && (
          <div style={{ textAlign: 'center', padding: 24, marginBottom: 16 }}>
            <div style={{ fontSize: 64, marginBottom: 12 }}>✅</div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: '#059669' }}>Attendance Marked!</h2>
            <p style={{ color: '#64748b', marginTop: 4 }}>{result}</p>
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => { setResult(''); setError(''); }}>
              Scan Again
            </button>
          </div>
        )}

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            ❌ {error}
            <button className="btn btn-outline" style={{ marginLeft: 10, padding: '2px 10px', fontSize: 12 }} onClick={() => setError('')}>×</button>
          </div>
        )}

        {loading && (
          <div style={{ textAlign: 'center', padding: 24 }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>⏳</div>
            <p style={{ color: '#64748b' }}>Marking attendance...</p>
          </div>
        )}

        {!result && !loading && (
          <>
            {/* QR Scanner container */}
            <div id="qr-reader-container" style={{
              width: '100%',
              minHeight: scanning ? 300 : 0,
              borderRadius: 12,
              overflow: 'hidden',
              marginBottom: scanning ? 16 : 0
            }} />

            {!scanning ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <div style={{ fontSize: 64, marginBottom: 12 }}>📷</div>
                <p style={{ color: '#64748b', fontSize: 14, marginBottom: 20 }}>
                  Point your camera at the QR code displayed by your faculty
                </p>
                <button className="btn btn-primary" onClick={startScanner}
                  style={{ width: '100%', padding: 14, fontSize: 15 }}>
                  📷 Open Camera & Scan QR
                </button>
              </div>
            ) : (
              <div style={{ textAlign: 'center' }}>
                <p style={{ color: '#64748b', fontSize: 13, marginBottom: 12 }}>
                  🔍 Scanning... aim at the QR code
                </p>
                <button className="btn btn-outline" onClick={stopScanner} style={{ width: '100%' }}>
                  ✕ Cancel Scan
                </button>
              </div>
            )}

            {/* Divider */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '20px 0' }}>
              <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
              <span style={{ fontSize: 12, color: '#94a3b8' }}>OR</span>
              <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
            </div>

            {/* Manual entry fallback */}
            <button
              className="btn btn-outline"
              style={{ width: '100%', marginBottom: 12 }}
              onClick={() => setShowManual(!showManual)}
            >
              ⌨️ Enter Session Details Manually
            </button>

            {showManual && (
              <form onSubmit={handleManualSubmit} style={{ background: '#f8fafc', borderRadius: 8, padding: 16 }}>
                <p style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>
                  Paste the JSON from the QR code, or ask faculty for Session ID + Token.
                </p>
                <div className="form-group">
                  <label style={{ fontSize: 12 }}>Session JSON or paste QR content</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={manualInput}
                    onChange={e => setManualInput(e.target.value)}
                    placeholder='{"sessionId": 1, "token": "ABC123XYZ"}'
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  Submit Attendance
                </button>
              </form>
            )}
          </>
        )}
      </div>

      <div style={{ marginTop: 16, padding: 12, background: '#f8fafc', borderRadius: 8, fontSize: 12, color: '#64748b' }}>
        <strong>How it works:</strong> Faculty starts a session and a QR code appears on their screen. You scan it here. Your location is checked to ensure you're on campus (within 150m).
      </div>
    </div>
  );
}
