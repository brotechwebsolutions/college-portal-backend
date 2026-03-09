/**
 * StudentAttendance.js
 *
 * Tabs:
 *   1. Overview  — subject-wise stats (cards / table / radar / bar)
 *   2. Calendar  — monthly calendar → click date → daily slot breakdown
 *   3. Reports   — download PDF / Excel for weekly / monthly / custom range
 */
import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { studentService } from '../services/studentService';
import api from '../services/api';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Cell,
  ResponsiveContainer, Tooltip,
} from 'recharts';
import { downloadAttendancePDF, downloadAttendanceExcel } from '../utils/reportUtils';

// ── helpers ───────────────────────────────────────────────────────────────────
const gc       = p => p >= 75 ? 'var(--success)' : p >= 60 ? 'var(--warning)' : 'var(--danger)';
const getGrade = p => p >= 90 ? 'A+' : p >= 80 ? 'A' : p >= 70 ? 'B' : p >= 60 ? 'C' : p >= 50 ? 'D' : 'F';
const fmtDate  = d => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
const isoDate  = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

function buildPeriodLabel(period, weekOff, monthOff) {
  if (period === 'all') return 'All Time';
  if (period === 'weekly') {
    const now = new Date();
    const mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay()+6)%7) + weekOff*7);
    const sun = new Date(mon); sun.setDate(mon.getDate()+6);
    const f = d => d.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
    return `Week: ${f(mon)} – ${f(sun)}`;
  }
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth()+monthOff);
  return `Month: ${d.toLocaleDateString('en-IN', { month:'long', year:'numeric' })}`;
}

