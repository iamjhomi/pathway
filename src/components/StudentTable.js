import React from 'react';

export default function StudentTable({ students = [], onToggleVerify, onChangePathway, onDeleteStudent }) {
  return (
    <div className="student-table">
      <table>
        <thead>
          <tr>
            <th>Registration No</th>
            <th>Student Name</th>
            <th style={{ minWidth: 160 }}>Pathway verify</th>
            <th style={{ width: 90, textAlign: 'center' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {students.map(s => (
            <tr key={s.reg}>
              <td>{s.reg}</td>
              <td>{s.name}</td>
              <td>
                <select value={s.verified ? (s.pathway || 'SE') : 'Not verified'} onChange={e => onChangePathway && onChangePathway(s.reg, e.target.value)}>
                  <option value="SE">SE</option>
                  <option value="NE">NE</option>
                  <option value="Not verified">Not verified</option>
                </select>
              </td>
              <td style={{ textAlign: 'center' }}>
                <button className="btn-delete" onClick={() => onDeleteStudent && onDeleteStudent(s.reg)}>Delete</button>
              </td>
            </tr>
          ))}
          {students.length === 0 && (
            <tr><td colSpan={4} style={{ textAlign: 'center' }}>No students in this batch</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
