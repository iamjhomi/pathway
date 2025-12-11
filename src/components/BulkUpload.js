import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';

function parseCSV(text) {
  // Very small CSV parser: handles commas and quoted fields
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length);
  if (!lines.length) return [];
  const header = lines[0].split(',').map(h => h.replace(/"/g,'').trim().toLowerCase());
  const idx = {
    reg: header.findIndex(h => /reg|registration|registration no|registration_no/.test(h)),
    name: header.findIndex(h => /name|student name/.test(h)),
    pathway: header.findIndex(h => /pathway|pathway verify|pathway_verify/.test(h)),
  };

  const rows = lines.slice(1).map(line => {
    // naive split supporting simple quoted fields
    const cells = [];
    let cur = '';
    let inQuote = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQuote = !inQuote; continue; }
      if (ch === ',' && !inQuote) { cells.push(cur.trim()); cur = ''; continue; }
      cur += ch;
    }
    if (cur !== '') cells.push(cur.trim());

    return {
      reg: idx.reg >= 0 ? (cells[idx.reg] || '').trim() : (cells[0] || '').trim(),
      name: idx.name >= 0 ? (cells[idx.name] || '').trim() : (cells[1] || '').trim(),
      pathway: idx.pathway >= 0 ? (cells[idx.pathway] || '').trim() : (cells[2] || 'SE').trim(),
    };
  }).filter(r => r.reg);
  return rows;
}

export default function BulkUpload({ onUpload }) {
  const fileRef = useRef();
  const [error, setError] = useState('');
  
  function detectAndDecode(buffer) {
    const bytes = new Uint8Array(buffer);
    // Check for XLSX (PK..)
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
      return { type: 'xlsx' };
    }
    // Check for older XLS OLE header D0 CF 11 E0 A1 B1 1A E1
    if (bytes[0] === 0xD0 && bytes[1] === 0xCF && bytes[2] === 0x11) {
      return { type: 'xls' };
    }

    // BOM detection
    if (bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) {
      const dec = new TextDecoder('utf-8');
      return { type: 'text', text: dec.decode(buffer) };
    }
    if (bytes[0] === 0xFF && bytes[1] === 0xFE) {
      const dec = new TextDecoder('utf-16le');
      return { type: 'text', text: dec.decode(buffer) };
    }
    if (bytes[0] === 0xFE && bytes[1] === 0xFF) {
      const dec = new TextDecoder('utf-16be');
      return { type: 'text', text: dec.decode(buffer) };
    }

    // Try heuristics: decode as utf-8 and utf-16le and pick the one with more printable chars
    const tryDecoders = ['utf-8', 'utf-16le', 'utf-16be'];
    let best = { score: -1, text: null };
    for (const enc of tryDecoders) {
      try {
        const dec = new TextDecoder(enc);
        const text = dec.decode(buffer);
        const printable = (text.match(/[\w\s\p{P}\p{L}]/gu) || []).length;
        const score = printable / Math.max(1, text.length);
        if (score > best.score) best = { score, text };
      } catch (e) {
        // ignore
      }
    }
    return { type: 'text', text: best.text || '' };
  }

  function handleFile(e) {
    setError('');
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const arrayBuffer = reader.result;
        const result = detectAndDecode(arrayBuffer);
        if (result.type === 'xlsx' || result.type === 'xls') {
          // parse with SheetJS
          try {
            const wb = XLSX.read(arrayBuffer, { type: 'array' });
            const first = wb.SheetNames[0];
            const ws = wb.Sheets[first];
            const data = XLSX.utils.sheet_to_json(ws, { defval: '' });
            // map columns to reg, name, pathway
            const mapped = data.map(row => {
              const keys = Object.keys(row);
              const lower = keys.map(k => k.toLowerCase());
              const findKey = (re) => {
                const i = lower.findIndex(h => re.test(h));
                return i >= 0 ? keys[i] : null;
              };
              const regKey = findKey(/reg|registration/);
              const nameKey = findKey(/name|student/);
              const pathwayKey = findKey(/pathway/);
              return {
                reg: regKey ? String(row[regKey]).trim() : '',
                name: nameKey ? String(row[nameKey]).trim() : '',
                pathway: pathwayKey ? String(row[pathwayKey]).trim() : 'SE',
              };
            }).filter(r => r.reg);
            if (!mapped.length) { setError('No rows parsed from Excel sheet'); return; }
            onUpload && onUpload(mapped);
            return;
          } catch (ex) {
            setError('Failed to parse Excel file');
            return;
          }
        }
        const text = result.text || '';
        const rows = parseCSV(text);
        if (!rows.length) { setError('No rows parsed from CSV'); return; }
        onUpload && onUpload(rows);
      } catch (err) {
        setError('Failed to parse CSV');
      }
    };
    reader.readAsArrayBuffer(file);
    // reset input so same file can be uploaded again
    e.target.value = null;
  }

  return (
    <div className="bulk-upload">
      <input type="file" accept=".csv,text/csv,.xlsx,.xls" ref={fileRef} onChange={handleFile} />
      <div style={{ fontSize: 12, color: '#666', marginTop:6 }}>CSV columns: Registration No, Student Name, Pathway (header optional)</div>
      {error && <div style={{ color: 'red' }}>{error}</div>}
    </div>
  );
}
