// Cycle 50: multi-tab / PWA save-conflict guard.
//
// Two tabs (or a tab + the installed PWA) each hold the whole profile /
// quest state in memory and write the whole object back, so the last
// writer used to erase the other tab's progress wholesale — including a
// stale tab flushing its old state on close over a newer save.
//
// Contract used by study-engine and quest-system:
//  - every save carries a monotonic _rev (+ _writer tab id, _savedAt);
//  - each tab remembers the snapshot it last synced with disk (base);
//  - a `storage` event from another tab is adopted in place when this
//    tab has no unsaved divergence, so the idle tab stays current;
//  - when both tabs diverged, the flush does a 3-way merge
//    (base vs local vs disk) instead of overwriting: counters merge by
//    delta, arrays merge as sets (additions union, deletions honoured),
//    plain objects recurse per key, and only a true scalar conflict
//    falls back to this tab's value.
(function () {
  'use strict';

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }
  function clone(v) {
    return v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  }
  function deepEqual(a, b) {
    if (a === b) return true;
    if (typeof a !== typeof b) return false;
    if (!a || !b || typeof a !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) {
      if (a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) if (!deepEqual(a[i], b[i])) return false;
      return true;
    }
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (const k of ka) {
      if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
      if (!deepEqual(a[k], b[k])) return false;
    }
    return true;
  }
  // Timestamps and absolute settings must not delta-merge: adding both
  // tabs' changes to an expiry/started-at produces nonsense. Counters
  // (xp, yen, stamps, kills, progress...) are the delta-merge win.
  const NO_DELTA_KEY = /(At|_at|expires|started|deadline|until)$|^(level|version|_rev|_savedAt)$/;
  function merge3(base, local, remote, key) {
    if (deepEqual(local, base)) return clone(remote);
    if (deepEqual(remote, base)) return clone(local);
    if (deepEqual(local, remote)) return clone(local);
    const bObj = isPlainObject(base) ? base : (base === undefined ? {} : null);
    if (bObj && isPlainObject(local) && isPlainObject(remote)) {
      const out = {};
      const keys = new Set([
        ...Object.keys(bObj), ...Object.keys(local), ...Object.keys(remote)
      ]);
      for (const k of keys) {
        if (k === '_rev' || k === '_writer' || k === '_savedAt') continue;
        const merged = merge3(bObj[k], local[k], remote[k], k);
        if (merged !== undefined) out[k] = merged;
      }
      return out;
    }
    const bArr = Array.isArray(base) ? base : (base === undefined ? [] : null);
    if (bArr && Array.isArray(local) && Array.isArray(remote)) {
      // 3-way set merge: keep remote, drop what local deleted relative
      // to base, add what local added relative to base.
      const id = (v) => JSON.stringify(v);
      const baseIds = new Set(bArr.map(id));
      const localIds = new Set(local.map(id));
      const out = [];
      const seen = new Set();
      for (const v of remote) {
        const k = id(v);
        if (baseIds.has(k) && !localIds.has(k)) continue; // local deletion
        if (seen.has(k)) continue;
        seen.add(k);
        out.push(clone(v));
      }
      for (const v of local) {
        const k = id(v);
        if (baseIds.has(k) || seen.has(k)) continue; // only local additions
        seen.add(k);
        out.push(clone(v));
      }
      return out;
    }
    if (typeof base === 'number' && typeof local === 'number'
      && typeof remote === 'number'
      && Number.isFinite(base) && Number.isFinite(local) && Number.isFinite(remote)
      && !NO_DELTA_KEY.test(key || '')) {
      return base + (local - base) + (remote - base);
    }
    // True scalar conflict (both changed differently): this tab wins,
    // matching the player's most recent action in front of them.
    return clone(local);
  }
  function revOf(obj) {
    const r = obj && Number(obj._rev);
    return Number.isFinite(r) && r > 0 ? Math.floor(r) : 0;
  }
  // Cycle 66: quota-resilient write. The old order wrote *_bak first,
  // so a full quota failed on the backup copy and the current
  // progress was never even attempted. Progress wins now: write the
  // main key first (setItem is atomic, so a quota throw leaves the
  // old main intact), then refresh the backup best-effort. If the
  // main write itself hits the quota, reclaim this key's corrupt
  // quarantine copies and retry; as a last resort sacrifice the
  // stale backup (one generation old) rather than lose the newest
  // progress. Returns { ok, backup, degraded } — degraded means the
  // save landed but the backup could not be refreshed/kept.
  function writeWithBackup(storage, key, raw, prev, prevValid) {
    const bakKey = key + '_bak';
    const trySet = (k, v) => {
      try { storage.setItem(k, v); return true; } catch (e) { return false; }
    };
    let degraded = false;
    if (!trySet(key, raw)) {
      // Reclaim quarantine copies for this key only.
      try {
        const prefix = key + '_corrupt_';
        const doomed = [];
        for (let i = 0; i < storage.length; i++) {
          const k = storage.key(i);
          if (k && k.indexOf(prefix) === 0) doomed.push(k);
        }
        doomed.forEach((k) => { try { storage.removeItem(k); } catch (e) {} });
      } catch (e) { /* storage unavailable */ }
      if (!trySet(key, raw)) {
        try { storage.removeItem(bakKey); } catch (e) {}
        degraded = true;
        if (!trySet(key, raw)) return { ok: false, backup: false, degraded: true };
        return { ok: true, backup: false, degraded: true };
      }
    }
    let backup = false;
    if (prev && prev !== raw && prevValid) {
      backup = trySet(bakKey, prev);
      if (!backup) degraded = true;
    }
    return { ok: true, backup, degraded };
  }
  function replaceInPlace(target, source) {
    for (const k of Object.keys(target)) {
      if (!Object.prototype.hasOwnProperty.call(source, k)) delete target[k];
    }
    Object.assign(target, source);
  }
  function newTabId() {
    return 'tab-' + Date.now().toString(36) + '-'
      + Math.floor(Math.random() * 0xffffffff).toString(36);
  }

  window.KotobaSaveSync = {
    isPlainObject, clone, deepEqual, merge3, revOf, replaceInPlace, newTabId,
    writeWithBackup
  };
})();
