(function () {
  'use strict';

  // App 版本：每次出新版，呢度同 sw.js 嘅 CACHE_NAME 一齊改（v1、v2、v3…）
  const APP_VERSION = 'v16';

  // ---------- State ----------
  let currentDate = formatDate(new Date());
  let data = loadAllData();
  let currentSlotId = null;
  let showPlantBreakdown = false;
  let showReturnedDetail = false;
  let selectMode = false;
  let sortMode = false;
  let selectedTruckIds = new Set();
  let selectionSlotKey = '';

  // ---------- DOM ----------
  const el = {
    dateInput: document.getElementById('current-date'),
    slotTabs: document.getElementById('slot-tabs'),
    btnAddSlot: document.getElementById('btn-add-slot'),
    slotNameDisplay: document.getElementById('slot-name-display'),
    displayTarget: document.getElementById('display-target'),
    displaySpec: document.getElementById('display-spec'),
    displayStartTime: document.getElementById('display-start-time'),
    
    totalArrived: document.getElementById('total-arrived'),
    totalRemaining: document.getElementById('total-remaining'),
    trucksNeeded: document.getElementById('trucks-needed'),
    progressFill: document.getElementById('progress-fill'),
    progressText: document.getElementById('progress-text'),
    
    etaBanner: document.getElementById('eta-banner'),
    etaDuration: document.getElementById('eta-duration'),
    etaFinishTime: document.getElementById('eta-finish-time'),
    etaDetail: document.getElementById('eta-detail'),
    specBreakdown: document.getElementById('spec-breakdown'),
    specBreakdownList: document.getElementById('spec-breakdown-list'),
    plantBreakdown: document.getElementById('plant-breakdown'),
    btnTogglePlant: document.getElementById('btn-toggle-plant'),
    btnSelectMode: document.getElementById('btn-select-mode'),
    selectionPanel: document.getElementById('selection-panel'),
    btnSortMode: document.getElementById('btn-sort-mode'),
    sortPanel: document.getElementById('sort-panel'),
    returnedBreakdown: document.getElementById('returned-breakdown'),
    returnedBreakdownList: document.getElementById('returned-breakdown-list'),
    btnToggleReturned: document.getElementById('btn-toggle-returned'),

    // Inputs
    truckPlate: document.getElementById('truck-plate'),
    truckVolume: document.getElementById('truck-volume'),
    truckMixTime: document.getElementById('truck-mix-time'),
    truckTime: document.getElementById('truck-time'),
    truckBodyNumber: document.getElementById('truck-body-number'),
    truckSlump: document.getElementById('truck-slump'),
    truckRemark: document.getElementById('truck-remark'),
    truckSpec: document.getElementById('truck-spec'),
    
    btnAdd: document.getElementById('btn-add-truck'),
    truckList: document.getElementById('truck-list'),
    emptyState: document.getElementById('empty-state'),
    
    // Header buttons
    btnReport: document.getElementById('btn-report'),
    btnExportCsv: document.getElementById('btn-export-csv'),
    btnBackup: document.getElementById('btn-backup'),
    
    // Settings Modal
    settingsModal: document.getElementById('settings-modal'),
    btnCloseSettings: document.getElementById('btn-close-settings'),
    settingName: document.getElementById('setting-name'),
    settingTarget: document.getElementById('setting-target'),
    settingSpec: document.getElementById('setting-spec'),
    settingCapacity: document.getElementById('setting-capacity'),
    settingStartTime: document.getElementById('setting-start-time'),
    btnSaveSettings: document.getElementById('btn-save-settings'),
    btnDeleteSlot: document.getElementById('btn-delete-slot'),
    
    // Edit Modal
    editModal: document.getElementById('edit-modal'),
    btnCloseEdit: document.getElementById('btn-close-edit'),
    editId: document.getElementById('edit-id'),
    editPlate: document.getElementById('edit-plate'),
    editVolume: document.getElementById('edit-volume'),
    editMixTime: document.getElementById('edit-mix-time'),
    editTime: document.getElementById('edit-time'),
    editCompletedTime: document.getElementById('edit-completed-time'),
    editBodyNumber: document.getElementById('edit-body-number'),
    editSlump: document.getElementById('edit-slump'),
    editRemark: document.getElementById('edit-remark'),
    editSpec: document.getElementById('edit-spec'),
    editPlant: document.getElementById('edit-plant'),
    btnSaveEdit: document.getElementById('btn-save-edit'),

    // Report Modal
    reportModal: document.getElementById('report-modal'),
    btnCloseReport: document.getElementById('btn-close-report'),
    btnCloseReportBottom: document.getElementById('btn-close-report-bottom'),
    reportContent: document.getElementById('report-content'),

    // Backup Modal
    backupModal: document.getElementById('backup-modal'),
    btnCloseBackup: document.getElementById('btn-close-backup'),
    btnDownloadBackup: document.getElementById('btn-download-backup'),
    importFile: document.getElementById('import-file'),
    
    // Date Nav
    btnPrev: document.getElementById('btn-prev-day'),
    btnNext: document.getElementById('btn-next-day'),
    btnToday: document.getElementById('btn-today'),
    btnClearDay: document.getElementById('btn-clear-day'),

    // QR Code
    btnScanQr: document.getElementById('btn-scan-qr'),
    btnPhotoQr: document.getElementById('btn-photo-qr'),
    qrPhotoInput: document.getElementById('qr-photo-input'),
    ocrPhotoInput: document.getElementById('ocr-photo-input'),
    cameraModal: document.getElementById('camera-modal'),
    btnCloseCamera: document.getElementById('btn-close-camera'),
    btnCameraPhoto: document.getElementById('btn-camera-photo'),
    qrVideo: document.getElementById('qr-video'),
    cameraStatus: document.getElementById('camera-status'),

    // Toast
    toast: document.getElementById('toast'),
    photoCancelBar: document.getElementById('photo-cancel-bar'),
    photoCancelText: document.getElementById('photo-cancel-text'),
    btnCancelPhoto: document.getElementById('btn-cancel-photo'),
  };

  // ---------- Helpers ----------
  function formatDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseDate(str) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function timeDiffMinutes(start, end) {
    if (!start || !end) return 0;
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    let diff = (eh * 60 + em) - (sh * 60 + sm);
    if (diff < 0) diff += 24 * 60;
    return diff;
  }

  function formatDuration(mins) {
    if (mins < 60) return `${Math.round(mins)} 分鐘`;
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    return `${h} 小時 ${m} 分鐘`;
  }

  function addMinutesToTime(timeStr, mins) {
    const [h, m] = timeStr.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m + mins, 0, 0);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function nowTimeString() {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function csvCell(value) {
    const text = String(value == null ? '' : value);
    return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    
    if (el.toast.timeoutId) {
      clearTimeout(el.toast.timeoutId);
    }
    
    el.toast.timeoutId = setTimeout(() => {
      el.toast.classList.remove('show');
    }, 2000);
  }

  function loadAllData() {
    try {
      const raw = localStorage.getItem('concreteProgress');
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function saveAllData() {
    localStorage.setItem('concreteProgress', JSON.stringify(data));
  }

  function getDayData(dateStr) {
    if (!data[dateStr]) {
      data[dateStr] = { slots: [], currentSlotId: null };
    }
    
    let day = data[dateStr];

    if (!day.slots && day.trucks) {
      const legacySlot = {
        id: generateId(),
        name: '槽 1',
        target: day.target || null,
        spec: day.spec || '',
        capacity: day.capacity || null,
        trucks: day.trucks || []
      };
      day = { slots: [legacySlot], currentSlotId: legacySlot.id };
      data[dateStr] = day;
    }

    day.slots.forEach(slot => {
      if (!slot.trucks) slot.trucks = [];
      if (slot.startTime === undefined) slot.startTime = '';
      slot.trucks.forEach(t => {
        if (t.spec === undefined) {
          let recoveredSpec = '';
          let recoveredCumulative = null;
          if (t.qrRaw) {
            const qrLines = String(t.qrRaw).replace(/\r/g, '').split('\n').map(line => line.trim());
            recoveredSpec = qrLines[11] || '';
            const cum = parseFloat(qrLines[7]);
            if (!isNaN(cum)) recoveredCumulative = cum;
          }
          t.spec = recoveredSpec || slot.spec || '';
          if (t.cumulativeVolume === undefined && recoveredCumulative !== null) t.cumulativeVolume = recoveredCumulative;
        }
        if (t.plate === undefined) t.plate = '';
        if (t.mixTime === undefined) t.mixTime = '';
        if (t.completedTime === undefined) t.completedTime = null;
        if (t.cubes === undefined) t.cubes = 0; // 舊資料保留，唔再顯示
        if (t.bodyNumber === undefined) t.bodyNumber = '';
        if (t.slump === undefined) t.slump = '';
        if (t.remark === undefined) t.remark = '';
        if (t.deliveryNote === undefined) t.deliveryNote = '';
        if (t.cumulativeVolume === undefined) t.cumulativeVolume = null;
        if (t.productCode === undefined) t.productCode = '';
        if (t.source === undefined) t.source = '';
        if (t.returned === undefined) t.returned = false;
        if (t.returnedTime === undefined) t.returnedTime = null;
        if (t.plant === undefined) t.plant = '';
      });
    });

    if (day.slots.length === 0) {
      const newSlot = createNewSlotObj(day.slots.length + 1);
      day.slots.push(newSlot);
      day.currentSlotId = newSlot.id;
    }

    if (!day.currentSlotId || !day.slots.find(s => s.id === day.currentSlotId)) {
      day.currentSlotId = day.slots[0].id;
    }

    return day;
  }

  function createNewSlotObj(index) {
    return {
      id: generateId(),
      name: `槽 ${index}`,
      target: null,
      spec: '',
      capacity: null,
      startTime: '',
      trucks: []
    };
  }

  function getCurrentSlot() {
    const day = getDayData(currentDate);
    return day.slots.find(s => s.id === day.currentSlotId);
  }


  function normalizeSpec(spec) {
    return String(spec || '').trim().replace(/\s+/g, ' ');
  }

  function groupTrucksBySpec(trucks) {
    const groups = [];
    const byKey = new Map();
    (trucks || []).forEach(t => {
      const spec = normalizeSpec(t.spec) || '未註明規格';
      const key = spec.toUpperCase();
      if (!byKey.has(key)) {
        const group = { spec, volume: 0, count: 0 };
        byKey.set(key, group);
        groups.push(group);
      }
      const group = byKey.get(key);
      group.volume += Number(t.volume) || 0;
      group.count += 1;
    });
    return groups;
  }
  window.__groupTrucksBySpec = groupTrucksBySpec;

  // 送貨單編號第一個字分廠：T = 大埔廠，G = 青衣廠
  // 修改記錄入面手動揀咗廠別就以手動為準（t.plant），揀「自動」就跟單號
  function plantOfTruck(t) {
    if (t && t.plant) return t.plant === 'none' ? '' : t.plant;
    let note = String((t && t.deliveryNote) || '').trim().toUpperCase();
    if (!note && t && t.qrRaw) note = String(t.qrRaw).trim().split('\n')[0].trim().toUpperCase();
    if (note.startsWith('T')) return '大埔';
    if (note.startsWith('G')) return '青衣';
    return '';
  }
  window.__plantOfTruck = plantOfTruck;

  function groupTrucksByPlantAndSpec(trucks) {
    const plants = [];
    const byPlant = new Map();
    (trucks || []).forEach(t => {
      const plant = plantOfTruck(t) || '未註明廠';
      if (!byPlant.has(plant)) {
        const group = { plant, volume: 0, count: 0, specs: [] };
        byPlant.set(plant, group);
        plants.push(group);
      }
      const group = byPlant.get(plant);
      group.volume += Number(t.volume) || 0;
      group.count += 1;
    });
    plants.forEach(group => {
      group.specs = groupTrucksBySpec((trucks || []).filter(t => (plantOfTruck(t) || '未註明廠') === group.plant));
    });
    const order = { '大埔': 0, '青衣': 1, '未註明廠': 2 };
    plants.sort((a, b) => (order[a.plant] ?? 3) - (order[b.plant] ?? 3));
    return plants;
  }
  window.__groupTrucksByPlantAndSpec = groupTrucksByPlantAndSpec;

  // 全車回廠嘅車唔計入石矢總數同車數
  function activeTrucks(trucks) { return (trucks || []).filter(t => !t.returned); }
  function returnedTrucks(trucks) { return (trucks || []).filter(t => t.returned); }
  window.__activeTrucks = activeTrucks;

  function dateTimeMs(dateStr, timeStr) {
    if (!dateStr || !timeStr) return null;
    const [y, m, d] = dateStr.split('-').map(Number);
    const [hh, mm] = timeStr.split(':').map(Number);
    if ([y, m, d, hh, mm].some(isNaN)) return null;
    return new Date(y, m - 1, d, hh, mm).getTime();
  }

  function formatClock(ms) {
    const d = new Date(ms);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  // 預算完成時間：淨係用完成時間計。
  // 睇最近完成嘅車相隔幾耐，計平均每小時完成幾多架，
  // 再用仲有幾多架要完成嚟推算。唔理每架車幾點入場、用咗幾耐。
  function computeEtaEstimate(slot, remainingVol, neededTrucks, referenceMs, dateStr) {
    const trucks = activeTrucks(slot && slot.trucks);
    const completedMsList = trucks
      .filter(t => t.completedTime)
      .map(t => {
        let ms = dateTimeMs(dateStr, t.completedTime);
        if (ms !== null && ms < referenceMs - 12 * 60 * 60000) ms += 24 * 60 * 60 * 1000; // 跨午夜完成
        if (ms !== null && ms > referenceMs + 12 * 60 * 60000) ms -= 24 * 60 * 60 * 1000;
        return ms;
      })
      .filter(ms => ms !== null)
      .sort((a, b) => a - b);

    const incomplete = trucks.filter(t => !t.completedTime);
    if (completedMsList.length < 2) {
      return { ok: false, reason: 'need-two-completed', sampleCount: completedMsList.length, incompleteCount: incomplete.length };
    }

    // 用最近 2 小時完成嘅車計而家嘅速度；唔夠 2 架就用最後最多 6 架
    let sample = completedMsList.filter(ms => ms > referenceMs - 2 * 60 * 60000 && ms <= referenceMs + 5 * 60000);
    if (sample.length < 2) sample = completedMsList.slice(-6);

    const spanMins = (sample[sample.length - 1] - sample[0]) / 60000;
    const gapMins = spanMins / (sample.length - 1);
    if (!(gapMins > 0)) {
      return { ok: false, reason: 'need-two-completed', sampleCount: sample.length, incompleteCount: incomplete.length };
    }
    const ratePerHour = 60 / gapMins;
    const remainingToComplete = incomplete.length + Math.max(0, neededTrucks || 0);
    const durationMins = remainingToComplete * gapMins;
    const finishMs = referenceMs + durationMins * 60000;
    return {
      ok: true,
      method: 'completion-rate',
      durationMins,
      finishMs,
      finishTime: formatClock(finishMs),
      ratePerHour,
      gapMins,
      sampleCount: sample.length,
      remainingToComplete,
      incompleteCount: incomplete.length
    };
  }
  window.__computeEtaEstimate = computeEtaEstimate;

  // 車次排序：跟到達時間，相同就對完成時間（未完成排後）
  function truckSortKey(t) {
    return `${t.time || '99:99'}|${t.completedTime || '99:99'}`;
  }
  function sortSlotTrucksByTime(slot) {
    slot.trucks = slot.trucks
      .map((t, i) => ({ t, i }))
      .sort((a, b) => truckSortKey(a.t).localeCompare(truckSortKey(b.t)) || a.i - b.i)
      .map(x => x.t);
  }
  window.__sortSlotTrucksByTime = sortSlotTrucksByTime;

  // ---------- Render ----------
  function render() {
    const day = getDayData(currentDate);
    currentSlotId = day.currentSlotId;
    const slot = getCurrentSlot();

    el.dateInput.value = currentDate;

    el.slotTabs.innerHTML = '';
    day.slots.forEach(s => {
      const btn = document.createElement('button');
      btn.className = `slot-tab ${s.id === currentSlotId ? 'active' : ''}`;
      btn.textContent = s.name;
      btn.onclick = () => {
        day.currentSlotId = s.id;
        saveAllData();
        render();
      };
      el.slotTabs.appendChild(btn);
    });

    const slotKey = currentDate + '|' + slot.id;
    if (slotKey !== selectionSlotKey) {
      selectionSlotKey = slotKey;
      selectedTruckIds = new Set();
    }
    el.slotNameDisplay.textContent = slot.name;
    if (el.displayStartTime) el.displayStartTime.textContent = slot.startTime || '未設定';
    el.displayTarget.textContent = slot.target != null ? slot.target + ' m³' : '未設定';
    const specGroups = groupTrucksBySpec(activeTrucks(slot.trucks));
    const specsInSlot = specGroups.map(g => g.spec).filter(spec => spec !== '未註明規格');
    el.displaySpec.textContent = specsInSlot.length > 0 ? specsInSlot.join('、') : (slot.spec ? slot.spec : '未設定');
    if (el.truckSpec && !el.truckSpec.value) {
      const lastTruck = slot.trucks[slot.trucks.length - 1];
      el.truckSpec.value = (lastTruck && lastTruck.spec) || slot.spec || '';
    }

    const arrived = activeTrucks(slot.trucks).reduce((sum, t) => sum + t.volume, 0);
    const target = slot.target != null ? slot.target : 0;
    const remaining = Math.max(0, target - arrived);
    const capacity = slot.capacity != null && slot.capacity > 0 ? slot.capacity : null;

    el.totalArrived.textContent = arrived.toFixed(1);
    el.totalRemaining.textContent = remaining.toFixed(1);

    let neededTrucks = 0;
    if (capacity && remaining > 0) {
      neededTrucks = Math.ceil(remaining / capacity);
      el.trucksNeeded.textContent = neededTrucks;
    } else if (remaining <= 0 && target > 0) {
      el.trucksNeeded.textContent = '0';
    } else {
      el.trucksNeeded.textContent = '—';
    }

    let pct = 0;
    if (target > 0) pct = Math.min(100, (arrived / target) * 100);
    el.progressFill.style.width = pct + '%';
    el.progressText.textContent = pct.toFixed(0) + '%';

    if (el.specBreakdown && el.specBreakdownList) {
      if (slot.trucks.length === 0) {
        el.specBreakdown.style.display = 'none';
        el.specBreakdownList.innerHTML = '';
      } else {
        el.specBreakdown.style.display = 'block';
        el.specBreakdownList.innerHTML = specGroups.map(g => `
          <div class="spec-row">
            <span class="spec-name">${escapeHtml(g.spec)}</span>
            <span class="spec-amount">${g.volume.toFixed(1)} m³ <small>(${g.count} 架)</small></span>
          </div>`).join('');
        if (el.btnTogglePlant) el.btnTogglePlant.textContent = showPlantBreakdown ? '🏭 收起按廠' : '🏭 按廠睇';
        if (el.plantBreakdown) {
          el.plantBreakdown.style.display = showPlantBreakdown ? 'block' : 'none';
          el.plantBreakdown.innerHTML = showPlantBreakdown
            ? groupTrucksByPlantAndSpec(activeTrucks(slot.trucks)).map(pg => `
              <div class="plant-group">
                <div class="plant-title">${escapeHtml(pg.plant)}${pg.plant === '未註明廠' ? '' : '廠'}：${pg.volume.toFixed(1)} m³（${pg.count} 架）</div>
                ${pg.specs.map(g => `
                  <div class="spec-row">
                    <span class="spec-name">${escapeHtml(g.spec)}</span>
                    <span class="spec-amount">${g.volume.toFixed(1)} m³ <small>(${g.count} 架)</small></span>
                  </div>`).join('')}
              </div>`).join('')
            : '';
        }
      }
    }

    if (el.returnedBreakdown && el.returnedBreakdownList) {
      const returned = returnedTrucks(slot.trucks);
      if (returned.length === 0) {
        el.returnedBreakdown.style.display = 'none';
        el.returnedBreakdownList.innerHTML = '';
      } else {
        const returnedVol = returned.reduce((sum, t) => sum + t.volume, 0);
        el.returnedBreakdown.style.display = 'block';
        if (el.btnToggleReturned) el.btnToggleReturned.textContent = showReturnedDetail ? '收起詳細' : '睇詳細';
        el.returnedBreakdownList.innerHTML = `
          <div class="spec-row">
            <span class="spec-name">回廠總數</span>
            <span class="spec-amount" style="color:#EF9A9A;">${returnedVol.toFixed(1)} m³ <small>(${returned.length} 架)</small></span>
          </div>
          ${!showReturnedDetail ? '' : groupTrucksBySpec(returned).map(g => `
          <div class="spec-row">
            <span class="spec-name">${escapeHtml(g.spec)}</span>
            <span class="spec-amount" style="color:#EF9A9A;">${g.volume.toFixed(1)} m³ <small>(${g.count} 架)</small></span>
          </div>`).join('')}
          ${!showReturnedDetail ? '' : returned.map(t => {
            const idx = slot.trucks.indexOf(t) + 1;
            return `<div class="spec-row">
              <span class="spec-name">#${idx} ${escapeHtml(t.plate || '無車牌')}${plantOfTruck(t) ? '（' + plantOfTruck(t) + '廠）' : ''}${t.spec ? ' ' + escapeHtml(t.spec) : ''}</span>
              <span class="spec-amount" style="color:#EF9A9A;">${Number(t.volume).toFixed(1)} m³</span>
            </div>`;
          }).join('')}`;
      }
    }

    updateETA(slot, remaining, neededTrucks);

    if (el.btnSelectMode) el.btnSelectMode.textContent = selectMode ? '✕ 退出揀車' : '🧮 揀車計數';
    if (el.selectionPanel) {
      if (!selectMode) {
        el.selectionPanel.style.display = 'none';
        el.selectionPanel.innerHTML = '';
      } else {
        const chosenAll = slot.trucks.filter(t => selectedTruckIds.has(t.id));
        const chosen = activeTrucks(chosenAll);
        const chosenReturned = returnedTrucks(chosenAll);
        const chosenVol = chosen.reduce((sum, t) => sum + t.volume, 0);
        const chosenReturnedVol = chosenReturned.reduce((sum, t) => sum + t.volume, 0);
        el.selectionPanel.style.display = 'block';
        el.selectionPanel.innerHTML = `
          <div class="sel-total">已揀 ${chosen.length} 架，共 ${chosenVol.toFixed(1)} m³</div>
          ${chosenReturned.length > 0 ? `<div style="font-size:0.85rem;color:#EF9A9A;margin-bottom:6px;">另揀咗回廠 ${chosenReturned.length} 架，共 ${chosenReturnedVol.toFixed(1)} m³（唔計入上面總數）</div>` : ''}
          ${chosen.length === 0
            ? '<div style="font-size:0.85rem;color:var(--text-dim);">撳下面車次記錄前面嘅格仔揀車，可以自由組合，例如第 1 至 7 車加第 10 車。</div>'
            : groupTrucksBySpec(chosen).map(g => `
              <div class="spec-row">
                <span class="spec-name">${escapeHtml(g.spec)}</span>
                <span class="spec-amount">${g.volume.toFixed(1)} m³ <small>(${g.count} 架)</small></span>
              </div>`).join('')}
          <div class="sel-actions">
            <button class="btn-action" id="btn-select-all" type="button">全選</button>
            <button class="btn-action" id="btn-select-clear" type="button">清除</button>
            <button class="btn-action" id="btn-select-done" type="button">完成</button>
          </div>`;
        const btnAll = document.getElementById('btn-select-all');
        const btnClearSel = document.getElementById('btn-select-clear');
        const btnDoneSel = document.getElementById('btn-select-done');
        if (btnAll) btnAll.onclick = () => { slot.trucks.forEach(t => selectedTruckIds.add(t.id)); render(); };
        if (btnClearSel) btnClearSel.onclick = () => { selectedTruckIds = new Set(); render(); };
        if (btnDoneSel) btnDoneSel.onclick = () => { selectMode = false; render(); };
      }
    }

    if (el.btnSortMode) el.btnSortMode.textContent = sortMode ? '✕ 退出排序' : '↕️ 排序';
    if (el.sortPanel) {
      if (!sortMode) {
        el.sortPanel.style.display = 'none';
        el.sortPanel.innerHTML = '';
      } else {
        el.sortPanel.style.display = 'block';
        el.sortPanel.innerHTML = `
          <div class="sel-total">↕️ 排序模式</div>
          <div style="font-size:0.85rem;color:var(--text-dim);">用每架車下面嘅「提前／推後」調整車次序號。排序模式入面其他掣會收起，唔怕誤撳。</div>
          <div class="sel-actions">
            <button class="btn-action" id="btn-sort-by-time" type="button">按到達時間自動排</button>
            <button class="btn-action" id="btn-sort-done" type="button">完成排序</button>
          </div>`;
        const btnByTime = document.getElementById('btn-sort-by-time');
        const btnSortDone = document.getElementById('btn-sort-done');
        if (btnByTime) btnByTime.onclick = () => {
          if (!confirm('確定按到達時間重新排序所有車次？\n\n到達時間相同就對完成時間。')) return;
          sortSlotTrucksByTime(slot);
          saveAllData();
          render();
          showToast('✅ 已按到達時間排序');
        };
        if (btnSortDone) btnSortDone.onclick = () => { sortMode = false; render(); };
      }
    }

    const trucks = [...slot.trucks].reverse();
    el.truckList.innerHTML = '';

    if (trucks.length === 0) {
      el.emptyState.classList.add('show');
    } else {
      el.emptyState.classList.remove('show');
      trucks.forEach((t, idx) => {
        const realIndex = slot.trucks.length - idx;
        const isDone = !!t.completedTime;
        const durationMins = isDone ? timeDiffMinutes(t.time, t.completedTime) : 0;
        
        // 計算運輸時間 (到達 - 加英泥)
        const transportMins = (t.mixTime && t.time) ? timeDiffMinutes(t.mixTime, t.time) : null;

        const item = document.createElement('div');
        item.className = `truck-item ${isDone ? 'completed' : ''} ${t.returned ? 'returned' : ''} ${selectMode && selectedTruckIds.has(t.id) ? 'selected' : ''}`;
        
        item.innerHTML = `
          <div class="truck-main-row">
            ${selectMode ? `<input type="checkbox" class="truck-select" data-id="${t.id}" ${selectedTruckIds.has(t.id) ? 'checked' : ''} aria-label="揀呢架車計數" />` : ''}
            <div class="truck-left">
              <div class="truck-vol">${t.volume.toFixed(1)} m³</div>
              <div class="truck-info">
                ${t.plate ? `<span class="truck-plate">${escapeHtml(t.plate)}</span>` : ''}
                ${t.mixTime ? `<span style="color:var(--text)">英泥: ${t.mixTime}</span>` : ''}
                <span>到達: ${t.time}</span>
                ${transportMins !== null ? `<span style="color:var(--warning)">(運: ${transportMins}分)</span>` : ''}
                ${isDone ? `<span style="color:var(--primary)">完成: ${t.completedTime} (用咗 ${durationMins} 分鐘)</span>` : ''}
              </div>
              <div class="truck-tags">
                ${t.returned ? `<span class="tag tag-returned">🏭 全車回廠${t.returnedTime ? ' ' + t.returnedTime : ''}</span>` : ''}
                ${plantOfTruck(t) ? `<span class="tag tag-plant">${plantOfTruck(t)}廠</span>` : ''}
                ${t.spec ? `<span class="tag tag-spec">${escapeHtml(t.spec)}</span>` : ''}
                ${t.cumulativeVolume != null ? `<span class="tag tag-cumulative">累計: ${Number(t.cumulativeVolume).toFixed(1)} m³</span>` : ''}
                ${t.slump ? `<span class="tag tag-blue">Slump: ${escapeHtml(t.slump)}</span>` : ''}
                ${t.bodyNumber ? `<span class="tag tag-orange">車身編號: ${escapeHtml(t.bodyNumber)}</span>` : ''}
              </div>
              ${t.remark ? `<div class="tag-remark">📝 ${escapeHtml(t.remark)}</div>` : ''}
            </div>
            <div class="truck-right">
              <span class="truck-index">#${realIndex}</span>
            </div>
          </div>
          <div class="action-btns">
            ${sortMode ? `
              <button class="btn-action btn-move-earlier" data-id="${t.id}" ${realIndex === 1 ? 'disabled style="opacity:0.35;"' : ''}>⬆️ 提前</button>
              <button class="btn-action btn-move-later" data-id="${t.id}" ${realIndex === slot.trucks.length ? 'disabled style="opacity:0.35;"' : ''}>⬇️ 推後</button>
            ` : `
            ${t.returned
              ? `<button class="btn-action btn-unreturn" data-id="${t.id}">↩️ 取消回廠</button>`
              : isDone
                ? `<button class="btn-action btn-undo" data-id="${t.id}">↩️ 取消完成</button>`
                : `<button class="btn-action btn-complete" data-id="${t.id}">⏱️ 標記完成</button>
                   <button class="btn-action btn-return" data-id="${t.id}">🏭 全車回廠</button>`}
            <button class="btn-action btn-edit" data-id="${t.id}">✏️ 改</button>
            <button class="btn-delete" data-id="${t.id}">🗑️ 刪</button>
            `}
          </div>
        `;
        el.truckList.appendChild(item);
      });
    }

    if (!el.truckTime.value) el.truckTime.value = nowTimeString();
  }

  function updateETA(slot, remainingVol, neededTrucks) {
    const incompleteCount = activeTrucks(slot.trucks).filter(t => !t.completedTime).length;
    if (remainingVol <= 0 && neededTrucks <= 0 && incompleteCount === 0) {
      el.etaBanner.style.display = 'none';
      return;
    }
    const todayStr = formatDate(new Date());
    const referenceMs = currentDate === todayStr
      ? Date.now()
      : Math.max(...slot.trucks.map(t => dateTimeMs(currentDate, t.completedTime || t.time) || 0), dateTimeMs(currentDate, '00:00') || 0);
    const estimate = computeEtaEstimate(slot, remainingVol, neededTrucks, referenceMs, currentDate);
    el.etaBanner.style.display = 'flex';
    if (!estimate.ok) {
      el.etaDuration.textContent = '未有足夠數據';
      el.etaFinishTime.textContent = '--:--';
      if (el.etaDetail) el.etaDetail.textContent = '要有兩架車標記完成，先可以用完成時間計平均每小時完成幾多架。';
      return;
    }
    el.etaDuration.textContent = formatDuration(estimate.durationMins);
    el.etaFinishTime.textContent = estimate.finishTime;
    if (el.etaDetail) {
      el.etaDetail.textContent = `根據最近 ${estimate.sampleCount} 架完成時間，平均每 ${Math.round(estimate.gapMins)} 分鐘完成一架，即每小時 ${estimate.ratePerHour.toFixed(1)} 架；仲有 ${estimate.remainingToComplete} 架要完成` +
        (estimate.incompleteCount > 0 ? `（包括已入場未完成 ${estimate.incompleteCount} 架）` : '') + '。';
    }
  }

  // ---------- Actions ----------
  function addTruck() {
    const plate = el.truckPlate.value.trim().toUpperCase();
    const volStr = el.truckVolume.value.trim();
    const mixTime = el.truckMixTime.value;
    const bodyNumber = el.truckBodyNumber.value.trim();
    const slump = el.truckSlump.value.trim();
    const remark = el.truckRemark.value.trim();
    const spec = el.truckSpec ? el.truckSpec.value.trim() : '';
    const time = el.truckTime.value || nowTimeString();

    if (!volStr || isNaN(volStr) || parseFloat(volStr) <= 0) {
      alert('請輸入有效嘅立方數');
      el.truckVolume.focus();
      return;
    }

    const volume = parseFloat(volStr);
    const slot = getCurrentSlot();

    slot.trucks.push({
      id: generateId(),
      plate: plate,
      volume,
      mixTime: mixTime,
      time: time, 
      completedTime: null,
      bodyNumber: bodyNumber,
      slump: slump,
      remark: remark,
      spec: spec,
      deliveryNote: '',
      cumulativeVolume: null,
      productCode: '',
      source: 'manual'
    });

    saveAllData();
    
    el.truckPlate.value = '';
    el.truckVolume.value = '';
    el.truckMixTime.value = '';
    el.truckBodyNumber.value = '';
    el.truckSlump.value = '';
    el.truckRemark.value = '';
    el.truckTime.value = nowTimeString();
    
    render();
    
    showToast(`✅ 已成功加入 ${plate || '石矢車'} (${volume} m³)`);
    
    el.truckVolume.focus();
  }

  function markComplete(id) {
    const slot = getCurrentSlot();
    const truck = slot.trucks.find(t => t.id === id);
    if (!truck) return;
    if (truck.returned) { alert('呢架車已經全車回廠，唔可以標記完成。要先取消回廠。'); return; }
    truck.completedTime = nowTimeString();
    saveAllData();
    render();
    showToast(`✅ 已完成 #${truck.plate || '車輛'}`);
  }

  function undoComplete(id) {
    const slot = getCurrentSlot();
    const truck = slot.trucks.find(t => t.id === id);
    if (!truck) return;
    const index = slot.trucks.indexOf(truck) + 1;
    if (!confirm(`確定取消 #${index}${truck.plate ? ' ' + truck.plate : ''} 嘅完成狀態？\n\n完成時間 ${truck.completedTime || ''} 會被清除。`)) return;
    truck.completedTime = null;
    saveAllData();
    render();
    showToast(`↩️ 已取消完成狀態`);
  }

  function returnTruck(id) {
    const slot = getCurrentSlot();
    const truck = slot.trucks.find(t => t.id === id);
    if (!truck || truck.returned) return;
    if (truck.completedTime) { alert('呢架車已經標記完成，唔可以全車回廠。要先取消完成。'); return; }
    const index = slot.trucks.indexOf(truck) + 1;
    if (!confirm(`確定 #${index}${truck.plate ? ' ' + truck.plate : ''} 全車回廠？\n\n呢架車 ${Number(truck.volume).toFixed(1)} m³${truck.spec ? '（' + truck.spec + '）' : ''} 將唔會計入石矢總數同車數，但會保留喺回廠記錄入面。`)) return;
    truck.returned = true;
    truck.returnedTime = nowTimeString();
    saveAllData();
    render();
    showToast(`🏭 #${index} ${truck.plate || ''} 已標記全車回廠`);
  }

  function unreturnTruck(id) {
    const slot = getCurrentSlot();
    const truck = slot.trucks.find(t => t.id === id);
    if (!truck || !truck.returned) return;
    const index = slot.trucks.indexOf(truck) + 1;
    if (!confirm(`確定取消 #${index}${truck.plate ? ' ' + truck.plate : ''} 嘅全車回廠？\n\n呢架車會重新計入石矢總數同車數。`)) return;
    truck.returned = false;
    truck.returnedTime = null;
    saveAllData();
    render();
    showToast(`↩️ #${index} ${truck.plate || ''} 已取消回廠`);
  }

  function moveTruck(id, direction) {
    const slot = getCurrentSlot();
    const index = slot.trucks.findIndex(t => t.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= slot.trucks.length) return;
    const tmp = slot.trucks[index];
    slot.trucks[index] = slot.trucks[target];
    slot.trucks[target] = tmp;
    saveAllData();
    render();
  }

  function deleteTruck(id) {
    if (!confirm('確定刪除呢架車嘅記錄？')) return;
    const slot = getCurrentSlot();
    slot.trucks = slot.trucks.filter(t => t.id !== id);
    saveAllData();
    render();
  }

  function clearSlot() {
    const slot = getCurrentSlot();
    if (slot.trucks.length === 0) return;
    if (!confirm(`確定清空「${slot.name}」所有車次記錄？`)) return;
    slot.trucks = [];
    saveAllData();
    render();
  }

  function addNewSlot() {
    const day = getDayData(currentDate);
    const newSlot = createNewSlotObj(day.slots.length + 1);
    day.slots.push(newSlot);
    day.currentSlotId = newSlot.id;
    saveAllData();
    render();
  }


  // ---------- QR Code ----------
  function parseQrPayload(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;
    const lines = raw.replace(/\r/g, '').split('\n').map(line => line.trim());

    // 港興 / 房署 QR 格式（由送貨單相片實測）:
    // GB1026890 / N/A / (空) / 18/12/2026 / 18:00 / UW6149 / 5.80 / 254.50
    // / 001 / 10D9 / 10D98JK233 / D60/20/200 PFA + Krystaline / ...
    const dateMatch = (lines[3] || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    const timeMatch = (lines[4] || '').match(/^(\d{1,2}):(\d{2})/);
    const plate = (lines[5] || '').toUpperCase().replace(/\s+/g, '');
    const volume = parseFloat(lines[6]);
    if (lines.length >= 7 && dateMatch && timeMatch && /^[A-Z0-9]{4,10}$/.test(plate) && volume > 0 && volume <= 30) {
      const cumulative = parseFloat(lines[7]);
      return {
        deliveryNote: lines[0] || '',
        date: `${dateMatch[3]}-${dateMatch[2].padStart(2, '0')}-${dateMatch[1].padStart(2, '0')}`,
        mixTime: `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`,
        plate,
        volume,
        cumulativeVolume: isNaN(cumulative) ? null : cumulative,
        buyerCode: lines[8] || '',
        siteCode: lines[9] || '',
        productCode: lines[10] || '',
        spec: lines[11] || '',
        raw
      };
    }

    // 後備解析：其他供應商格式，盡量抽車牌、立方數、日期、時間同規格
    const plateMatch = raw.toUpperCase().match(/\b[A-Z]{1,2}\d{3,4}\b/);
    const volumeMatch = raw.match(/(?:立方|方量|volume|qty)[^\d]{0,12}(\d+(?:\.\d+)?)/i) || raw.match(/\b(\d+\.\d{1,2})\b/);
    const genericDate = raw.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/) || raw.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    const genericTime = raw.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
    const specMatch = raw.match(/\bD\d+\/\d+\/\d+[^\n]*/i);
    const noteMatch = raw.match(/\b[A-Z]{1,3}\d{6,}\b/i);
    if (plateMatch && volumeMatch) {
      let date = '';
      if (genericDate) {
        date = genericDate[1].length === 4
          ? `${genericDate[1]}-${genericDate[2].padStart(2, '0')}-${genericDate[3].padStart(2, '0')}`
          : `${genericDate[3]}-${genericDate[2].padStart(2, '0')}-${genericDate[1].padStart(2, '0')}`;
      }
      return {
        deliveryNote: noteMatch ? noteMatch[0].toUpperCase() : '',
        date,
        mixTime: genericTime ? `${genericTime[1].padStart(2, '0')}:${genericTime[2]}` : '',
        plate: plateMatch[0],
        volume: parseFloat(volumeMatch[1]),
        cumulativeVolume: null,
        buyerCode: '',
        siteCode: '',
        productCode: '',
        spec: specMatch ? specMatch[0].trim() : '',
        raw
      };
    }
    return null;
  }
  // 方便日後測試解析格式
  window.__parseQrPayload = parseQrPayload;

  function addTruckFromQr(parsed, opts) {
    opts = opts || {};
    if (!opts.skipDateCheck && parsed.date && parsed.date !== currentDate) {
      const ok = confirm(`QR Code 日期係 ${parsed.date}，同而家揀緊嘅 ${currentDate} 唔同。\n\n係咪轉去 ${parsed.date} 加入呢架車？`);
      if (!ok) return false;
      currentDate = parsed.date;
    }

    const day = getDayData(currentDate);
    if (parsed.deliveryNote) {
      for (const slot of day.slots) {
        const existing = slot.trucks.find(t => (t.deliveryNote || '').toUpperCase() === parsed.deliveryNote.toUpperCase());
        if (existing) {
          if (!opts.silent) alert(`呢張送貨單 ${parsed.deliveryNote} 已經加入咗喺「${slot.name}」，唔會重複加入。`);
          render();
          return false;
        }
      }
    }

    const slot = getCurrentSlot();
    // 一條槽可以有多款規格，唔再因為規格唔同而阻止加入；
    // 槽上面顯示邊幾款規格，會跟車次記錄自動計。
    if (parsed.spec && !slot.spec) slot.spec = parsed.spec;

    // QR Code 入面冇車身編號；如果掃描前已經填咗車身編號 / Slump / 備註，一併帶入呢架車
    const bodyNumber = el.truckBodyNumber.value.trim();
    const slump = el.truckSlump.value.trim();
    const remark = el.truckRemark.value.trim();

    slot.trucks.push({
      id: generateId(),
      plate: parsed.plate,
      volume: parsed.volume,
      mixTime: parsed.mixTime || '',
      time: parsed.arrivalTime || nowTimeString(),
      completedTime: parsed.completedTime || null,
      bodyNumber,
      slump,
      remark,
      spec: parsed.spec || '',
      deliveryNote: parsed.deliveryNote || '',
      cumulativeVolume: parsed.cumulativeVolume,
      productCode: parsed.productCode || '',
      source: parsed.source || 'qr',
      qrRaw: parsed.raw
    });

    saveAllData();
    el.truckPlate.value = '';
    el.truckVolume.value = '';
    el.truckMixTime.value = '';
    el.truckBodyNumber.value = '';
    el.truckSlump.value = '';
    el.truckRemark.value = '';
    if (el.truckSpec) el.truckSpec.value = parsed.spec || '';
    el.truckTime.value = nowTimeString();
    render();
    if (navigator.vibrate) navigator.vibrate(100);
    if (!opts.silent) showToast(parsed.source === 'ocr'
      ? `✅ 收貨單已加入 ${parsed.plate} (${parsed.volume} m³)`
      : `✅ QR 已加入 ${parsed.plate} (${parsed.volume} m³)`);
    return true;
  }

  function handleQrText(text) {
    const parsed = parseQrPayload(text);
    if (!parsed || !parsed.plate || !(parsed.volume > 0)) {
      alert('讀到 QR Code，但認唔到石矢車資料格式，冇加入記錄。\n\nQR 內容：\n' + String(text || '').slice(0, 300));
      return false;
    }
    return addTruckFromQr(parsed);
  }

  let qrStream = null;
  let qrTrack = null;
  let qrScanTimer = null;
  let qrScanning = false;
  let qrStrongBusy = false;

  function cameraCapabilities() {
    try {
      return qrTrack && qrTrack.getCapabilities ? qrTrack.getCapabilities() : {};
    } catch (e) {
      return {};
    }
  }

  async function applyCameraConstraints(advanced) {
    if (!qrTrack || !qrTrack.applyConstraints) return false;
    try {
      await qrTrack.applyConstraints({ advanced: [advanced] });
      return true;
    } catch (e) {
      return false;
    }
  }

  function stopCameraScan() {
    qrScanning = false;
    if (qrScanTimer) clearTimeout(qrScanTimer);
    qrScanTimer = null;
    if (qrStream) {
      qrStream.getTracks().forEach(track => track.stop());
      qrStream = null;
    }
    qrTrack = null;
    if (el.qrVideo) el.qrVideo.srcObject = null;
    if (el.cameraModal) el.cameraModal.classList.add('hidden');
  }

  async function startCameraScan() {
    if (typeof jsQR !== 'function') {
      alert('QR 解碼庫載入唔到，請改用相片讀取，或者重新整理頁面再試。');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('呢個瀏覽器開唔到鏡頭（鏡頭通常要 HTTPS 網址先用得）。\n\n請改用「相片讀取」，影低 QR Code 再揀相。');
      return;
    }
    el.cameraModal.classList.remove('hidden');
    el.cameraStatus.textContent = '開緊鏡頭…';
    try {
      qrStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      });
      qrTrack = qrStream.getVideoTracks()[0] || null;
      el.qrVideo.srcObject = qrStream;
      await el.qrVideo.play();
      const caps = cameraCapabilities();
      if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
        await applyCameraConstraints({ focusMode: 'continuous' });
      }
      el.cameraStatus.textContent = '將 QR Code 放喺框中央，盡量填滿個框，讀到會自動加入記錄。';
      qrScanning = true;
      prepareZxing(); // 預先載入強力解碼器，唔使等第一次掃先載
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const smallCanvas = document.createElement('canvas');
      const scanStartedAt = Date.now();
      let frameCount = 0;
      let darkHintShown = false;
      // 原生 BarcodeDetector（支援嘅裝置用硬件加速，最快）
      let nativeDetector = null;
      try {
        if ('BarcodeDetector' in window) nativeDetector = new window.BarcodeDetector({ formats: ['qr_code'] });
      } catch (e) { nativeDetector = null; }

      const finishScan = (text) => {
        if (!text || !qrScanning) return false;
        stopCameraScan();
        handleQrText(text);
        return true;
      };

      const scanFrame = () => {
        if (!qrScanning) return;
        // 安全上限：掃足 90 秒都讀唔到就自動停鏡頭，避免長時間高負載發熱
        if (Date.now() - scanStartedAt > 90000) {
          stopCameraScan();
          showToast('⏱️ 掃描咗 90 秒都讀唔到，鏡頭已自動停。撳多次再掃，或者改用相片讀取。');
          return;
        }
        try {
          if (el.qrVideo.readyState >= 2 && el.qrVideo.videoWidth > 0) {
            frameCount += 1;
            const vw = el.qrVideo.videoWidth;
            const vh = el.qrVideo.videoHeight;

            // 原生解碼（如果有）：直接掃影片，唔經 canvas
            if (nativeDetector && frameCount % 3 === 0) {
              nativeDetector.detect(el.qrVideo).then(codes => {
                if (codes && codes.length && codes[0].rawValue) finishScan(codes[0].rawValue);
              }).catch(() => { nativeDetector = null; });
            }

            // 輪流用唔同掃法，兼顧大 QR、細 QR、唔夠光同螢幕紋：
            // 0 全畫面、1 中央放大、2 中央再放大、3 加強對比、4 縮細再放大去紋
            const mode = frameCount % 5;
            let sx = 0, sy = 0, cropW = vw, cropH = vh, targetW = 1280;
            if (mode === 1) {
              cropW = Math.round(vw * 0.6); cropH = Math.round(vh * 0.6);
              sx = Math.round((vw - cropW) / 2); sy = Math.round((vh - cropH) / 2);
              targetW = 1000;
            } else if (mode === 2) {
              cropW = Math.round(vw * 0.38); cropH = Math.round(vh * 0.38);
              sx = Math.round((vw - cropW) / 2); sy = Math.round((vh - cropH) / 2);
              targetW = 1000;
            }
            const scale = targetW / cropW;
            canvas.width = Math.max(1, Math.round(cropW * scale));
            canvas.height = Math.max(1, Math.round(cropH * scale));
            if (mode === 4) {
              // 先縮到細尺寸再放大，螢幕斜紋（moiré）會被平均走
              const small = smallCanvas;
              small.width = 400;
              small.height = Math.max(1, Math.round(400 * cropH / cropW));
              const sctx = small.getContext('2d');
              sctx.imageSmoothingEnabled = true;
              sctx.imageSmoothingQuality = 'high';
              sctx.drawImage(el.qrVideo, sx, sy, cropW, cropH, 0, 0, small.width, small.height);
              canvas.width = 1000;
              canvas.height = Math.max(1, Math.round(1000 * cropH / cropW));
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = 'high';
              ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
            } else {
              ctx.drawImage(el.qrVideo, sx, sy, cropW, cropH, 0, 0, canvas.width, canvas.height);
            }
            if (mode === 3) enhanceCanvasContrast(canvas);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

            const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
            if (code && code.data && finishScan(code.data)) return;

            // 強力解碼器每 4 格先試一次（忙緊就跳過，唔排隊），
            // 反光/低對比/細 QR 靠佢，但唔好每格都跑，減低 CPU 同發熱
            if (!qrStrongBusy && frameCount % 4 === 0) {
              qrStrongBusy = true;
              decodeQrWithZxing(imageData, true).then(strongText => {
                qrStrongBusy = false;
                if (strongText) finishScan(strongText);
              }).catch(() => { qrStrongBusy = false; });
            }

            // 太暗提示（大約每秒檢查一次）
            if (frameCount % 20 === 0) {
              let sum = 0, count = 0;
              const d = imageData.data;
              for (let i = 0; i < d.length; i += 40) {
                sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
                count += 1;
              }
              const avgLight = count ? sum / count : 255;
              if (avgLight < 55 && !darkHintShown) {
                darkHintShown = true;
                el.cameraStatus.textContent = '畫面偏暗，試下俾多啲光，或者將 QR Code 移近少少、填滿個框。';
              } else if (avgLight >= 75 && darkHintShown) {
                darkHintShown = false;
                el.cameraStatus.textContent = '將 QR Code 放喺框中央，盡量填滿個框，讀到會自動加入記錄。';
              }
            }
          }
        } catch (e) { /* 繼續下一格 */ }
        qrScanTimer = setTimeout(scanFrame, 120);
      };
      scanFrame();
    } catch (e) {
      stopCameraScan();
      alert('開唔到鏡頭，可能係未俾鏡頭權限，或者唔係 HTTPS 網址。\n\n請改用「相片讀取」。');
    }
  }

  function decodeQrFromCanvas(canvas) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
    return code && code.data ? code.data : null;
  }

  // 強力解碼器（ZXing WASM）：對反光、低對比、斜角度 QR 明顯強過 jsQR
  let zxingPrepared = false;
  function prepareZxing() {
    if (zxingPrepared) return true;
    try {
      if (window.ZXingWASM && typeof window.ZXingWASM.prepareZXingModule === 'function') {
        window.ZXingWASM.prepareZXingModule({
          overrides: {
            locateFile: (path, prefix) => path.endsWith('.wasm') ? 'zxing_reader.wasm' : prefix + path
          }
        });
        zxingPrepared = true;
        return true;
      }
    } catch (e) { /* 用返 jsQR */ }
    return false;
  }

  let zxingLoadOk = false;
  let zxingLoadFailed = false;
  async function decodeQrWithZxing(imageData, lightMode) {
    if (!prepareZxing() || typeof window.ZXingWASM.readBarcodes !== 'function') { zxingLoadFailed = true; return null; }
    try {
      const results = await window.ZXingWASM.readBarcodes(imageData, {
        formats: ['QRCode'],
        tryHarder: !lightMode,
        tryRotate: true,
        tryInvert: !lightMode,
        tryDownscale: true,
        maxNumberOfSymbols: 1
      });
      zxingLoadOk = true;
      return results && results.length && results[0].text ? results[0].text : null;
    } catch (e) {
      if (!zxingLoadOk) zxingLoadFailed = true;
      return null;
    }
  }

  async function decodeQrCanvasStrong(canvas) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const strong = await decodeQrWithZxing(imageData);
    if (strong) return strong;
    const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
    return code && code.data ? code.data : null;
  }

  function enhanceCanvasContrast(canvas) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    let min = 255, max = 0;
    const gray = new Uint8Array(canvas.width * canvas.height);
    for (let i = 0; i < gray.length; i++) {
      const g = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
      gray[i] = g;
      if (g < min) min = g;
      if (g > max) max = g;
    }
    const range = Math.max(1, max - min);
    for (let i = 0; i < gray.length; i++) {
      const v = Math.max(0, Math.min(255, (gray[i] - min) * 255 / range));
      data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v;
      data[i * 4 + 3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);
    return canvas;
  }

  // ---------- 收貨單截圖 OCR ----------
  // 版面固定：最頂橙色欄係車牌，下面逐行標籤加數值。
  function parseDeliveryNoteOcr(text, plateText) {
    const flat = String(text || '').replace(/\s+/g, '');
    const pick = (re) => { const m = flat.match(re); return m ? m[1] : ''; };
    // 車牌容錯：S 誤讀做 5、Z 誤讀做 2 之類，按「1–2 字母 + 3–4 數字」格式修正
    const plate = (() => {
      const exact = String(plateText || '').toUpperCase().match(/\b[A-Z]{1,2}\d{3,4}\b/);
      if (exact) return exact[0];
      const toLetter = { '0': 'O', '1': 'I', '2': 'Z', '5': 'S', '6': 'G', '8': 'B' };
      const toDigit = { O: '0', I: '1', Z: '2', S: '5', G: '6', B: '8' };
      const tokens = String(plateText || '').toUpperCase().match(/[A-Z0-9]{4,7}/g) || [];
      let best = null;
      for (const token of tokens) {
        for (let letters = 1; letters <= 2; letters++) {
          for (let digits = 3; digits <= 4; digits++) {
            const variants = [];
            if (token.length === letters + digits) variants.push({ t: token, penalty: 0 });
            if (token.length === letters + digits + 1) {
              for (let i = letters; i < token.length; i++) {
                variants.push({ t: token.slice(0, i) + token.slice(i + 1), penalty: 2 });
              }
            }
            for (const { t, penalty } of variants) {
              let out = '';
              let score = penalty;
              let ok = true;
              for (let i = 0; i < t.length; i++) {
                const ch = t[i];
                if (i < letters) {
                  if (/[A-Z]/.test(ch)) out += ch;
                  else if (toLetter[ch]) { out += toLetter[ch]; score += 1; }
                  else { ok = false; break; }
                } else {
                  if (/\d/.test(ch)) out += ch;
                  else if (toDigit[ch]) { out += toDigit[ch]; score += 1; }
                  else { ok = false; break; }
                }
              }
              if (ok && (!best || score < best.score)) best = { plate: out, score };
            }
          }
        }
      }
      return best && best.score <= 3 ? best.plate : '';
    })();
    const plateMatch = plate ? [plate] : null;
    // 單號容錯：唔使跟住標籤，成版搵 G/T 開頭編號，數字位常見誤讀 O/I/l 修正返
    let deliveryNote = pick(/送貨單編號([GT][A-Z][0-9OIl]{6,8})/i).toUpperCase();
    if (!deliveryNote) deliveryNote = pick(/([GT][A-Z][0-9OIl]{7})/i).toUpperCase();
    if (deliveryNote) {
      deliveryNote = deliveryNote.slice(0, 2) + deliveryNote.slice(2).replace(/O/g, '0').replace(/[Il]/g, '1');
    }
    const dateRaw = pick(/送貨日期(\d{1,2}\/\d{1,2}\/\d{4})/) || pick(/(\d{1,2}\/\d{1,2}\/\d{4})/);
    let spec = pick(/混凝土級別(D\d{1,3}\/\d{1,2}\/\d{2,3}(?:PFA\+?Krystaline|PFA)?)/i) ||
      pick(/(D\d{1,3}\/\d{1,2}\/\d{2,3}(?:PFA\+?Krystaline|PFA)?)/i);
    if (spec) {
      spec = spec.replace(/PFA\+?Krystaline/i, 'PFA + Krystaline').replace(/PFA$/i, 'PFA');
      spec = spec.replace(/^(D\d{1,3}\/\d{1,2}\/\d{2,3})(PFA)/i, '$1 $2');
    }
    const volumeRaw = pick(/此載數量(\d+(?:\.\d+)?)/);
    const cumulativeRaw = pick(/累計送貨數量(\d+(?:\.\d+)?)/);
    // 分欄版面會將兩個數黐埋（例如 7.5066.80），小數位多過兩位即係黐埋咗，唔用
    let volume = /\.\d{3,}/.test(volumeRaw) ? NaN : parseFloat(volumeRaw);
    let cumulative = /\.\d{3,}/.test(cumulativeRaw) ? NaN : parseFloat(cumulativeRaw);
    if (!(volume > 0) || isNaN(cumulative)) {
      // 後備（標籤同數值分開兩欄嘅版面）：小數按出現次序，第一個係此載、第二個係累計
      const spaced = String(text || '').replace(/\s+/g, ' ');
      const decimals = [...spaced.matchAll(/(\d+\.\d{1,2})/g)].map(m => parseFloat(m[1]));
      if (!(volume > 0)) {
        const candidate = decimals.find(v => v >= 3 && v <= 12);
        if (candidate) volume = candidate;
      }
      if (isNaN(cumulative)) {
        const rest = decimals.filter(v => v !== volume);
        if (rest.length > 0) cumulative = rest[0];
      }
    }
    const timeOf = (label) => {
      const m = flat.match(new RegExp(label + '(\\d{1,2}:\\d{2})'));
      return m ? m[1].padStart(5, '0') : '';
    };
    let date = '';
    if (dateRaw) {
      const [d, m, y] = dateRaw.split('/');
      date = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
    if (!plateMatch || !deliveryNote || !(volume > 0)) {
      const missing = [];
      if (!plateMatch) missing.push('車牌');
      if (!deliveryNote) missing.push('送貨單編號');
      if (!(volume > 0)) missing.push('此載數量');
      return { __missing: missing };
    }
    // 時間後備：標籤同數值分欄時，按出現次序 加英泥→到地盤→開始→完畢
    let mixTime = timeOf('加英泥時間');
    let arrivalTime = timeOf('到地盤時間');
    let completedTime = timeOf('落貨完畢時間') || null;
    if (!mixTime || !arrivalTime || !completedTime) {
      const spaced = String(text || '').replace(/\s+/g, ' ');
      const times = [...spaced.matchAll(/(\d{1,2}:\d{2})/g)].map(m => m[1].padStart(5, '0'));
      if (!mixTime && times.length >= 1) mixTime = times[0];
      if (!arrivalTime && times.length >= 4) arrivalTime = times[1];
      if (!completedTime && times.length >= 4) completedTime = times[3];
    }
    return {
      plate: plateMatch[0],
      deliveryNote,
      date,
      spec,
      mixTime,
      volume,
      cumulativeVolume: isNaN(cumulative) ? null : cumulative,
      arrivalTime,
      completedTime,
      productCode: '',
      source: 'ocr',
      raw: String(text || '')
    };
  }
  window.__parseDeliveryNoteOcr = parseDeliveryNoteOcr;

  let ocrWorker = null;
  let ocrUseCount = 0;
  let ocrScriptLoaded = false;
  function loadOcrScript() {
    if (ocrScriptLoaded || window.Tesseract) { ocrScriptLoaded = true; return Promise.resolve(true); }
    return new Promise(resolve => {
      const script = document.createElement('script');
      script.src = 'tesseract.min.js';
      script.onload = () => { ocrScriptLoaded = true; resolve(true); };
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
  }

  async function recognizeDeliveryNote(bitmap, width, height) {
    if (!(await loadOcrScript()) || !window.Tesseract) {
      throw new Error('辨認引擎主程式載入唔到（tesseract.min.js）');
    }
    // 每讀 10 張就重啟引擎，避免長時間批量讀取記憶體越積越多變慢/失敗
    if (ocrWorker && ocrUseCount >= 10) {
      try { await ocrWorker.terminate(); } catch (e) { /* ignore */ }
      ocrWorker = null;
      ocrUseCount = 0;
    }
    if (!ocrWorker) {
      // 先檢查引擎檔案齊唔齊，缺邊個就講明邊個
      for (const f of ['worker.min.js', 'chi_tra.traineddata.gz', 'eng.traineddata.gz']) {
        try {
          const head = await fetch(f, { method: 'HEAD' });
          if (!head.ok) throw new Error(`搵唔到 ${f}（HTTP ${head.status}），請檢查 GitHub 有冇上載齊所有檔案`);
        } catch (e) {
          if (e.message && e.message.includes('搵唔到')) throw e;
          // HEAD 唔支援就照試載入
        }
      }
      ocrWorker = await window.Tesseract.createWorker(['chi_tra', 'eng'], 1, {
        workerPath: 'worker.min.js',
        corePath: '.',
        langPath: '.',
        gzip: true,
        logger: (m) => {
          if (el.photoCancelText && m && m.status) {
            const pct = m.progress != null ? ` ${Math.round(m.progress * 100)}%` : '';
            el.photoCancelText.textContent = `🔍 辨認引擎：${m.status}${pct}`;
          }
        }
      });
    }
    // 主圖縮到闊 1200px 內
    const mainScale = Math.min(1, 1200 / width);
    const main = document.createElement('canvas');
    main.width = Math.round(width * mainScale);
    main.height = Math.round(height * mainScale);
    main.getContext('2d').drawImage(bitmap, 0, 0, main.width, main.height);
    ocrUseCount += 1;
    let { data } = await ocrWorker.recognize(main);
    if (qrPhotoCancelled) return null;
    // 車牌喺最頂橙色欄，白字橙底：裁頂部、反白做黑字白底再認
    const plateCanvas = document.createElement('canvas');
    const cropY = Math.round(height * 0.03);
    const cropH = Math.round(height * 0.095);
    plateCanvas.width = width;
    plateCanvas.height = cropH;
    const pctx = plateCanvas.getContext('2d', { willReadFrequently: true });
    pctx.drawImage(bitmap, 0, cropY, width, cropH, 0, 0, width, cropH);
    const img = pctx.getImageData(0, 0, width, cropH);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = img.data[i] > 170 && img.data[i + 1] > 170 && img.data[i + 2] > 170 ? 0 : 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    pctx.putImageData(img, 0, 0);
    await ocrWorker.setParameters({
      tessedit_pageseg_mode: '11',
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    });
    let plateResult = await ocrWorker.recognize(plateCanvas);
    await ocrWorker.setParameters({
      tessedit_pageseg_mode: '3',
      tessedit_char_whitelist: ''
    });
    let parsed = parseDeliveryNoteOcr(data.text, plateResult.data.text);
    if (parsed && !parsed.__missing) return parsed;

    // 重試：主圖加強對比再認一次（有時第一轉會漏行）
    if (!qrPhotoCancelled) {
      try {
        const retryCanvas = enhanceCanvasContrast(main);
        const retry = await ocrWorker.recognize(retryCanvas);
        const retryParsed = parseDeliveryNoteOcr(retry.data.text, plateResult.data.text);
        if (retryParsed && !retryParsed.__missing) return retryParsed;
        if (retryParsed && retryParsed.__missing && parsed && parsed.__missing &&
            retryParsed.__missing.length < parsed.__missing.length) parsed = retryParsed;
      } catch (e) { /* 用返第一轉結果 */ }
    }
    return parsed;
  }

  let qrPhotoBusy = false;
  let qrPhotoCancelled = false;
  // 讀一張相（QR 或收貨單 OCR），成功回傳 parsed，失敗回傳 { error }
  async function decodeOnePhoto(file, labelPrefix, mode) {
    const photoStartedAt = Date.now();
    const photoTimedOut = () => Date.now() - photoStartedAt > 60000;
    const photoStopped = () => qrPhotoCancelled || photoTimedOut();
    let bitmap = null;
    let objectUrl = null;
    try {
      try {
        bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      } catch (e) {
        objectUrl = URL.createObjectURL(file);
        bitmap = await new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = objectUrl;
        });
      }
      // 超大相先縮到長邊 2600px，減低記憶體同解碼負載
      if (Math.max(bitmap.width, bitmap.height) > 2600) {
        const shrink = 2600 / Math.max(bitmap.width, bitmap.height);
        const shrunk = document.createElement('canvas');
        shrunk.width = Math.round(bitmap.width * shrink);
        shrunk.height = Math.round(bitmap.height * shrink);
        shrunk.getContext('2d').drawImage(bitmap, 0, 0, shrunk.width, shrunk.height);
        if (bitmap.close) bitmap.close();
        bitmap = shrunk;
      }
      const width = bitmap.width;
      const height = bitmap.height;

      const makeCanvas = (sx, sy, cropW, cropH, scale) => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(cropW * scale));
        canvas.height = Math.max(1, Math.round(cropH * scale));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(bitmap, sx, sy, cropW, cropH, 0, 0, canvas.width, canvas.height);
        return canvas;
      };

      // 1) 先試全張相，逐個尺寸試：反光/螢幕相嘅 QR 對縮放比例好敏感，
      //    同一張相某個尺寸讀唔到，縮細少少反而讀到（2026-12-21 實測）
      let text = null;
      const longEdge = Math.max(width, height);
      const fullSizes = [2000, 1600, 1400, 1200, 1000, 900, 800]
        .filter(size => size < longEdge);
      fullSizes.unshift(Math.min(longEdge, 2000));
      for (const size of (mode === 'ocr' ? [] : [...new Set(fullSizes)])) {
        if (photoStopped()) break;
        const scale = size / longEdge;
        text = await decodeQrCanvasStrong(makeCanvas(0, 0, width, height, scale));
        if (text) { const parsed = parseQrPayload(text); if (parsed && parsed.plate && parsed.volume > 0) return { parsed }; }
      }
      // 1a) 全張讀唔到 QR，試下係咪收貨單截圖，用 OCR 讀文字
      if (mode === 'ocr' && !photoStopped()) {
        try {
          if (el.photoCancelText) el.photoCancelText.textContent = `${labelPrefix}🔍 用文字辨認讀收貨單…（第一次要載入辨認引擎）`;
          const ocrParsed = await recognizeDeliveryNote(bitmap, width, height);
          if (ocrParsed && ocrParsed.__missing) {
            return { error: 'ocr-missing', message: `讀唔到${ocrParsed.__missing.join('、')}` };
          }
          if (ocrParsed && !qrPhotoCancelled) return { parsed: ocrParsed };
        } catch (e) {
          return { error: 'ocr', message: (e && e.message) ? e.message : String(e) };
        }
      }

      if (mode === 'ocr') {
        if (qrPhotoCancelled) return { error: 'cancelled' };
        return { error: 'notfound' };
      }

      // 1b) 加強對比（灰階拉闊）全張再試兩個尺寸
      for (const size of [1400, 1000]) {
        if (photoStopped()) break;
        if (size >= longEdge) continue;
        const scale = size / longEdge;
        const canvas = enhanceCanvasContrast(makeCanvas(0, 0, width, height, scale));
        text = await decodeQrCanvasStrong(canvas);
        if (text) { const parsed = parseQrPayload(text); if (parsed && parsed.plate && parsed.volume > 0) return { parsed }; }
      }

      // 1c) 去螢幕紋：先縮到細尺寸再放大，斜紋會被平均走
      //     （2026-12-21 實測：有紋相縮到 400px 再放大即讀到）
      for (const smallEdge of [500, 420, 350]) {
        if (photoStopped()) break;
        if (smallEdge >= longEdge) continue;
        const smallScale = smallEdge / longEdge;
        const small = makeCanvas(0, 0, width, height, smallScale);
        const canvas = document.createElement('canvas');
        const upScale = 1000 / Math.max(small.width, small.height);
        canvas.width = Math.round(small.width * upScale);
        canvas.height = Math.round(small.height * upScale);
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
        text = await decodeQrCanvasStrong(canvas);
        if (text) { const parsed = parseQrPayload(text); if (parsed && parsed.plate && parsed.volume > 0) return { parsed }; }
      }

      // 2) 自動放大分區搜尋：將相切成重疊嘅正方形區塊逐格放大掃，
      //    QR 喺相入面偏左、偏上、細、反光都搵到。由近中央開始掃。
      const tiles = [];
      for (const ratio of [0.7, 0.6, 0.5, 0.45, 0.4]) {
        const tileSize = Math.min(width, height, Math.round(width * ratio));
        const step = Math.max(60, Math.round(tileSize * 0.3));
        const xs = [];
        for (let x = 0; x <= width - tileSize; x += step) xs.push(Math.min(x, width - tileSize));
        if (xs[xs.length - 1] !== width - tileSize) xs.push(width - tileSize);
        const ys = [];
        for (let y = 0; y <= height - tileSize; y += step) ys.push(Math.min(y, height - tileSize));
        if (ys[ys.length - 1] !== height - tileSize) ys.push(height - tileSize);
        for (const sy of ys) {
          for (const sx of xs) {
            const cx = sx + tileSize / 2, cy = sy + tileSize / 2;
            const dist = Math.hypot(cx - width / 2, cy - height * 0.4);
            tiles.push({ sx, sy, size: tileSize, dist });
          }
        }
      }
      tiles.sort((a, b) => a.dist - b.dist);
      // 上限 72 格，避免讀唔到嘅相無限期燒 CPU
      if (tiles.length > 72) tiles.length = 72;

      for (let i = 0; i < tiles.length; i++) {
        if (photoStopped()) break;
        const t = tiles[i];
        if (i % 4 === 0 && el.photoCancelText) el.photoCancelText.textContent = `${labelPrefix}🔍 自動放大搜尋 QR 中… (${i + 1}/${tiles.length})`;
        // 每格都讓出主線程，解碼期間畫面保持有反應，唔會假死
        await new Promise(resolve => setTimeout(resolve, 0));
        // 區塊放大到約 900px 闊嚟解碼
        const scale = Math.min(2, Math.max(1, 900 / t.size));
        text = await decodeQrCanvasStrong(makeCanvas(t.sx, t.sy, t.size, t.size, scale));
        if (text) { const parsed = parseQrPayload(text); if (parsed && parsed.plate && parsed.volume > 0) return { parsed }; }
      }

      // 3) 最後一招：加強對比後再掃較大區塊
      if (el.photoCancelText) el.photoCancelText.textContent = `${labelPrefix}🔍 加強對比再試…`;
      const retryTiles = photoStopped() ? [] : tiles.filter(t => t.size >= width * 0.5).slice(0, 24);
      for (const t of retryTiles) {
        if (photoStopped()) break;
        await new Promise(resolve => setTimeout(resolve, 0));
        const scale = Math.min(2, Math.max(1, 900 / t.size));
        const canvas = enhanceCanvasContrast(makeCanvas(t.sx, t.sy, t.size, t.size, scale));
        text = await decodeQrCanvasStrong(canvas);
        if (text) { const parsed = parseQrPayload(text); if (parsed && parsed.plate && parsed.volume > 0) return { parsed }; }
      }

      if (qrPhotoCancelled) return { error: 'cancelled' };
      if (photoTimedOut()) return { error: 'timeout' };
      if (zxingLoadFailed && !zxingLoadOk) return { error: 'loadfail' };
      return { error: 'notfound' };
    } catch (e) {
      return { error: 'failed' };
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (bitmap && bitmap.close) bitmap.close();
    }
  }

  // 相片讀取（支援多選）：逐張讀，讀完一次過確認加入，
  // 車次跟到達時間排，相同就對完成時間
  async function handleQrPhotos(fileList, mode) {
    const files = Array.from(fileList || []);
    if (files.length === 0 || qrPhotoBusy) return;
    if (typeof jsQR !== 'function') {
      alert('QR 解碼庫載入唔到，請重新整理頁面再試。');
      return;
    }
    qrPhotoBusy = true;
    qrPhotoCancelled = false;
    if (el.photoCancelBar) el.photoCancelBar.style.display = 'flex';
    const collected = [];
    const failures = [];
    const failureDetails = [];
    try {
      for (let i = 0; i < files.length; i++) {
        if (qrPhotoCancelled) break;
        const prefix = files.length > 1 ? `第 ${i + 1}/${files.length} 張：` : '';
        if (el.photoCancelText) el.photoCancelText.textContent = `${prefix}🔍 讀緊相片…`;
        const result = await decodeOnePhoto(files[i], prefix, mode);
        if (result.parsed) collected.push(result.parsed);
        else if (result.error !== 'cancelled') { failures.push(result.error); failureDetails.push(result); }
      }
    } finally {
      qrPhotoBusy = false;
      if (el.photoCancelBar) el.photoCancelBar.style.display = 'none';
      el.qrPhotoInput.value = '';
      if (el.ocrPhotoInput) el.ocrPhotoInput.value = '';
    }

    if (collected.length === 0) {
      if (qrPhotoCancelled) { showToast('✕ 已取消相片讀取'); return; }
      const ocrFailure = failureDetails.find(f => f.error === 'ocr');
      if (ocrFailure) {
        alert(`收貨單辨認引擎出問題：\n\n${ocrFailure.message}\n\n請確認 GitHub 已上載齊所有檔案（包括 tesseract、worker、core 同兩個 traineddata 檔案），再重新整理頁面試一次。`);
      } else if (failures.includes('loadfail')) {
        alert('相片入面讀唔到 QR Code，而且強力解碼器載入唔到。\n\n請檢查 GitHub 有冇上載 zxing-reader.js 同 zxing_reader.wasm 兩個檔案，缺一不可。\n\n暫時可以改用鏡頭掃描。');
      } else if (failures.includes('timeout')) {
        alert('有相片讀咗 60 秒都讀唔到，已經自動停低，避免部電話長時間高負載。\n\n試下影近啲、避開反光，或者改用鏡頭掃描。');
      } else {
        const missingDetail = failureDetails.filter(f => f.message).map(f => f.message).join('；');
        alert(mode === 'ocr'
          ? `相片入面讀唔到收貨單資料${missingDetail ? '（' + missingDetail + '）' : ''}。\n\n請用收貨單詳細畫面截圖，確保車牌同各行資料完整入鏡。`
          : '相片入面讀唔到 QR Code。\n\n試下影近啲、避開反光，或者改用鏡頭掃描。');
      }
      return;
    }

    // 跟到達日期時間排，相同就對完成時間（QR 冇到達時間，用加英泥時間）
    collected.sort((a, b) => {
      const ka = `${a.date || currentDate}|${a.arrivalTime || a.mixTime || '99:99'}|${a.completedTime || '99:99'}`;
      const kb = `${b.date || currentDate}|${b.arrivalTime || b.mixTime || '99:99'}|${b.completedTime || '99:99'}`;
      return ka.localeCompare(kb);
    });

    const needConfirm = collected.length > 1 || collected.some(p => p.source === 'ocr');
    if (needConfirm) {
      const lines = collected.map((p, i) =>
        `${i + 1}. ${p.plate}｜${p.deliveryNote || '冇單號'}${plantOfTruck(p) ? '（' + plantOfTruck(p) + '廠）' : ''}｜${p.spec || '未讀到規格'}｜${p.volume} m³｜到 ${p.arrivalTime || p.mixTime || '—'}${p.completedTime ? '｜完 ' + p.completedTime : ''}`
      ).join('\n');
      const ok = confirm(
        `讀到 ${collected.length} 架車，係咪按到達時間順序加入？\n\n${lines}` +
        (failures.length > 0 ? `\n\n另外有 ${failures.length} 張相讀唔到，唔會加入（${failureDetails.map(f => f.message || f.error).join('；')}）。` : '') +
        (qrPhotoCancelled ? '\n\n（你中途取消咗，之後嘅相未讀）' : '')
      );
      if (!ok) { showToast('✕ 已取消加入'); return; }
    }

    let added = 0;
    let skipped = 0;
    for (const parsed of collected) {
      if (addTruckFromQr(parsed, { silent: collected.length > 1 })) added += 1;
      else skipped += 1;
    }
    if (added > 0) {
      const slot = getCurrentSlot();
      sortSlotTrucksByTime(slot);
      saveAllData();
      render();
    }
    if (collected.length > 1) {
      showToast(`✅ 已加入 ${added} 架車${skipped > 0 ? `，${skipped} 架重複或日期唔同跳過` : ''}${failures.length > 0 ? `，${failures.length} 張讀唔到` : ''}`);
    }
  }

  // ---------- Modals ----------
  function openEditModal(id) {
    const slot = getCurrentSlot();
    const truck = slot.trucks.find(t => t.id === id);
    if (!truck) return;
    
    el.editId.value = id;
    el.editPlate.value = truck.plate || '';
    el.editVolume.value = truck.volume;
    el.editMixTime.value = truck.mixTime || '';
    el.editTime.value = truck.time;
    el.editCompletedTime.value = truck.completedTime || '';
    el.editBodyNumber.value = truck.bodyNumber || '';
    el.editSlump.value = truck.slump || '';
    el.editRemark.value = truck.remark || '';
    if (el.editSpec) el.editSpec.value = truck.spec || '';
    if (el.editPlant) el.editPlant.value = truck.plant || '';
    el.editModal.classList.remove('hidden');
  }

  function saveEdit() {
    const id = el.editId.value;
    const volStr = el.editVolume.value.trim();
    const time = el.editTime.value;
    const completedTime = el.editCompletedTime.value; 

    if (!volStr || isNaN(volStr) || parseFloat(volStr) <= 0) {
      alert('請輸入有效嘅立方數');
      return;
    }
    if (!time) {
      alert('請選擇到達時間');
      return;
    }

    const slot = getCurrentSlot();
    const truck = slot.trucks.find(t => t.id === id);
    if (truck) {
      truck.plate = el.editPlate.value.trim().toUpperCase();
      truck.volume = parseFloat(volStr);
      truck.mixTime = el.editMixTime.value;
      truck.time = time;
      truck.completedTime = completedTime ? completedTime : null;
      truck.bodyNumber = el.editBodyNumber.value.trim();
      truck.slump = el.editSlump.value.trim();
      truck.remark = el.editRemark.value.trim();
      if (el.editSpec) truck.spec = el.editSpec.value.trim();
      if (el.editPlant) truck.plant = el.editPlant.value;
      saveAllData();
      render();
      showToast(`✅ 記錄已更新`);
    }
    el.editModal.classList.add('hidden');
  }

  function openSettings() {
    const slot = getCurrentSlot();
    el.settingName.value = slot.name;
    el.settingTarget.value = slot.target != null ? slot.target : '';
    el.settingSpec.value = slot.spec || '';
    el.settingCapacity.value = slot.capacity != null ? slot.capacity : '';
    if (el.settingStartTime) el.settingStartTime.value = slot.startTime || '';
    el.settingsModal.classList.remove('hidden');
  }

  function saveSettings() {
    const slot = getCurrentSlot();
    slot.name = el.settingName.value.trim() || '未命名槽';
    
    const targetStr = el.settingTarget.value.trim();
    slot.target = targetStr === '' ? null : parseFloat(targetStr);
    
    slot.spec = el.settingSpec.value.trim();
    
    const capacityStr = el.settingCapacity.value.trim();
    slot.capacity = capacityStr === '' ? null : parseFloat(capacityStr);
    slot.startTime = el.settingStartTime ? el.settingStartTime.value : (slot.startTime || '');

    saveAllData();
    el.settingsModal.classList.add('hidden');
    render();
  }

  function deleteSlot() {
    const day = getDayData(currentDate);
    if (day.slots.length <= 1) {
      alert('最少要保留一個槽！');
      return;
    }
    if (!confirm(`確定刪除「${getCurrentSlot().name}」及其所有記錄？`)) return;

    day.slots = day.slots.filter(s => s.id !== day.currentSlotId);
    day.currentSlotId = day.slots[0].id;
    saveAllData();
    el.settingsModal.classList.add('hidden');
    render();
  }

  // ---------- Report Generation ----------
  function generateReport() {
    const slot = getCurrentSlot();
    const trucks = slot.trucks;
    
    if (trucks.length === 0) {
      alert('此槽未有記錄，無法生成報表。');
      return;
    }

    const active = activeTrucks(trucks);
    const returned = returnedTrucks(trucks);
    const totalVol = active.reduce((sum, t) => sum + t.volume, 0);
    const returnedVol = returned.reduce((sum, t) => sum + t.volume, 0);
    const startTime = trucks[0].time;
    
    const lastTruck = trucks[trucks.length - 1];
    const endTime = lastTruck.completedTime || lastTruck.time;
    const totalDuration = timeDiffMinutes(startTime, endTime);

    const bodyNumberTrucks = trucks.filter(t => t.bodyNumber);

    let html = `
      <div class="report-section">
        <div class="report-title">${slot.name} - ${currentDate}</div>
        <div class="report-row"><span class="report-label">石矢規格:</span> <span class="report-val">${slot.spec || '未設定'}</span></div>
        <div class="report-row"><span class="report-label">總落石矢量:</span> <span class="report-val" style="color:var(--primary)">${totalVol.toFixed(1)} m³</span></div>
        <div class="report-row"><span class="report-label">總車數:</span> <span class="report-val">${active.length} 架${returned.length > 0 ? `（另有回廠 ${returned.length} 架唔計）` : ''}</span></div>
      </div>

      <div class="report-section">
        <div class="report-title">按規格已到</div>
        ${groupTrucksBySpec(active).map(g => `<div class="report-row"><span class="report-label">${escapeHtml(g.spec)}:</span> <span class="report-val">${g.volume.toFixed(1)} m³ (${g.count} 架)</span></div>`).join('')}
      </div>

      <div class="report-section">
        <div class="report-title">按廠及規格已到</div>
        ${groupTrucksByPlantAndSpec(active).map(pg => `
          <div class="report-row"><span class="report-label"><strong>${escapeHtml(pg.plant)}${pg.plant === '未註明廠' ? '' : '廠'}</strong>:</span> <span class="report-val">${pg.volume.toFixed(1)} m³ (${pg.count} 架)</span></div>
          ${pg.specs.map(g => `<div class="report-row" style="padding-left:14px;"><span class="report-label">${escapeHtml(g.spec)}:</span> <span class="report-val">${g.volume.toFixed(1)} m³ (${g.count} 架)</span></div>`).join('')}
        `).join('')}
      </div>

      ${returned.length > 0 ? `
      <div class="report-section">
        <div class="report-title">🏭 全車回廠（唔計入總數）</div>
        <div class="report-row"><span class="report-label">回廠總數:</span> <span class="report-val">${returnedVol.toFixed(1)} m³ (${returned.length} 架)</span></div>
        ${groupTrucksBySpec(returned).map(g => `<div class="report-row"><span class="report-label">${escapeHtml(g.spec)}:</span> <span class="report-val">${g.volume.toFixed(1)} m³ (${g.count} 架)</span></div>`).join('')}
        ${returned.map(t => `<div class="report-row"><span class="report-label">#${trucks.indexOf(t) + 1} ${escapeHtml(t.plate || '無車牌')}${plantOfTruck(t) ? '（' + plantOfTruck(t) + '廠）' : ''} ${escapeHtml(t.spec || '')}:</span> <span class="report-val">${Number(t.volume).toFixed(1)} m³</span></div>`).join('')}
      </div>` : ''}

      <div class="report-section">
        <div class="report-title">時間記錄</div>
        ${slot.startTime ? `<div class="report-row"><span class="report-label">預定開槽時間:</span> <span class="report-val">${slot.startTime}</span></div>` : ''}
        <div class="report-row"><span class="report-label">第一車到達:</span> <span class="report-val">${startTime}</span></div>
        <div class="report-row"><span class="report-label">收槽時間 (最後車):</span> <span class="report-val">${endTime}</span></div>
        <div class="report-row"><span class="report-label">總共用時:</span> <span class="report-val" style="color:var(--warning)">${formatDuration(totalDuration)}</span></div>
      </div>

      <div class="report-section">
        <div class="report-title">車身編號</div>
        ${bodyNumberTrucks.length > 0 ? `
          <ul style="margin: 4px 0 0 18px; font-size: 0.85rem; color: var(--text-dim);">
            ${bodyNumberTrucks.map(t => `<li>車牌: ${escapeHtml(t.plate || '無')}（車身編號: ${escapeHtml(t.bodyNumber)}）</li>`).join('')}
          </ul>
        ` : '<div class="report-row" style="font-size:0.85rem; color:var(--text-dim);">未有車身編號記錄</div>'}
      </div>

      <div class="report-section">
        <div class="report-title">車輛明細</div>
        ${trucks.map((t, i) => {
          const isDone = !!t.completedTime;
          const duration = isDone ? timeDiffMinutes(t.time, t.completedTime) : 0;
          const transport = (t.mixTime && t.time) ? timeDiffMinutes(t.mixTime, t.time) : null;
          
          const mixTimeDisplay = t.mixTime ? `英泥: ${t.mixTime} | ` : '';
          const transportDisplay = transport !== null ? ` | <span style="color:var(--warning)">運輸: ${transport}分</span>` : '';
          
          const timeDisplay = isDone 
            ? `到達: ${t.time} 至 完成: ${t.completedTime} <span style="color:var(--primary)">(用咗 ${duration} 分鐘)</span>`
            : `到達: ${t.time} <span style="color:var(--text-dim)">(未完成)</span>`;

          return `
          <div style="margin-bottom: 12px; font-size: 0.85rem; padding-bottom: 8px; border-bottom: 1px solid var(--surface2);">
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <strong style="font-size: 0.95rem;">#${i+1} ${escapeHtml(t.plate || '無車牌')}</strong>
              <strong style="color:var(--primary)">${t.volume}m³</strong>
            </div>
            <div style="color:var(--text); margin-bottom: 4px;">
              ${mixTimeDisplay}${timeDisplay}${transportDisplay}
            </div>
            <div style="color:var(--text-dim);">
              ${t.returned ? `🏭 全車回廠 | ` : ''}
              ${plantOfTruck(t) ? `${plantOfTruck(t)}廠 | ` : ''}
              ${t.spec ? `規格: ${escapeHtml(t.spec)} | ` : ''}
              ${t.cumulativeVolume != null ? `累計: ${Number(t.cumulativeVolume).toFixed(1)} m³ | ` : ''}
              ${t.deliveryNote ? `單號: ${escapeHtml(t.deliveryNote)} | ` : ''}
              ${t.slump ? `Slump: ${escapeHtml(t.slump)} | ` : ''} 
              ${t.bodyNumber ? `車身編號: ${escapeHtml(t.bodyNumber)} | ` : ''}
            </div>
            ${t.remark ? `<div style="color:var(--warning); margin-top: 2px;">📝 ${escapeHtml(t.remark)}</div>` : ''}
          </div>
        `}).join('')}
      </div>
    `;

    el.reportContent.innerHTML = html;
    el.reportModal.classList.remove('hidden');
  }

  // ---------- Export & Backup ----------
  function exportCsv() {
    const slot = getCurrentSlot();
    if (slot.trucks.length === 0) {
      alert('此槽未有記錄，無法匯出。');
      return;
    }

    let csvContent = "\uFEFF"; 
    csvContent += "日期,槽名稱,預定開槽時間,規格,車次,廠,車牌,立方數 (m³),加英泥時間,到達時間,完成時間,用時(分鐘),車身編號,Slump,備註,送貨單編號,累計送貨量 (m³),產品編號,每車規格,狀態\n";

    slot.trucks.forEach((t, idx) => {
      const duration = t.completedTime ? timeDiffMinutes(t.time, t.completedTime) : '';
      csvContent += [currentDate, slot.name, slot.startTime || '', slot.spec || '', idx + 1, plantOfTruck(t) ? plantOfTruck(t) + '廠' : '', t.plate || '', t.volume, t.mixTime || '', t.time, t.completedTime || '', duration, t.bodyNumber || '', t.slump || '', t.remark || '', t.deliveryNote || '', t.cumulativeVolume == null ? '' : t.cumulativeVolume, t.productCode || '', t.spec || '', t.returned ? '全車回廠' : (t.completedTime ? '已完成' : '未完成')].map(csvCell).join(',') + "\n";
    });

    csvContent += `\n總計（唔計回廠）,${activeTrucks(slot.trucks).reduce((sum, t) => sum + t.volume, 0).toFixed(1)},\n`;
    const returnedCsv = returnedTrucks(slot.trucks);
    if (returnedCsv.length > 0) {
      csvContent += `回廠總計,${returnedCsv.reduce((sum, t) => sum + t.volume, 0).toFixed(1)},${returnedCsv.length} 架\n`;
    }
    if (slot.target != null) {
      csvContent += `當日目標,${slot.target},\n`;
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `落石矢記錄_${currentDate}_${slot.name}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function downloadBackup() {
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `落石矢備份_${formatDate(new Date())}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function importBackup(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
      try {
        const importedData = JSON.parse(e.target.result);
        if (typeof importedData !== 'object' || importedData === null) {
          throw new Error('格式錯誤');
        }
        
        if (confirm('確定要覆蓋現有嘅所有記錄嗎？此操作無法復原。')) {
          data = importedData;
          saveAllData();
          render();
          el.backupModal.classList.add('hidden');
          alert('還原成功！');
        }
      } catch (err) {
        alert('讀取失敗，請確保檔案是正確的 JSON 備份檔。');
      }
      event.target.value = '';
    };
    reader.readAsText(file);
  }

  // ---------- Event Listeners ----------
  el.btnAdd.addEventListener('click', addTruck);
  el.btnAddSlot.addEventListener('click', addNewSlot);
  
  el.btnReport.addEventListener('click', generateReport);
  el.btnExportCsv.addEventListener('click', exportCsv);

  el.truckList.addEventListener('click', (e) => {
    const btnDelete = e.target.closest('.btn-delete');
    if (btnDelete) deleteTruck(btnDelete.dataset.id);
    
    const btnEdit = e.target.closest('.btn-edit');
    if (btnEdit) openEditModal(btnEdit.dataset.id);

    const btnComplete = e.target.closest('.btn-complete');
    if (btnComplete) markComplete(btnComplete.dataset.id);

    const btnUndo = e.target.closest('.btn-undo');
    if (btnUndo) undoComplete(btnUndo.dataset.id);

    const btnReturn = e.target.closest('.btn-return');
    if (btnReturn) returnTruck(btnReturn.dataset.id);

    const btnUnreturn = e.target.closest('.btn-unreturn');
    if (btnUnreturn) unreturnTruck(btnUnreturn.dataset.id);

    const btnEarlier = e.target.closest('.btn-move-earlier');
    if (btnEarlier) moveTruck(btnEarlier.dataset.id, -1);

    const btnLater = e.target.closest('.btn-move-later');
    if (btnLater) moveTruck(btnLater.dataset.id, 1);
  });

  el.truckList.addEventListener('change', (e) => {
    const checkbox = e.target.closest('.truck-select');
    if (!checkbox) return;
    if (checkbox.checked) selectedTruckIds.add(checkbox.dataset.id);
    else selectedTruckIds.delete(checkbox.dataset.id);
    render();
  });

  if (el.btnTogglePlant) el.btnTogglePlant.addEventListener('click', () => {
    showPlantBreakdown = !showPlantBreakdown;
    render();
  });
  if (el.btnToggleReturned) el.btnToggleReturned.addEventListener('click', () => {
    showReturnedDetail = !showReturnedDetail;
    render();
  });
  if (el.btnSelectMode) el.btnSelectMode.addEventListener('click', () => {
    selectMode = !selectMode;
    if (selectMode) sortMode = false;
    if (!selectMode) selectedTruckIds = new Set();
    render();
  });
  if (el.btnSortMode) el.btnSortMode.addEventListener('click', () => {
    sortMode = !sortMode;
    if (sortMode) { selectMode = false; selectedTruckIds = new Set(); }
    render();
  });

  document.getElementById('btn-settings').addEventListener('click', openSettings);
  el.btnCloseSettings.addEventListener('click', () => el.settingsModal.classList.add('hidden'));
  el.btnSaveSettings.addEventListener('click', saveSettings);
  el.btnDeleteSlot.addEventListener('click', deleteSlot);

  el.btnCloseEdit.addEventListener('click', () => el.editModal.classList.add('hidden'));
  el.btnSaveEdit.addEventListener('click', saveEdit);

  el.btnCloseReport.addEventListener('click', () => el.reportModal.classList.add('hidden'));
  el.btnCloseReportBottom.addEventListener('click', () => el.reportModal.classList.add('hidden'));

  el.btnBackup.addEventListener('click', () => el.backupModal.classList.remove('hidden'));
  el.btnCloseBackup.addEventListener('click', () => el.backupModal.classList.add('hidden'));
  el.btnDownloadBackup.addEventListener('click', downloadBackup);
  el.importFile.addEventListener('change', importBackup);

  el.btnPrev.addEventListener('click', () => {
    const d = parseDate(currentDate);
    d.setDate(d.getDate() - 1);
    currentDate = formatDate(d);
    render();
  });
  el.btnNext.addEventListener('click', () => {
    const d = parseDate(currentDate);
    d.setDate(d.getDate() + 1);
    currentDate = formatDate(d);
    render();
  });
  el.btnToday.addEventListener('click', () => {
    currentDate = formatDate(new Date());
    render();
  });
  el.dateInput.addEventListener('change', () => {
    currentDate = el.dateInput.value;
    render();
  });

  el.btnClearDay.addEventListener('click', clearSlot);

  if (el.btnScanQr) el.btnScanQr.addEventListener('click', startCameraScan);
  if (el.qrPhotoInput) el.qrPhotoInput.addEventListener('click', () => {
    el.qrPhotoInput.value = '';
  });
  if (el.ocrPhotoInput) el.ocrPhotoInput.addEventListener('click', () => {
    el.ocrPhotoInput.value = '';
  });
  if (el.qrPhotoInput) el.qrPhotoInput.addEventListener('change', (e) => handleQrPhotos(e.target.files, 'qr'));
  if (el.ocrPhotoInput) el.ocrPhotoInput.addEventListener('change', (e) => handleQrPhotos(e.target.files, 'ocr'));
  if (el.btnCloseCamera) el.btnCloseCamera.addEventListener('click', stopCameraScan);
  if (el.btnCancelPhoto) el.btnCancelPhoto.addEventListener('click', () => {
    qrPhotoCancelled = true;
    if (el.photoCancelText) el.photoCancelText.textContent = '取消緊…';
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && qrScanning) stopCameraScan();
  });
  if (el.btnCameraPhoto) el.btnCameraPhoto.addEventListener('click', () => {
    stopCameraScan();
  });

  setInterval(() => {
    try {
      const slot = getCurrentSlot();
      const arrived = activeTrucks(slot.trucks).reduce((sum, t) => sum + t.volume, 0);
      const target = slot.target != null ? slot.target : 0;
      const remaining = Math.max(0, target - arrived);
      const capacity = slot.capacity != null && slot.capacity > 0 ? slot.capacity : null;
      const needed = capacity && remaining > 0 ? Math.ceil(remaining / capacity) : 0;
      updateETA(slot, remaining, needed);
    } catch (e) { /* ignore */ }
  }, 60000);

  // ---------- Init ----------
  const versionEl = document.getElementById('app-version');
  if (versionEl) versionEl.textContent = APP_VERSION;
  const versionFooterEl = document.getElementById('app-version-footer');
  if (versionFooterEl) versionFooterEl.textContent = APP_VERSION;
  document.title = `落石矢進度 ${APP_VERSION}`;
  // 背景預熱強力解碼器，開相機/揀相嗰陣唔使等載入
  setTimeout(() => {
    try {
      if (prepareZxing() && window.ZXingWASM && window.ZXingWASM.readBarcodes) {
        const blank = new ImageData(16, 16);
        window.ZXingWASM.readBarcodes(blank, { formats: ['QRCode'] }).catch(() => {});
      }
    } catch (e) { /* ignore */ }
  }, 800);
  el.truckTime.value = nowTimeString();
  render();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();