import React, { useState } from 'react';
import './App.css';
import BatchTabs from './components/BatchTabs';
import StudentTable from './components/StudentTable';
import AddStudentForm from './components/AddStudentForm';
import BulkUpload from './components/BulkUpload';

function App() {
  const [batches, setBatches] = useState([
    { id: 'SE-23&NE-24', name: 'SE-23&NE-24', pathways: ['SE','NE'], students: [
      { reg: 'E254785', name: 'MR Jaleel Mohamed Aathil', pathway: 'SE', verified: false },
      { reg: 'E240582', name: 'MR Mohammed Muneerdeen Mohammed Afnan', pathway: 'NE', verified: false },
    ] },
    { id: 'SE-25&NE-25', name: 'SE-25&NE-25', pathways: ['SE','NE'], students: [] },
    { id: 'SE-22&NE23,26', name: 'SE-22&NE23,26', pathways: ['SE','NE'], students: [] },
  ]);

  const [selectedBatchId, setSelectedBatchId] = useState(batches[0].id);
  const [showAddBatch, setShowAddBatch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // all | verified | unverified

  function handleSelectBatch(id) {
    setSelectedBatchId(id);
  }

  function handleAddBatch(newBatch) {
    setBatches(prev => [...prev, { id: newBatch.name, name: newBatch.name, pathways: newBatch.pathways, students: [] }]);
    setShowAddBatch(false);
    setSelectedBatchId(newBatch.name);
  }

  function handleAddStudent(student) {
    setBatches(prev => prev.map(b => b.id === selectedBatchId ? { ...b, students: [...b.students, student] } : b));
  }

  function handleBulkUpload(records = []) {
    if (!records.length) return;
    setBatches(prev => prev.map(b => {
      if (b.id !== selectedBatchId) return b;
      const newStudents = records.map(r => ({ reg: r.reg, name: r.name, pathway: r.pathway || 'SE', verified: false }));
      return { ...b, students: [...b.students, ...newStudents] };
    }));
  }

  function handleToggleAll(checked, visibleRegs = []) {
    setBatches(prev => prev.map(b => {
      if (b.id !== selectedBatchId) return b;
      return { ...b, students: b.students.map(s => visibleRegs.length ? (visibleRegs.includes(s.reg) ? { ...s, verified: checked, pathway: checked ? (s.pathway || 'SE') : '' } : s) : { ...s, verified: checked, pathway: checked ? (s.pathway || 'SE') : '' }) };
    }));
  }

  function handleChangePathway(reg, value) {
    setBatches(prev => prev.map(b => {
      if (b.id !== selectedBatchId) return b;
      return { ...b, students: b.students.map(s => {
        if (s.reg !== reg) return s;
        if (value === 'Not verified') return { ...s, verified: false, pathway: '' };
        return { ...s, verified: true, pathway: value };
      }) };
    }));
  }

  function handleDeleteStudent(reg) {
    if (!window.confirm(`Delete student ${reg}? This cannot be undone.`)) return;
    setBatches(prev => prev.map(b => b.id === selectedBatchId ? { ...b, students: b.students.filter(s => s.reg !== reg) } : b));
  }

  function handleDeleteBatch() {
    if (!window.confirm(`Delete batch ${selectedBatch.name}? This will remove all its students.`)) return;
    setBatches(prev => {
      const next = prev.filter(b => b.id !== selectedBatchId);
      if (!next.length) return prev; // don't delete all
      setSelectedBatchId(next[0].id);
      return next;
    });
  }

  async function handleSave() {
    const payload = {
      batch: selectedBatch.name,
      students: selectedBatch.students.map(s => ({ reg: s.reg, name: s.name, pathway: s.pathway || null, verified: !!s.verified }))
    };
    try {
      const base = process.env.REACT_APP_API_URL || '';
      const res = await fetch(`${base}/api/save-batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`Server responded ${res.status}`);
      // success
      window.alert('Saved to server successfully.');
    } catch (err) {
      // no backend yet or network error — log payload for the developer to copy/paste
      // keep non-invasive UX: notify user and log detailed payload
      // eslint-disable-next-line no-console
      console.log('Save payload (no backend):', payload);
      window.alert('Save failed (no backend). Payload has been logged to the console for later use.');
    }
  }

  function handleToggleVerify(reg) {
    setBatches(prev => prev.map(b => {
      if (b.id !== selectedBatchId) return b;
      return { ...b, students: b.students.map(s => s.reg === reg ? { ...s, verified: !s.verified } : s) };
    }));
  }

  const selectedBatch = batches.find(b => b.id === selectedBatchId) || batches[0];

  // apply search and filter
  const filteredStudents = (selectedBatch.students || []).filter(s => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      if (!(s.reg.toLowerCase().includes(q) || (s.name && s.name.toLowerCase().includes(q)))) return false;
    }
    if (filterStatus === 'verified') return !!s.verified;
    if (filterStatus === 'unverified') return !s.verified;
    return true;
  });

  const filteredRegs = filteredStudents.map(s => s.reg);


  return (
    <div className="App container">
      <h1>Pathway Verification — Admin</h1>
      <BatchTabs batches={batches} selectedId={selectedBatchId} onSelect={handleSelectBatch} onAdd={() => setShowAddBatch(true)} />

      <div className="controls">
        <div className="left">
          <h2>{selectedBatch.name}</h2>
          <div className="search-filter">
            <input placeholder="Search registration or name" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
            <div className="filter-buttons">
              <button className={filterStatus==='all'? 'active':''} onClick={() => setFilterStatus('all')}>All</button>
              <button className={filterStatus==='verified'? 'active':''} onClick={() => setFilterStatus('verified')}>Verified</button>
              <button className={filterStatus==='unverified'? 'active':''} onClick={() => setFilterStatus('unverified')}>Unverified</button>
            </div>
          </div>
        </div>
        <div className="right">
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button onClick={() => handleToggleAll(true, filteredRegs)}>Select visible</button>
            <button onClick={() => handleToggleAll(false, filteredRegs)}>Unselect visible</button>
            <button onClick={handleSave} style={{ background: '#eaf6ff', borderColor: '#cde7ff' }}>Save</button>
            <button style={{ marginLeft: 6, background: '#ffefef', borderColor: '#ffd0d0' }} onClick={handleDeleteBatch}>Delete Batch</button>
          </div>
          {showAddBatch && (
            <div className="modal">
              <div className="modal-content">
                <h3>Add Batch</h3>
                <AddStudentForm isBatchForm onSubmit={(data) => { handleAddBatch({ name: data.reg, pathways: data.pathways || ['SE'] }); }} submitLabel="Create Batch" />
                <button onClick={() => setShowAddBatch(false)}>Close</button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="main">
        <div className="left-col">
          <StudentTable students={filteredStudents} onToggleVerify={handleToggleVerify} onToggleAll={(checked) => handleToggleAll(checked, filteredRegs)} allChecked={filteredStudents.length > 0 && filteredStudents.every(s => s.verified)} onChangePathway={handleChangePathway} onDeleteStudent={handleDeleteStudent} />
        </div>
        <div className="right-col">
          <h3>Bulk Upload CSV</h3>
          <BulkUpload onUpload={handleBulkUpload} />
          <h3 style={{ marginTop: 18 }}>Add Student</h3>
          <AddStudentForm defaultPathway={selectedBatch.pathways && selectedBatch.pathways[0]} onSubmit={handleAddStudent} />
        </div>
      </div>
    </div>
  );
}

export default App;
