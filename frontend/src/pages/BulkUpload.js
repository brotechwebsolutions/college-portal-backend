import React, { useState } from 'react';
import { adminService } from '../services/adminService';

export default function BulkUpload() {
  const [role, setRole] = useState('STUDENT');
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) { alert('Select a file'); return; }
    setLoading(true);
    try {
      const res = await adminService.bulkUpload(file, role);
      setResult(res.data.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Upload failed');
    } finally { setLoading(false); }
  };

  const csvTemplates = {
    STUDENT: 'name,email,phone,departmentId,semester,section,rollNumber,batch\nJohn Doe,john@test.com,9999999999,1,1,A,22A01,2022-26',
    FACULTY: 'name,email,phone,departmentId,designation,qualification\nJane Smith,jane@test.com,8888888888,1,Assistant Professor,M.Tech',
    HOD: 'name,email,phone,departmentId,designation,qualification\nDr. Kumar,kumar@test.com,7777777777,1,Professor,Ph.D',
  };

  return (
    <div style={{ maxWidth: 700 }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24 }}>Bulk User Upload</h1>
      <div className="card" style={{ marginBottom: 20 }}>
        <form onSubmit={handleUpload}>
          <div className="form-group">
            <label>User Role</label>
            <select className="form-control" value={role} onChange={e => setRole(e.target.value)}>
              <option value="STUDENT">Student</option>
              <option value="FACULTY">Faculty</option>
              <option value="HOD">HOD</option>
            </select>
          </div>
          <div className="form-group">
            <label>CSV File</label>
            <input type="file" className="form-control" accept=".csv" onChange={e => setFile(e.target.files[0])} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Uploading...' : '📤 Upload CSV'}
          </button>
        </form>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>CSV Template for {role}</h3>
        <pre style={{ background: '#f8fafc', padding: 12, borderRadius: 8, fontSize: 12, overflow: 'auto' }}>{csvTemplates[role]}</pre>
      </div>

      {result && (
        <div className="card">
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Upload Result</h3>
          <div style={{ display: 'flex', gap: 16, marginBottom: 12 }}>
            <div className="badge badge-success">✅ Success: {result?.success}</div>
            <div className="badge badge-danger">❌ Failed: {result?.failed}</div>
          </div>
          {result?.errors?.length > 0 && (
            <div>
              <h4 style={{ fontSize: 13, color: '#dc2626', marginBottom: 8 }}>Errors:</h4>
              {result?.errors.map((e, i) => <div key={i} style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', padding: '2px 0' }}>{e}</div>)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
