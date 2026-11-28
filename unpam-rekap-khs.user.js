// ==UserScript==
// @name         UNPAM Rekap KHS & Kehadiran
// @namespace    unpam-rekap
// @version      2.1
// @description  Rekap nilai (KHS) & kehadiran milik sendiri, semua semester sekali klik + deteksi matkul berisiko ngulang. Read-only, data lokal.
// @match        https://my.unpam.ac.id/*
// @run-at       document-start
// @grant        none
// @homepageURL  https://github.com/NullIvy/unpam-rekap-khs
// @downloadURL  https://raw.githubusercontent.com/NullIvy/unpam-rekap-khs/main/unpam-rekap-khs.user.js
// @updateURL    https://raw.githubusercontent.com/NullIvy/unpam-rekap-khs/main/unpam-rekap-khs.user.js
// @license      MIT
// ==/UserScript==
(function () {
  'use strict';
  const KEY = 'unpamRekap.v2';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { sem: {}, api: {} }; } catch (e) { return { sem: {}, api: {} }; } };
  const save = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  // ---------- 1) Log endpoint (read-only) buat upgrade ke mode API nanti ----------
  const WANT = /khs|nilai|presensi|kehadiran|transkrip|ipk|ips|rangkuman|semester/i;
  const keep = (url, json) => { const d = load(); d.api[String(url).split('?')[0]] = { at: Date.now(), sample: JSON.stringify(json).slice(0, 3000) }; save(d); };
  const of = window.fetch;
  window.fetch = async function (input) {
    const res = await of.apply(this, arguments);
    try { const u = String((input && input.url) || input); if (WANT.test(u)) res.clone().json().then(j => keep(u, j)).catch(() => {}); } catch (e) {}
    return res;
  };
  const oo = XMLHttpRequest.prototype.open, os = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, u) { this.__u = u; return oo.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function () {
    this.addEventListener('load', () => { try { if (WANT.test(String(this.__u))) keep(this.__u, JSON.parse(this.responseText)); } catch (e) {} });
    return os.apply(this, arguments);
  };

  // ---------- 2) Baca tabel KHS ----------
  const BOBOT = { 'A': 4, 'A-': 3.75, 'B+': 3.5, 'B': 3, 'B-': 2.75, 'C+': 2.5, 'C': 2, 'C-': 1.75, 'D': 1, 'E': 0 };
  const T = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const nf = (s) => { const n = parseFloat(String(s).replace(',', '.')); return isNaN(n) ? null : n; };

  function khsTable() { return [...document.querySelectorAll('table')].find(t => /NAMA MATA KULIAH/i.test(T(t)) && /SKS/i.test(T(t))); }
  function readKhsTable() {
    const table = khsTable(); if (!table) return null;
    const heads = [...table.querySelectorAll('thead th')].map(T).map(s => s.toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim());
    const col = (re) => heads.findIndex(h => re.test(h));
    let ix = { kode: col(/KODE/), nama: col(/NAMA/), sks: col(/\bSKS\b/), hadir: col(/KEHADIRAN/), tugas: col(/TUGAS/), uts: col(/\bUTS\b/), uas: col(/\bUAS\b/), nilai: col(/^NILAI\b|\bNILAI$/), mutu: col(/MUTU/) };
    // fallback urutan kolom KHS UNPAM: kode,nama,sks,hadir,tugas,quiz,proyek,partisipatif,uts,uas,nilai,mutu
    if (ix.sks < 0 || ix.nilai < 0) ix = { kode: 0, nama: 1, sks: 2, hadir: 3, tugas: 4, uts: 8, uas: 9, nilai: 10, mutu: 11 };
    window.__rkHeads = heads;
    const rows = [];
    table.querySelectorAll('tbody tr').forEach(tr => {
      const td = [...tr.querySelectorAll('td')].map(T);
      if (td.length < 6 || !td[ix.kode] || /^IPS/i.test(td[0])) return;
      const huruf = (td[ix.nilai] || '').toUpperCase().trim();
      rows.push({ kode: td[ix.kode], nama: td[ix.nama], sks: nf(td[ix.sks]) || 0, hadir: nf(td[ix.hadir]) ?? 0,
        tugas: nf(td[ix.tugas]), uts: nf(td[ix.uts]), uas: nf(td[ix.uas]), nilai: huruf || '-',
        bobot: huruf in BOBOT ? BOBOT[huruf] : null, mutu: nf(td[ix.mutu]) });
    });
    const ipsTxt = (T(table).match(/IPS\s*([\d.,]+)/i) || [])[1];
    return { rows, ipsPortal: ipsTxt ? nf(ipsTxt) : null, sig: rows.map(r => r.kode + r.nilai + r.uts + r.uas).join('|') };
  }

  // ---------- 3) Dropdown semester: native <select> atau custom (Vuetify/MUI/etc) ----------
  function nativeSelect() {
    return [...document.querySelectorAll('select')].find(s => [...s.options].some(o => /semester|\d{4}/i.test(o.text)));
  }
  function customTrigger() {
    return [...document.querySelectorAll('[role="combobox"], [role="button"], .v-select, .v-input, [class*="select"]')]
      .find(el => /pilih semester|semester/i.test(T(el)) && el.getBoundingClientRect().width > 0 && T(el).length < 80);
  }
  const visibleOptions = () => [...document.querySelectorAll('[role="option"], .v-list-item, li[class*="option"], [class*="menuItem"], [class*="option"]')]
    .filter(o => o.getBoundingClientRect().height > 0 && T(o) && !/pilih semester/i.test(T(o)));

  async function listSemesters() {
    const s = nativeSelect();
    if (s) return { mode: 'native', items: [...s.options].filter(o => o.value && !/pilih/i.test(o.text)).map(o => ({ label: o.text.trim(), value: o.value })) };
    const trig = customTrigger(); if (!trig) return null;
    trig.click(); (trig.querySelector('input') || trig).dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    for (let i = 0; i < 20 && !visibleOptions().length; i++) await sleep(150);
    const items = visibleOptions().map(o => ({ label: T(o) }));
    document.body.click(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(200);
    return items.length ? { mode: 'custom', items } : null;
  }

  async function pickSemester(mode, item) {
    if (mode === 'native') {
      const s = nativeSelect(); s.value = item.value;
      s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      const trig = customTrigger(); trig.click(); (trig.querySelector('input') || trig).dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      for (let i = 0; i < 20 && !visibleOptions().length; i++) await sleep(150);
      const opt = visibleOptions().find(o => T(o) === item.label); if (!opt) throw new Error('opsi tidak ketemu: ' + item.label);
      opt.click();
    }
    // klik tombol tampil/cari kalau ada (bukan CETAK)
    const go = [...document.querySelectorAll('button')].find(b => /^(tampil|tampilkan|lihat|cari|proses)$/i.test(T(b)));
    if (go) go.click();
  }

  async function waitTable(prevSig) {
    for (let i = 0; i < 50; i++) { // max ~10 dtk
      await sleep(200);
      const r = readKhsTable();
      if (r && r.rows.length && r.sig !== prevSig) { await sleep(400); return readKhsTable(); }
    }
    return readKhsTable(); // bisa jadi semester ini isinya sama/kosong
  }

  // ---------- 4) Hitung IP + deteksi risiko ngulang ----------
  function hitungIP(rows) {
    const d = rows.filter(r => r.bobot !== null);
    const sks = d.reduce((a, r) => a + r.sks, 0), mutu = d.reduce((a, r) => a + r.sks * r.bobot, 0);
    return { sksDinilai: sks, ip: sks ? +(mutu / sks).toFixed(2) : null };
  }

  // Satu matkul bisa muncul di beberapa semester (ngulang) -> pakai nilai terbaik untuk IPK
  function bestPerMatkul(sems) {
    const m = {};
    sems.forEach(([lab, s], si) => s.rows.forEach(r => {
      const k = r.kode || r.nama; const prev = m[k];
      const better = !prev || (r.bobot ?? -1) > (prev.bobot ?? -1) || (r.bobot === prev.bobot && si > prev.si);
      if (better) m[k] = { ...r, sem: lab, si, history: (prev?.history || []).concat([{ sem: lab, nilai: r.nilai }]) };
      else prev.history.push({ sem: lab, nilai: r.nilai });
    }));
    return Object.values(m);
  }

  function risiko(r, maxHadirSem) {
    const out = [];
    if (r.nilai === 'E') out.push(['🔴', 'Nilai E: wajib ulang']);
    else if (r.nilai === 'D') out.push(['🔴', 'Nilai D: umumnya harus ulang / tidak lulus syarat']);
    else if (/^C-?$/.test(r.nilai)) out.push(['🟠', 'Nilai ' + r.nilai + ': bisa diperbaiki (cek aturan maks. C/C- prodi)']);
    if (r.bobot === null) { // semester berjalan / nilai belum keluar
      const semuaNol = !r.hadir && !r.tugas && !r.uts && !r.uas;
      if (semuaNol) out.push(['⚪', 'Nilai belum keluar (cek kuesioner/pembayaran)']);
      else {
        if (r.uts !== null && r.uts < 50) out.push(['🟠', 'UTS ' + r.uts + ' (<50)']);
        if (r.uas !== null && r.uas > 0 && r.uas < 50) out.push(['🟠', 'UAS ' + r.uas + ' (<50)']);
        if (r.current && maxHadirSem > 0 && r.hadir < maxHadirSem * 0.75) out.push(['🟠', 'Kehadiran ' + r.hadir + ' (kurang dari 75% dibanding matkul lain)']);
      }
    }
    return out;
  }

  // ---------- 5) UI ----------
  function mountUI() {
    if (document.getElementById('unpam-rekap')) return;
    const C = { bg: '#0B3954', card: '#12303F', line: '#21506a', text: '#EAF7F6', dim: '#9fc2cc', gold: '#F4E4C1', ocean: '#087E8B', ok: '#5fd0a0', bad: '#ff8a75', warn: '#ffc46b' };
    const fab = document.createElement('button');
    fab.textContent = '📊'; fab.title = 'Rekap KHS';
    fab.style.cssText = `position:fixed;right:20px;bottom:20px;width:52px;height:52px;border-radius:50%;border:0;z-index:2147483646;cursor:pointer;font-size:22px;background:linear-gradient(135deg,${C.ocean},${C.bg});color:#fff;box-shadow:0 8px 24px #0006`;
    const p = document.createElement('div'); p.id = 'unpam-rekap';
    p.style.cssText = `position:fixed;right:20px;bottom:84px;width:560px;max-width:95vw;max-height:82vh;z-index:2147483647;display:none;flex-direction:column;background:${C.bg};color:${C.text};border-radius:16px;overflow:hidden;box-shadow:0 24px 60px #0008;font:13px/1.5 -apple-system,system-ui,sans-serif`;
    const btn = (id, t, primary) => `<button id="${id}" style="${primary ? `background:${C.gold};color:#12303F;font-weight:700` : `background:#ffffff22;color:#fff`};border:0;border-radius:8px;padding:6px 10px;cursor:pointer">${t}</button>`;
    p.innerHTML = `<div style="display:flex;align-items:center;gap:6px;padding:12px 14px;background:${C.ocean}">
        <b style="flex:1">📊 Rekap KHS</b>${btn('rk-all', '⚡ Tarik semua semester', true)}${btn('rk-save', '+ Semester ini')}</div>
      <div id="rk-st" style="padding:0 14px;font-size:12px;color:${C.dim}"></div>
      <div id="rk-b" style="padding:12px 14px;overflow:auto"></div>`;
    document.body.append(fab, p);
    fab.onclick = () => { p.style.display = p.style.display === 'none' ? 'flex' : 'none'; render(); };
    const B = p.querySelector('#rk-b'), ST = p.querySelector('#rk-st');
    const status = (m, c) => { ST.style.color = c || C.dim; ST.style.padding = m ? '8px 14px 0' : '0 14px'; ST.textContent = m || ''; };
    const onKhsPage = () => !!khsTable() || !!nativeSelect() || !!customTrigger();

    p.querySelector('#rk-all').onclick = async () => {
      if (!onKhsPage()) return status('Buka menu Akademik → KHS dulu, baru klik tombol ini.', C.bad);
      const b = p.querySelector('#rk-all'); b.disabled = true;
      try {
        status('Membaca daftar semester…');
        const list = await listSemesters();
        if (!list || !list.items.length) throw new Error('Dropdown semester tidak terbaca. Pakai "+ Semester ini" manual.');
        const d = load(); let ok = 0;
        for (let i = 0; i < list.items.length; i++) {
          const it = list.items[i];
          status(`(${i + 1}/${list.items.length}) ${it.label}…`);
          const prev = readKhsTable()?.sig || '';
          await pickSemester(list.mode, it);
          let r = await waitTable(prev);
          if (!r || r.sig === prev) { await pickSemester(list.mode, it); r = await waitTable(prev); }
          if (r && r.rows.length) { d.sem[it.label] = { at: Date.now(), order: i, rows: r.rows, ipsPortal: r.ipsPortal }; ok++; save(d); }
          await sleep(500); // jeda sopan ke server
        }
        status(`✓ ${ok}/${list.items.length} semester tersimpan. Kolom: ${(window.__rkHeads||[]).join(' | ')}`, ok < list.items.length ? C.warn : C.ok); render();
      } catch (e) { status('Gagal: ' + e.message, C.bad); }
      b.disabled = false;
    };

    p.querySelector('#rk-save').onclick = () => {
      const r = readKhsTable();
      if (!r || !r.rows.length) return status('Tabel KHS belum kebaca. Pilih semester dulu sampai tabel muncul.', C.bad);
      const label = prompt('Label semester ini:', ''); if (!label) return;
      const d = load(); d.sem[label] = { at: Date.now(), order: 99, rows: r.rows, ipsPortal: r.ipsPortal }; save(d);
      status(`✓ ${label} tersimpan`, C.ok); render();
    };

    function render() {
      const d = load();
      const key = (l) => { const m = l.match(/(\d{4})\s*\/\s*\d{4}/); const y = m ? +m[1] : 0; return y * 10 + (/genap/i.test(l) ? 2 : 1); };
      const sems = Object.entries(d.sem).sort((a, b) => key(a[0]) - key(b[0]));
      if (!sems.length) {
        B.innerHTML = `<p style="color:${C.dim};line-height:1.7">Buka <b>Akademik → KHS</b>, lalu klik <b>⚡ Tarik semua semester</b>. Script ganti semester satu per satu, baca tabelnya, lalu rekap di sini.<br><br>Kalau dropdown-nya nggak kebaca otomatis, pilih semester manual lalu klik <b>+ Semester ini</b>.</p>`;
        return;
      }
      const lastLab = sems.length ? sems[sems.length - 1][0] : null;
      const best = bestPerMatkul(sems).map(r => ({ ...r, current: r.sem === lastLab }));
      const ipk = hitungIP(best);
      const card = (k, v, c) => `<div style="flex:1;background:${C.card};border-radius:10px;padding:8px 10px"><div style="font-size:11px;color:${C.dim}">${k}</div><b style="font-size:17px;${c ? 'color:' + c : ''}">${v}</b></div>`;
      const th = (t) => `<th style="text-align:left;padding:6px 8px;color:${C.gold};font-size:11px;border-bottom:1px solid ${C.line};white-space:nowrap">${t}</th>`;
      const td = (t, c) => `<td style="padding:6px 8px;border-bottom:1px solid ${C.line}55;vertical-align:top;${c ? 'color:' + c : ''}">${t}</td>`;

      // risiko: cek semua matkul (pakai nilai terbaik kalau sudah diulang)
      const maxHadir = {}; sems.forEach(([lab, s]) => { maxHadir[lab] = Math.max(0, ...s.rows.map(r => r.hadir || 0)); });
      const flagged = best.map(r => ({ r, f: risiko(r, maxHadir[r.sem] || 0) })).filter(x => x.f.length);
      const merah = flagged.filter(x => x.f.some(f => f[0] === '🔴'));
      const sksUlang = merah.reduce((a, x) => a + x.r.sks, 0);

      B.innerHTML = `<div style="display:flex;gap:8px;margin-bottom:10px">
          ${card('IPK (hitungan)', ipk.ip ?? '-')}${card('SKS lulus dinilai', ipk.sksDinilai)}${card('Wajib ulang', merah.length + ' matkul', merah.length ? C.bad : C.ok)}</div>

        <div style="background:${C.card};border-radius:10px;padding:10px 12px;margin-bottom:10px">
          <b style="color:${C.gold}">⚠️ Kemungkinan ngulang / perlu perhatian</b>
          ${flagged.length ? `<table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:6px"><thead><tr>${th('Matkul')}${th('SKS')}${th('Semester')}${th('Catatan')}</tr></thead>
            <tbody>${flagged.sort((a, b) => (a.f[0][0] === '🔴' ? 0 : 1) - (b.f[0][0] === '🔴' ? 0 : 1)).map(x => `<tr>${td(x.r.nama)}${td(x.r.sks)}${td(x.r.sem)}${td(x.f.map(f => f[0] + ' ' + f[1]).join('<br>'))}</tr>`).join('')}</tbody></table>
            <div style="font-size:11px;color:${C.dim};margin-top:6px">${sksUlang ? `Total SKS yang harus diulang: <b>${sksUlang}</b>. ` : ''}Matkul yang sudah diulang dengan nilai lebih baik otomatis hilang dari daftar ini.</div>`
          : `<div style="color:${C.ok};margin-top:4px">✓ Tidak ada matkul berisiko.</div>`}
        </div>

        <div style="border:1px solid ${C.line};border-radius:10px;overflow:auto;margin-bottom:10px"><table style="width:100%;border-collapse:collapse;font-size:12px">
          <thead><tr>${th('Semester')}${th('Matkul')}${th('SKS')}${th('IPS')}${th('IPS portal')}</tr></thead>
          <tbody>${sems.map(([lab, s]) => { const ip = hitungIP(s.rows); return `<tr>${td(lab)}${td(s.rows.length)}${td(s.rows.reduce((a, r) => a + r.sks, 0))}${td(ip.ip ?? '-')}${td(s.ipsPortal ?? '-', s.ipsPortal !== null && s.ipsPortal < 2 ? C.bad : '')}</tr>`; }).join('')}</tbody></table></div>
        ${sems.filter(([l, s]) => s.ipsPortal !== null && s.ipsPortal < 2 && l !== lastLab).map(([l, s]) => `<div style="background:#ff8a7522;border:1px solid ${C.bad};border-radius:8px;padding:8px 10px;margin-bottom:8px;font-size:12px">🔴 <b>${l}</b>: IPS portal ${s.ipsPortal}. Cek ke akademik: nilai belum dipublish / kuesioner belum diisi bisa kehitung E.</div>`).join('')}

        ${sems.map(([lab, s]) => `<details style="margin:6px 0;background:${C.card};border-radius:10px;padding:8px 10px"><summary style="cursor:pointer;font-weight:600">${lab}</summary>
          <table style="width:100%;border-collapse:collapse;font-size:11.5px;margin-top:6px"><thead><tr>${th('Matkul')}${th('SKS')}${th('Hadir')}${th('Tugas')}${th('UTS')}${th('UAS')}${th('Nilai')}</tr></thead>
          <tbody>${s.rows.map(r => `<tr>${td(r.nama)}${td(r.sks)}${td(r.hadir)}${td(r.tugas ?? '-')}${td(r.uts ?? '-')}${td(r.uas ?? '-')}${td(r.nilai, r.bobot !== null && r.bobot <= 1 ? C.bad : r.bobot >= 3 ? C.ok : '')}</tr>`).join('')}</tbody></table>
          <button data-del="${lab}" style="margin-top:6px;background:none;border:1px solid ${C.line};color:${C.dim};border-radius:6px;padding:3px 8px;cursor:pointer;font-size:11px">Hapus</button></details>`).join('')}

        <div style="display:flex;gap:8px;margin-top:10px">
          <button id="rk-csv" style="flex:1;background:${C.card};color:${C.text};border:1px solid ${C.line};border-radius:8px;padding:8px;cursor:pointer">⬇️ CSV</button>
          <button id="rk-api" style="flex:1;background:${C.card};color:${C.text};border:1px solid ${C.line};border-radius:8px;padding:8px;cursor:pointer">📋 Log API (${Object.keys(d.api).length})</button>
          <button id="rk-reset" style="background:none;color:${C.dim};border:1px solid ${C.line};border-radius:8px;padding:8px;cursor:pointer">Reset</button></div>
        <div style="font-size:10.5px;color:${C.dim};margin-top:8px">IPK dihitung dari nilai terbaik tiap matkul (A=4 … E=0) × SKS. Aturan ngulang tiap prodi bisa beda, jadi anggap ini peringatan dini, cek tetap ke prodi / PA.</div>`;

      B.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (!confirm('Hapus ' + b.dataset.del + '?')) return; const x = load(); delete x.sem[b.dataset.del]; save(x); render(); });
      B.querySelector('#rk-reset').onclick = () => { if (confirm('Hapus semua data rekap?')) { save({ sem: {}, api: {} }); render(); } };
      B.querySelector('#rk-csv').onclick = () => {
        const head = ['Semester', 'Kode', 'Matkul', 'SKS', 'Kehadiran', 'Tugas', 'UTS', 'UAS', 'Nilai', 'Bobot', 'Catatan'];
        const lines = [head.join(',')];
        sems.forEach(([lab, s]) => s.rows.forEach(r => lines.push([lab, r.kode, r.nama, r.sks, r.hadir, r.tugas ?? '', r.uts ?? '', r.uas ?? '', r.nilai, r.bobot ?? '', risiko(r, maxHadir[lab]).map(f => f[1]).join('; ')].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))));
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv' })), download: 'rekap-khs-unpam.csv' }); a.click();
      };
      B.querySelector('#rk-api').onclick = async () => {
        const list = Object.keys(d.api).map(u => u.replace(/^https?:\/\/[^/]+/, '')).join('\n');
        await navigator.clipboard.writeText(list || '(kosong)'); status('Daftar endpoint dicopy.', C.ok);
      };
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountUI); else mountUI();
})();
