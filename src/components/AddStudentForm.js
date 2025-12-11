import React, { useState } from 'react';

export default function AddStudentForm({ onSubmit, defaultPathway = 'SE', isBatchForm = false, submitLabel = 'Add Student' }) {
  const [reg, setReg] = useState('');
  const [name, setName] = useState('');
  const [pathway, setPathway] = useState(defaultPathway);

  function handleSubmit(e) {
    e.preventDefault();
    if (!reg) return;
    const payload = isBatchForm ? { reg, pathways: [pathway] } : { reg, name, pathway, verified: false };
    onSubmit && onSubmit(payload);
    setReg(''); setName(''); setPathway(defaultPathway);
  }

  return (
    <form className="add-student-form" onSubmit={handleSubmit}>
      <div className="form-row">
        <label>Registration No</label>
        <input value={reg} onChange={e => setReg(e.target.value)} required />
      </div>
      {!isBatchForm && (
        <div className="form-row">
          <label>Student Name</label>
          <input value={name} onChange={e => setName(e.target.value)} required />
        </div>
      )}
      <div className="form-row">
        <label>Pathway</label>
        <select value={pathway} onChange={e => setPathway(e.target.value)}>
          <option value="SE">SE</option>
          <option value="NE">NE</option>
        </select>
      </div>
      <div className="form-row">
        <button type="submit">{submitLabel}</button>
      </div>
    </form>
  );
}