// ── Mini calendar component ───────────────────────────────────────────────────
const DAYS_SHORT = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function AttendanceCalendar({ calendarData, onDateClick, selectedDate, year, month, onPrev, onNext }) {
  // calendarData: [{ date:'2026-03-07', totalSlots, presentCount, absentCount, hasData }]
  const dataByDate = {};
  (calendarData || []).forEach(d => { dataByDate[d.date] = d; });

  // Build calendar grid
  const firstDay = new Date(year, month - 1, 1);
  const lastDay  = new Date(year, month, 0);
  const startDow = (firstDay.getDay() + 6) % 7; // 0=Mon
  const totalDays = lastDay.getDate();

  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= totalDays; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const today = isoDate(new Date());

  return (
    <div>
      {/* Month navigation */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 }}>
        <button className="btn btn-ghost btn-sm" onClick={onPrev}>‹ Prev</button>
        <div style={{ fontWeight:700, fontSize:16, color:'var(--text-primary)' }}>
          {MONTHS[month-1]} {year}
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onNext}>Next ›</button>
      </div>

      {/* Day headers */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:3, marginBottom:4 }}>
        {DAYS_SHORT.map(d => (
          <div key={d} style={{ textAlign:'center', fontSize:11, fontWeight:700, color:'var(--text-tertiary)', padding:'4px 0', textTransform:'uppercase', letterSpacing:'.06em' }}>
            {d}
          </div>
        ))}
      </div>

      {/* Day cells */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:3 }}>
        {cells.map((day, idx) => {
          if (!day) return <div key={idx} />;
          const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
          const data    = dataByDate[dateStr];
          const isToday = dateStr === today;
          const isSel   = dateStr === selectedDate;
          const hasAtt  = data && data.hasData;
          const pct     = data && data.totalSlots > 0 ? data.presentCount / data.totalSlots : null;
          const dotColor = pct === null ? null : pct >= 0.75 ? 'var(--success)' : pct >= 0.5 ? 'var(--warning)' : 'var(--danger)';

          return (
            <div
              key={day}
              onClick={() => onDateClick(dateStr)}
              style={{
                position:'relative',
                borderRadius:'var(--r-md)',
                padding:'6px 4px 14px',
                textAlign:'center',
                cursor: hasAtt ? 'pointer' : 'default',
                background: isSel
                  ? 'var(--accent)'
                  : isToday
                  ? 'var(--accent-subtle)'
                  : hasAtt
                  ? 'var(--bg-card)'
                  : 'transparent',
                border: isSel
                  ? '2px solid var(--accent)'
                  : isToday
                  ? '2px solid var(--accent-ring)'
                  : hasAtt
                  ? '1px solid var(--border-light)'
                  : '1px solid transparent',
                transition:'all 0.15s',
                minHeight:42,
              }}
              onMouseEnter={e => { if (hasAtt && !isSel) e.currentTarget.style.background='var(--bg-hover)'; }}
              onMouseLeave={e => { if (hasAtt && !isSel) e.currentTarget.style.background='var(--bg-card)'; }}
              title={hasAtt ? `${data.presentCount}/${data.totalSlots} classes present` : ''}
            >
              <span style={{
                fontSize:13, fontWeight: isToday || isSel ? 700 : 500,
                color: isSel ? '#fff' : isToday ? 'var(--accent-dark)' : hasAtt ? 'var(--text-primary)' : 'var(--text-tertiary)',
              }}>{day}</span>

              {/* Attendance dot */}
              {hasAtt && (
                <div style={{
                  position:'absolute', bottom:4, left:'50%', transform:'translateX(-50%)',
                  display:'flex', gap:2, alignItems:'center',
                }}>
                  <div style={{ width:5, height:5, borderRadius:'50%', background: isSel ? 'rgba(255,255,255,.8)' : dotColor }} />
                  {data.totalSlots > 1 && data.presentCount < data.totalSlots && (
                    <div style={{ width:5, height:5, borderRadius:'50%', background: isSel ? 'rgba(255,255,255,.4)' : 'var(--text-tertiary)', opacity:.5 }} />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div style={{ display:'flex', gap:16, marginTop:14, flexWrap:'wrap' }}>
        {[
          ['var(--success)',  '≥75% present'],
          ['var(--warning)',  '50–75%'],
          ['var(--danger)',   '<50%'],
          ['var(--accent)',   'Selected'],
        ].map(([c,l]) => (
          <div key={l} style={{ display:'flex', alignItems:'center', gap:5, fontSize:11, color:'var(--text-tertiary)' }}>
            <div style={{ width:8, height:8, borderRadius:'50%', background:c }} />{l}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Daily detail panel ────────────────────────────────────────────────────────
function DailyDetailPanel({ dateStr, onClose }) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    setLoading(true); setError(''); setData(null);
    studentService.getDailyAttendance(dateStr)
      .then(r => setData(r.data.data || null))
      .catch(() => setError('Could not load attendance for this date.'))
      .finally(() => setLoading(false));
  }, [dateStr]);

  const statusStyle = s => s === 'PRESENT'
    ? { background:'var(--success-subtle)', border:'1px solid var(--success-ring)', color:'var(--success)' }
    : { background:'var(--danger-subtle)',  border:'1px solid var(--danger-ring)',  color:'var(--danger)'  };

  return (
    <div style={{
      position:'fixed', inset:0, background:'rgba(0,0,0,.55)', zIndex:1000,
      display:'flex', alignItems:'center', justifyContent:'center', padding:16,
    }}
      onClick={e => e.target===e.currentTarget && onClose()}
    >
      <div style={{
        background:'var(--bg-card)', borderRadius:'var(--r-xl)',
        width:'100%', maxWidth:580, maxHeight:'90vh', overflowY:'auto',
        boxShadow:'var(--shadow-xl)', border:'1px solid var(--border-medium)',
      }}>
        {/* Header */}
        <div style={{
          padding:'18px 22px', borderBottom:'1px solid var(--border-subtle)',
          display:'flex', justifyContent:'space-between', alignItems:'flex-start',
          background:'linear-gradient(135deg,var(--accent-subtle),transparent)',
          borderRadius:'var(--r-xl) var(--r-xl) 0 0',
        }}>
          <div>
            <div style={{ fontWeight:800, fontSize:17, color:'var(--text-primary)' }}>
              📅 {data ? fmtDate(dateStr) : dateStr}
            </div>
            {data && (
              <div style={{ fontSize:12, color:'var(--text-tertiary)', marginTop:3 }}>
                {data.dayOfWeek?.charAt(0)+data.dayOfWeek?.slice(1).toLowerCase()}
              </div>
            )}
          </div>
          <button onClick={onClose} style={{ background:'var(--bg-muted)', border:'none', borderRadius:'var(--r-md)', width:28, height:28, cursor:'pointer', fontSize:14, color:'var(--text-secondary)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>✕</button>
        </div>

        <div style={{ padding:'20px 22px' }}>
          {loading && (
            <div style={{ textAlign:'center', padding:40 }}>
              <div className="spinner" style={{ margin:'0 auto 12px' }} />
              <div style={{ fontSize:13, color:'var(--text-tertiary)' }}>Loading…</div>
            </div>
          )}

          {error && (
            <div className="alert alert-error">{error}</div>
          )}

          {!loading && !error && data && data.slots.length === 0 && (
            <div style={{ textAlign:'center', padding:40 }}>
              <div style={{ fontSize:36, marginBottom:10 }}>📭</div>
              <div style={{ fontWeight:600, color:'var(--text-secondary)', fontSize:15 }}>No classes recorded</div>
              <div style={{ fontSize:13, color:'var(--text-tertiary)', marginTop:6 }}>
                No attendance sessions were held on this date.
              </div>
            </div>
          )}

          {!loading && data && data.slots.length > 0 && (
            <>
              {/* Daily summary cards */}
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10, marginBottom:20 }}>
                {[
                  { label:'Total Slots',  value:data.totalSlots,   color:'var(--accent)',   icon:'📚' },
                  { label:'Present',      value:data.presentCount, color:'var(--success)',  icon:'✅' },
                  { label:'Absent',       value:data.absentCount,  color:'var(--danger)',   icon:'❌' },
                ].map(c => (
                  <div key={c.label} style={{
                    background:'var(--bg-inset)', border:`1px solid ${c.color}30`,
                    borderRadius:'var(--r-lg)', padding:'12px 14px', textAlign:'center',
                    borderTop:`3px solid ${c.color}`,
                  }}>
                    <div style={{ fontSize:18, marginBottom:4 }}>{c.icon}</div>
                    <div style={{ fontSize:22, fontWeight:900, color:c.color, fontFamily:'JetBrains Mono,monospace' }}>{c.value}</div>
                    <div style={{ fontSize:11, color:'var(--text-tertiary)', fontWeight:600, textTransform:'uppercase', letterSpacing:'.04em', marginTop:3 }}>{c.label}</div>
                  </div>
                ))}
              </div>

              {/* Daily percentage bar */}
              <div style={{ marginBottom:20 }}>
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5 }}>
                  <span style={{ fontSize:12, color:'var(--text-tertiary)', fontWeight:600 }}>Daily Attendance</span>
                  <span style={{ fontSize:13, fontWeight:700, color:gc(data.percentage), fontFamily:'JetBrains Mono,monospace' }}>{data.percentage}%</span>
                </div>
                <div style={{ height:8, background:'var(--bg-muted)', borderRadius:4, overflow:'hidden' }}>
                  <div style={{ height:'100%', width:`${Math.min(data.percentage,100)}%`, background:`linear-gradient(90deg,${gc(data.percentage)},${gc(data.percentage)}88)`, borderRadius:4, transition:'width .6s ease' }} />
                </div>
              </div>

              {/* Slot-wise detail */}
              <div style={{ fontSize:12, fontWeight:700, color:'var(--text-tertiary)', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:10 }}>
                Class Slots
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {data.slots.map(slot => (
                  <div key={slot.sessionId} style={{
                    display:'flex', alignItems:'center', gap:12,
                    padding:'12px 14px', borderRadius:'var(--r-lg)',
                    background:'var(--bg-inset)',
                    border:'1px solid var(--border-subtle)',
                    transition:'all .15s',
                  }}>
                    {/* Slot number badge */}
                    <div style={{
                      width:32, height:32, borderRadius:'var(--r-md)',
                      background:'var(--accent-subtle)', border:'1px solid var(--accent-ring)',
                      display:'flex', alignItems:'center', justifyContent:'center',
                      fontSize:13, fontWeight:800, color:'var(--accent-dark)', flexShrink:0,
                    }}>
                      {slot.slotNumber}
                    </div>

                    {/* Subject info */}
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontWeight:700, fontSize:14, color:'var(--text-primary)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                        {slot.subjectName}
                      </div>
                      <div style={{ fontSize:11.5, color:'var(--text-tertiary)', marginTop:2, display:'flex', gap:8, flexWrap:'wrap', alignItems:'center' }}>
                        <span style={{ fontFamily:'JetBrains Mono,monospace' }}>{slot.subjectCode}</span>
                        {(slot.slotStartTime || slot.slotEndTime) && (
                          <span style={{ display:'flex', alignItems:'center', gap:3 }}>
                            🕐 {slot.slotStartTime || '?'}
                            {slot.slotEndTime && ` – ${slot.slotEndTime}`}
                          </span>
                        )}
                        {slot.section && <span>Sec {slot.section}</span>}
                      </div>
                    </div>

                    {/* Status badge */}
                    <div style={{
                      ...statusStyle(slot.status),
                      padding:'4px 12px', borderRadius:20,
                      fontSize:12, fontWeight:700, flexShrink:0,
                      display:'flex', alignItems:'center', gap:5,
                    }}>
                      {slot.status === 'PRESENT' ? '✓' : '✗'} {slot.status}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
//  MAIN COMPONENT
// ═════════════════════════════════════════════════════════════════════════════
export default function StudentAttendance() {
  const { user } = useAuth();

  // overview
  const [stats,   setStats]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [view,    setView]    = useState('cards');

  // tabs: overview | calendar | reports
  const [tab, setTab] = useState('overview');

  // calendar
  const now = new Date();
  const [calYear,  setCalYear]  = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth()+1);
  const [calData,  setCalData]  = useState([]);
  const [calLoading, setCalLoading] = useState(false);
  const [selectedDate,  setSelectedDate]  = useState(null);
  const [showDayDetail, setShowDayDetail] = useState(false);

  // reports
  const [period,       setPeriod]       = useState('monthly');
  const [weekOff,      setWeekOff]      = useState(0);
  const [monthOff,     setMonthOff]     = useState(0);
  const [customFrom,   setCustomFrom]   = useState('');
  const [customTo,     setCustomTo]     = useState('');
  const [reportStats,  setReportStats]  = useState(null);
  const [reportLoading,setReportLoading]= useState(false);
  const [reportMsg,    setReportMsg]    = useState('');
  const [profile,      setProfile]      = useState(null);

  // ── Load overview stats ───────────────────────────────────────────────────
  useEffect(() => {
    studentService.getAttendanceStats()
      .then(r => setStats(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
    api.get('/student/my-program')
      .then(r => setProfile(r.data.data || null))
      .catch(() => {});
  }, []);

  // ── Load calendar data when calendar tab is active ────────────────────────
  useEffect(() => {
    if (tab !== 'calendar') return;
    setCalLoading(true);
    studentService.getCalendarData(calYear, calMonth)
      .then(r => setCalData(r.data.data || []))
      .catch(() => setCalData([]))
      .finally(() => setCalLoading(false));
  }, [tab, calYear, calMonth]);

  const handlePrevMonth = () => {
    if (calMonth === 1) { setCalYear(y=>y-1); setCalMonth(12); }
    else setCalMonth(m=>m-1);
  };
  const handleNextMonth = () => {
    if (calMonth === 12) { setCalYear(y=>y+1); setCalMonth(1); }
    else setCalMonth(m=>m+1);
  };

  const handleDateClick = (dateStr) => {
    const d = calData.find(c => c.date === dateStr);
    if (!d?.hasData) return;
    setSelectedDate(dateStr);
    setShowDayDetail(true);
  };

  // ── overview derived values ───────────────────────────────────────────────
  const avg     = stats.length ? (stats.reduce((s,a)=>s+a.percentage,0)/stats.length).toFixed(1) : 0;
  const below75 = stats.filter(s=>s.percentage<75).length;
  const radarData = stats.slice(0,8).map(s=>({ subject:s.subjectCode||s.subjectName?.slice(0,6), value:Math.round(s.percentage) }));
  const barData   = stats.map(s=>({ name:s.subjectCode||s.subjectName?.slice(0,8), value:Math.round(s.percentage), pct:s.percentage }));

  // ── report helpers ────────────────────────────────────────────────────────
  const periodLabel = buildPeriodLabel(period, weekOff, monthOff);

  const fetchReport = async () => {
    setReportLoading(true); setReportMsg('');
    try {
      const params = { range: period==='custom'?'custom':period==='weekly'?'weekly':'monthly' };
      if (period==='custom') { params.from=customFrom; params.to=customTo; }
      const r = await studentService.getAttendanceReport(params);
      setReportStats(r.data.data?.stats || []);
      setReportMsg('✅ Report ready — choose download format below.');
    } catch {
      setReportMsg('❌ Could not fetch report. You can still export your live stats.');
      setReportStats(stats);
    } finally { setReportLoading(false); }
  };

  const buildOpts = () => ({
    studentName: user?.name||'Student',
    rollNumber:  profile?.rollNumber||'—',
    program:     profile?.program?.name||'—',
    semester:    profile?.semester||'—',
    periodLabel, period,
    stats: reportStats||stats,
  });

  // ── render ────────────────────────────────────────────────────────────────
  return (
    <div className="animate-fade-up">

      {/* Page header */}
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">My Attendance</h1>
          <p className="page-subtitle">Track, view daily records and download reports</p>
        </div>
      </div>

      {/* Tab bar */}
      <div style={{ display:'flex', gap:3, marginBottom:22, background:'var(--bg-inset)', border:'1px solid var(--border-medium)', borderRadius:'var(--r-lg)', padding:4, width:'fit-content' }}>
        {[
          { k:'overview', icon:'📊', label:'Overview'  },
          { k:'calendar', icon:'📅', label:'Calendar'  },
          { k:'reports',  icon:'📥', label:'Reports'   },
        ].map(t => (
          <button key={t.k} onClick={()=>setTab(t.k)} style={{
            display:'flex', alignItems:'center', gap:6,
            padding:'7px 16px', border:'none', borderRadius:'calc(var(--r-lg) - 2px)',
            cursor:'pointer', fontSize:13, fontWeight:tab===t.k?700:400, fontFamily:'inherit',
            background:tab===t.k?'var(--accent)':'transparent',
            color:tab===t.k?'#fff':'var(--text-secondary)',
            transition:'all 0.15s',
          }}>
            <span>{t.icon}</span><span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* ══ OVERVIEW TAB ══════════════════════════════════════════════════════ */}
      {tab === 'overview' && (
        <>
          {/* Summary stat cards */}
          <div className="stat-grid" style={{ marginBottom:20 }}>
            {[
              { icon:'📚', label:'Subjects',      value:stats.length,                                  color:'var(--accent)' },
              { icon:'📊', label:'Avg Attendance', value:`${avg}%`,                                    color:gc(Number(avg)) },
              { icon:'✅', label:'Above 75%',     value:stats.filter(s=>s.percentage>=75).length,      color:'var(--success)' },
              { icon:'⚠️', label:'Below 75%',     value:below75, color:below75>0?'var(--danger)':'var(--success)' },
            ].map(s => (
              <div key={s.label} className="stat-card" style={{ borderTop:`2px solid ${s.color}30` }}>
                <div style={{ fontSize:22, marginBottom:8 }}>{s.icon}</div>
                <div style={{ fontSize:28, fontWeight:900, color:s.color, fontFamily:'JetBrains Mono,monospace' }}>{s.value}</div>
                <div style={{ fontSize:11, color:'var(--text-tertiary)', marginTop:4, fontWeight:600, textTransform:'uppercase', letterSpacing:'.04em' }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* View toggle */}
          <div style={{ display:'flex', gap:3, marginBottom:16, background:'var(--bg-inset)', border:'1px solid var(--border-medium)', borderRadius:'var(--r-md)', padding:3, width:'fit-content' }}>
            {[{k:'cards',l:'Cards'},{k:'table',l:'Table'},{k:'radar',l:'Radar'},{k:'bar',l:'Chart'}].map(v=>(
              <button key={v.k} onClick={()=>setView(v.k)} style={{
                padding:'5px 11px', border:'none', borderRadius:'calc(var(--r-md)-2px)',
                cursor:'pointer', fontSize:12, fontWeight:view===v.k?600:400, fontFamily:'inherit',
                background:view===v.k?'var(--bg-card)':'transparent',
                color:view===v.k?'var(--text-primary)':'var(--text-tertiary)',
                boxShadow:view===v.k?'var(--shadow-card)':'none',
                transition:'all 0.15s',
              }}>{v.l}</button>
            ))}
          </div>

          {loading ? (
            <div className="card" style={{ textAlign:'center', padding:48 }}>
              <div className="spinner" style={{ margin:'0 auto 12px' }} />
              <div style={{ color:'var(--text-tertiary)', fontSize:13 }}>Loading…</div>
            </div>
          ) : stats.length===0 ? (
            <div className="card">
              <div className="empty-state">
                <div className="es-icon">📊</div>
                <h3>No attendance data yet</h3>
                <p>Your faculty will start attendance sessions.</p>
              </div>
            </div>

          ) : view==='radar' ? (
            <div className="card">
              <div style={{ fontWeight:700, fontSize:14, marginBottom:16, color:'var(--text-primary)' }}>Attendance Radar</div>
              <ResponsiveContainer width="100%" height={340}>
                <RadarChart data={radarData} margin={{ top:10, right:30, bottom:10, left:30 }}>
                  <PolarGrid stroke="var(--border-medium)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill:'var(--text-tertiary)', fontSize:12, fontWeight:600 }} />
                  <Radar dataKey="value" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.15} strokeWidth={2} />
                  <Tooltip contentStyle={{ background:'var(--bg-card)', border:'1px solid var(--border-medium)', borderRadius:10, color:'var(--text-primary)', fontSize:12 }} formatter={v=>[`${v}%`,'Attendance']} />
                </RadarChart>
              </ResponsiveContainer>
            </div>

          ) : view==='bar' ? (
            <div className="card">
              <div style={{ fontWeight:700, fontSize:14, marginBottom:16, color:'var(--text-primary)' }}>Subject-wise %</div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={barData} margin={{ top:4, right:16, bottom:20, left:0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="name" tick={{ fill:'var(--text-tertiary)', fontSize:11 }} />
                  <YAxis domain={[0,100]} tick={{ fill:'var(--text-tertiary)', fontSize:11 }} unit="%" />
                  <Tooltip contentStyle={{ background:'var(--bg-card)', border:'1px solid var(--border-medium)', borderRadius:8 }} formatter={v=>[`${v}%`,'Attendance']} />
                  <Bar dataKey="value" radius={[4,4,0,0]}>
                    {barData.map((d,i)=><Cell key={i} fill={d.pct>=75?'var(--accent)':d.pct>=60?'#d97706':'#dc2626'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div style={{ display:'flex', gap:14, justifyContent:'center', marginTop:8 }}>
                {[['var(--accent)','≥75% Good'],['#d97706','60–75% Low'],['#dc2626','<60% Critical']].map(([c,l])=>(
                  <div key={l} style={{ display:'flex', alignItems:'center', gap:5, fontSize:11.5, color:'var(--text-tertiary)' }}>
                    <div style={{ width:10, height:10, borderRadius:2, background:c }} />{l}
                  </div>
                ))}
              </div>
            </div>

          ) : view==='table' ? (
            <div className="card p-0">
              <div className="table-wrapper" style={{ border:'none', borderRadius:0 }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Subject</th><th>Code</th>
                      <th style={{ textAlign:'center' }}>Total</th>
                      <th style={{ textAlign:'center' }}>Present</th>
                      <th style={{ textAlign:'center' }}>Absent</th>
                      <th style={{ textAlign:'center' }}>%</th>
                      <th style={{ textAlign:'center' }}>Grade</th>
                      <th style={{ textAlign:'center' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.map(s => {
                      const absent=s.totalClasses-s.presentCount;
                      const color=gc(s.percentage);
                      const cls=s.percentage>=75?'badge-success':s.percentage>=60?'badge-warning':'badge-danger';
                      const label=s.percentage>=75?'Good':s.percentage>=60?'Low':'Critical';
                      return (
                        <tr key={s.subjectId}>
                          <td style={{ fontWeight:600 }}>{s.subjectName}</td>
                          <td style={{ fontFamily:'JetBrains Mono,monospace', fontSize:11.5 }}>{s.subjectCode}</td>
                          <td style={{ textAlign:'center' }}>{s.totalClasses}</td>
                          <td style={{ textAlign:'center', color:'var(--success)', fontWeight:600 }}>{s.presentCount}</td>
                          <td style={{ textAlign:'center', color:absent>0?'var(--danger)':'var(--text-secondary)' }}>{absent}</td>
                          <td style={{ textAlign:'center', fontWeight:700, color, fontFamily:'JetBrains Mono,monospace' }}>{s.percentage.toFixed(1)}%</td>
                          <td style={{ textAlign:'center', fontFamily:'JetBrains Mono,monospace', fontWeight:600 }}>{getGrade(s.percentage)}</td>
                          <td style={{ textAlign:'center' }}><span className={`badge ${cls}`}>{label}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

          ) : (
            /* cards view */
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {stats.map((s,i) => {
                const color=gc(s.percentage);
                const shortfall=s.percentage<75?Math.ceil((0.75*s.totalClasses-s.presentCount)/(1-0.75)):0;
                const excess=s.percentage>=75?Math.floor(s.presentCount-0.75*s.totalClasses):0;
                return (
                  <div key={s.subjectId} className="card animate-fade-up" style={{ padding:'18px 22px', borderLeft:`4px solid ${color}`, animationDelay:`${i*.04}s` }}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:10, flexWrap:'wrap', gap:8 }}>
                      <div>
                        <div style={{ fontWeight:700, fontSize:15, color:'var(--text-primary)' }}>{s.subjectName}</div>
                        <div style={{ fontSize:11.5, color:'var(--text-tertiary)', marginTop:2, fontFamily:'JetBrains Mono,monospace' }}>{s.subjectCode}</div>
                      </div>
                      <div style={{ textAlign:'right' }}>
                        <div style={{ fontSize:28, fontWeight:900, color, fontFamily:'JetBrains Mono,monospace', lineHeight:1 }}>{s.percentage.toFixed(1)}%</div>
                        <div style={{ fontSize:11.5, color:'var(--text-tertiary)', marginTop:2 }}>{s.presentCount}/{s.totalClasses} classes · Grade {getGrade(s.percentage)}</div>
                      </div>
                    </div>
                    <div style={{ position:'relative', height:10, background:'var(--bg-muted)', borderRadius:5, overflow:'visible', marginBottom:8 }}>
                      <div style={{ height:'100%', borderRadius:5, width:`${Math.min(s.percentage,100)}%`, background:`linear-gradient(90deg,${color},${color}88)`, transition:'width .6s ease' }} />
                      <div style={{ position:'absolute', top:-3, left:'75%', width:2, height:16, background:'var(--warning)', borderRadius:1, opacity:.7 }} title="75% threshold" />
                    </div>
                    {s.percentage<75&&shortfall>0&&<div style={{ fontSize:12, color:'var(--warning)', fontWeight:700, marginTop:4 }}>⚠ Need {shortfall} more class{shortfall>1?'es':''} to reach 75%</div>}
                    {s.percentage>=75&&<div style={{ fontSize:12, color:'var(--success)', fontWeight:600, marginTop:4 }}>✓ Good standing · {(s.percentage-75).toFixed(1)}% above threshold{excess>0?` · Can miss ${excess} more class${excess>1?'es':''}`:''}</div>}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ══ CALENDAR TAB ══════════════════════════════════════════════════════ */}
      {tab === 'calendar' && (
        <div style={{ display:'grid', gridTemplateColumns:'1fr', gap:18 }}>
          <div className="card">
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:18 }}>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700, fontSize:15, color:'var(--text-primary)' }}>Attendance Calendar</div>
                <div style={{ fontSize:12, color:'var(--text-tertiary)', marginTop:2 }}>
                  Click on any date with a dot to see slot-wise attendance
                </div>
              </div>
              {calLoading && <div className="spinner" style={{ width:18, height:18 }} />}
            </div>

            <AttendanceCalendar
              calendarData={calData}
              onDateClick={handleDateClick}
              selectedDate={selectedDate}
              year={calYear}
              month={calMonth}
              onPrev={handlePrevMonth}
              onNext={handleNextMonth}
            />

            {/* Quick tip */}
            <div style={{ marginTop:18, padding:'10px 14px', background:'var(--bg-inset)', borderRadius:'var(--r-md)', fontSize:12, color:'var(--text-tertiary)', display:'flex', alignItems:'center', gap:8 }}>
              <span>💡</span>
              <span>Dots below dates show attendance status. Click any date with a dot to view slot-by-slot detail for that day.</span>
            </div>
          </div>

          {/* Selected date quick summary (non-modal, shown below calendar on desktop) */}
          {selectedDate && (
            <div className="card animate-fade-up" style={{ borderLeft:'3px solid var(--accent)' }}>
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14 }}>
                <div style={{ fontWeight:700, fontSize:14, color:'var(--text-primary)', flex:1 }}>
                  {fmtDate(selectedDate)}
                </div>
                <button className="btn btn-primary btn-sm" onClick={()=>setShowDayDetail(true)}>
                  View Details
                </button>
                <button className="btn btn-ghost btn-sm" onClick={()=>setSelectedDate(null)}>✕</button>
              </div>
              <div style={{ fontSize:12.5, color:'var(--text-tertiary)' }}>
                Click <strong style={{ color:'var(--text-secondary)' }}>View Details</strong> to see the full slot-wise breakdown for this date.
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══ REPORTS TAB ═══════════════════════════════════════════════════════ */}
      {tab === 'reports' && (
        <div className="card" style={{ borderLeft:'3px solid var(--accent)' }}>
          <div style={{ fontWeight:700, fontSize:15, color:'var(--text-primary)', marginBottom:16, display:'flex', alignItems:'center', gap:8 }}>
            <span>📊</span> Generate Attendance Report
          </div>

          {/* Controls */}
          <div style={{ display:'flex', gap:10, flexWrap:'wrap', alignItems:'flex-end', marginBottom:16 }}>
            <div>
              <div className="form-label" style={{ marginBottom:6 }}>Period</div>
              <div style={{ display:'flex', gap:3, background:'var(--bg-inset)', border:'1px solid var(--border-medium)', borderRadius:'var(--r-md)', padding:3 }}>
                {[['weekly','Weekly'],['monthly','Monthly'],['custom','Custom']].map(([v,l])=>(
                  <button key={v} onClick={()=>{ setPeriod(v); setReportStats(null); setReportMsg(''); }} style={{
                    padding:'5px 11px', border:'none', borderRadius:'calc(var(--r-md) - 2px)',
                    cursor:'pointer', fontSize:12, fontWeight:period===v?600:400, fontFamily:'inherit',
                    background:period===v?'var(--accent)':'transparent',
                    color:period===v?'#fff':'var(--text-tertiary)',
                    transition:'all 0.15s',
                  }}>{l}</button>
                ))}
              </div>
            </div>

            {period==='weekly' && (
              <div style={{ display:'flex', alignItems:'center', gap:4 }}>
                <button className="btn btn-ghost btn-sm" onClick={()=>{ setWeekOff(w=>w-1); setReportStats(null); }}>‹</button>
                <span style={{ fontSize:11.5, color:'var(--text-secondary)', minWidth:200, textAlign:'center' }}>
                  {buildPeriodLabel('weekly',weekOff,0).replace('Week: ','')}
                </span>
                <button className="btn btn-ghost btn-sm" disabled={weekOff>=0} onClick={()=>{ setWeekOff(w=>Math.min(0,w+1)); setReportStats(null); }}>›</button>
              </div>
            )}

            {period==='monthly' && (
              <div style={{ display:'flex', alignItems:'center', gap:4 }}>
                <button className="btn btn-ghost btn-sm" onClick={()=>{ setMonthOff(m=>m-1); setReportStats(null); }}>‹</button>
                <span style={{ fontSize:11.5, color:'var(--text-secondary)', minWidth:140, textAlign:'center' }}>
                  {buildPeriodLabel('monthly',0,monthOff).replace('Month: ','')}
                </span>
                <button className="btn btn-ghost btn-sm" disabled={monthOff>=0} onClick={()=>{ setMonthOff(m=>Math.min(0,m+1)); setReportStats(null); }}>›</button>
              </div>
            )}

            {period==='custom' && (
              <>
                <div className="form-group" style={{ marginBottom:0 }}>
                  <label className="form-label">From</label>
                  <input type="date" className="form-control" value={customFrom} onChange={e=>{ setCustomFrom(e.target.value); setReportStats(null); }} />
                </div>
                <div className="form-group" style={{ marginBottom:0 }}>
                  <label className="form-label">To</label>
                  <input type="date" className="form-control" value={customTo} onChange={e=>{ setCustomTo(e.target.value); setReportStats(null); }} />
                </div>
              </>
            )}

            <button
              className="btn btn-primary"
              disabled={reportLoading||(period==='custom'&&(!customFrom||!customTo))}
              onClick={fetchReport}
            >
              {reportLoading?'⏳ Loading…':'🔄 Generate'}
            </button>
          </div>

          {reportMsg && (
            <div className={`alert ${reportMsg.startsWith('✅')?'alert-success':'alert-error'}`} style={{ marginBottom:14 }}>
              {reportMsg}
            </div>
          )}

          {(reportStats||stats.length>0) && reportMsg.startsWith('✅') && (
            <>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(110px,1fr))', gap:8, marginBottom:16 }}>
                {(reportStats||stats).map(s=>(
                  <div key={s.subjectId} style={{ padding:'8px 10px', background:'var(--bg-inset)', borderRadius:'var(--r-md)', border:`1px solid ${s.percentage>=75?'var(--success-ring)':'var(--danger-ring)'}` }}>
                    <div style={{ fontSize:11, fontWeight:600, color:'var(--text-secondary)', marginBottom:2 }}>{s.subjectCode}</div>
                    <div style={{ fontSize:16, fontWeight:800, color:gc(s.percentage), fontFamily:'JetBrains Mono,monospace' }}>{s.percentage.toFixed(1)}%</div>
                    <div style={{ fontSize:10, color:'var(--text-tertiary)' }}>{s.presentCount}/{s.totalClasses}</div>
                  </div>
                ))}
              </div>
              <div style={{ display:'flex', gap:10, flexWrap:'wrap', alignItems:'center' }}>
                <button onClick={()=>downloadAttendancePDF(buildOpts())}
                  style={{ display:'flex', alignItems:'center', gap:8, padding:'9px 20px', background:'#dc2626', color:'#fff', border:'none', borderRadius:'var(--r-md)', fontWeight:600, fontSize:13, cursor:'pointer', fontFamily:'inherit' }}
                  onMouseEnter={e=>e.currentTarget.style.opacity='.88'} onMouseLeave={e=>e.currentTarget.style.opacity='1'}>
                  📄 Download PDF
                </button>
                <button onClick={()=>downloadAttendanceExcel(buildOpts())}
                  style={{ display:'flex', alignItems:'center', gap:8, padding:'9px 20px', background:'#16a34a', color:'#fff', border:'none', borderRadius:'var(--r-md)', fontWeight:600, fontSize:13, cursor:'pointer', fontFamily:'inherit' }}
                  onMouseEnter={e=>e.currentTarget.style.opacity='.88'} onMouseLeave={e=>e.currentTarget.style.opacity='1'}>
                  📊 Download Excel (.csv)
                </button>
                <div style={{ fontSize:11.5, color:'var(--text-tertiary)' }}>PDF opens print dialog · Excel saves as .csv</div>
              </div>
            </>
          )}

          {!reportMsg && (
            <div style={{ display:'flex', gap:8, alignItems:'center', padding:'10px 14px', background:'var(--bg-inset)', borderRadius:'var(--r-md)', fontSize:12.5, color:'var(--text-tertiary)' }}>
              <span>💡</span>
              <span>Click <strong style={{ color:'var(--text-secondary)' }}>Generate</strong> to fetch date-filtered data, or</span>
              <button onClick={()=>{ setReportStats(stats); setReportMsg('✅ Report ready — choose download format below.'); }}
                className="btn btn-ghost btn-sm" style={{ fontSize:12 }}>
                quick export live stats
              </button>
            </div>
          )}
        </div>
      )}

      {/* Daily detail modal */}
      {showDayDetail && selectedDate && (
        <DailyDetailPanel
          dateStr={selectedDate}
          onClose={()=>setShowDayDetail(false)}
        />
      )}
    </div>
  );
}
