import React from 'react';
import './batchtabs.css';

export default function BatchTabs({ batches, selectedId, onSelect, onAdd }) {
  return (
    <div className="batch-tabs">
      <div className="tabs-scroll">
        {batches.map(b => (
          <button key={b.id} className={`tab ${b.id === selectedId ? 'active' : ''}`} onClick={() => onSelect(b.id)}>
            {b.name}
          </button>
        ))}
      </div>
      <button className="tab-add" onClick={onAdd}>+</button>
    </div>
  );
}
