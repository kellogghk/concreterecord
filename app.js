(function () {
  'use strict';

  // App 版本：每次出新版，呢度同 sw.js 嘅 CACHE_NAME 一齊改（v1、v2、v3…）
  const APP_VERSION = 'v1';

  // ---------- State ----------
  let currentDate = formatDate(new Date());
  let data = loadAllData();
  let currentSlotId = null;

  // ---------- DOM ----------
  const el = {
    dateInput: document.getElementById('current-date'),
    slotTabs: document.getElementById('slot-tabs'),
    btnAddSlot: document.getElementById('btn-add-slot'),
    slotNameDisplay: document.getElementById('slot-name-display'),
    displayTarget: document.getElementById('display-target'),
    displaySpec: document.getElementById('display-spec'),
    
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
    cameraModal: document.getElementById('camera-modal'),
    btnCloseCamera: document.getElementById('btn-close-camera'),
    btnCameraPhoto: document.getElementById('btn-camera-photo'),
    qrVideo: document.getElementById('qr-video'),
    cameraStatus: document.getElementById('camera-status'),
    cameraWrap: document.getElementById('camera-wrap'),
    focusRing: document.getElementById('focus-ring'),
    btnMacro: document.getElementById('btn-macro'),
    btnZoomIn: document.getElementById('btn-zoom-in'),
    btnZoomOut: document.getElementById('btn-zoom-out'),
    zoomLabel: document.getElementById('zoom-label'),
    btnTorch: document.getElementById('btn-torch'),

    // Toast
    toast: document.getElementById('toast'),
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

  // 用最近 1 小時完成車輛「入場至離開」時間估算
  function computeEtaEstimate(slot, remainingVol, neededTrucks, referenceMs, dateStr) {
    const trucks = (slot && slot.trucks) || [];
    const completed = trucks
      .filter(t => t.completedTime && t.time)
      .map(t => {
        const arrivalMs = dateTimeMs(dateStr, t.time);
        let completedMs = dateTimeMs(dateStr, t.completedTime);
        if (arrivalMs !== null && completedMs !== null && completedMs < arrivalMs) completedMs += 24 * 60 * 60 * 1000;
        return { truck: t, arrivalMs, completedMs, durationMins: (completedMs - arrivalMs) / 60000 };
      })
      .filter(x => x.arrivalMs !== null && x.completedMs !== null && x.durationMins > 0 && x.durationMins <= 12 * 60)
      .sort((a, b) => a.completedMs - b.completedMs);

    const incomplete = trucks.filter(t => !t.completedTime && t.time);
    if (completed.length === 0) {
      return { ok: false, reason: 'no-completed', sampleCount: 0, incompleteCount: incomplete.length };
    }

    let anchorMs = referenceMs;
    let recent = completed.filter(x => x.completedMs > anchorMs - 60 * 60000 && x.completedMs <= anchorMs + 5 * 60000);
    let windowLabel = '最近1小時';
    if (recent.length === 0) {
      // 唔係即時睇緊（例如翻查舊日期），用最後完成時間向前 1 小時
      anchorMs = completed[completed.length - 1].completedMs;
      recent = completed.filter(x => x.completedMs > anchorMs - 60 * 60000 && x.completedMs <= anchorMs);
      windowLabel = '最後完成前1小時';
    }
    if (recent.length === 0) recent = [completed[completed.length - 1]];

    const avgMins = recent.reduce((sum, x) => sum + x.durationMins, 0) / recent.length;

    // 已經入場、未完成嘅車，仲要幾耐先離開（用平均時間扣已等時間）
    let currentRemainingMins = 0;
    incomplete.forEach(t => {
      const arrivalMs = dateTimeMs(dateStr, t.time);
      if (arrivalMs === null) return;
      const elapsedMins = Math.max(0, (referenceMs - arrivalMs) / 60000);
      // 如果入場時間係未來（翻查舊資料），唔好亂計
      if (elapsedMins > 12 * 60) return;
      currentRemainingMins = Math.max(currentRemainingMins, Math.max(0, avgMins - elapsedMins));
    });

    const durationMins = currentRemainingMins + avgMins * Math.max(0, neededTrucks || 0);
    const finishMs = Math.max(referenceMs, anchorMs) + durationMins * 60000;
    return {
      ok: true,
      durationMins,
      finishMs,
      finishTime: formatClock(finishMs),
      sampleCount: recent.length,
      avgMins,
      currentRemainingMins,
      incompleteCount: incomplete.length,
      windowLabel
    };
  }
  window.__computeEtaEstimate = computeEtaEstimate;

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

    el.slotNameDisplay.textContent = slot.name;
    el.displayTarget.textContent = slot.target != null ? slot.target + ' m³' : '未設定';
    const specGroups = groupTrucksBySpec(slot.trucks);
    const specsInSlot = specGroups.map(g => g.spec).filter(spec => spec !== '未註明規格');
    el.displaySpec.textContent = specsInSlot.length > 0 ? specsInSlot.join('、') : (slot.spec ? slot.spec : '未設定');
    if (el.truckSpec && !el.truckSpec.value) {
      const lastTruck = slot.trucks[slot.trucks.length - 1];
      el.truckSpec.value = (lastTruck && lastTruck.spec) || slot.spec || '';
    }

    const arrived = slot.trucks.reduce((sum, t) => sum + t.volume, 0);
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
      }
    }

    updateETA(slot, remaining, neededTrucks);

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
        item.className = `truck-item ${isDone ? 'completed' : ''}`;
        
        item.innerHTML = `
          <div class="truck-main-row">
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
            ${isDone 
              ? `<button class="btn-action btn-undo" data-id="${t.id}">↩️ 取消完成</button>`
              : `<button class="btn-action btn-complete" data-id="${t.id}">⏱️ 標記完成</button>`
            }
            <button class="btn-action btn-edit" data-id="${t.id}">✏️ 改</button>
            <button class="btn-delete" data-id="${t.id}">🗑️ 刪</button>
          </div>
        `;
        el.truckList.appendChild(item);
      });
    }

    if (!el.truckTime.value) el.truckTime.value = nowTimeString();
  }

  function updateETA(slot, remainingVol, neededTrucks) {
    const incompleteCount = slot.trucks.filter(t => !t.completedTime).length;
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
      if (el.etaDetail) el.etaDetail.textContent = '要有一架車標記完成，先可以用最近1小時入場至離開時間估算。';
      return;
    }
    el.etaDuration.textContent = formatDuration(estimate.durationMins);
    el.etaFinishTime.textContent = estimate.finishTime;
    if (el.etaDetail) {
      el.etaDetail.textContent = `根據${estimate.windowLabel} ${estimate.sampleCount} 架完成車，平均每車入場至離開 ${Math.round(estimate.avgMins)} 分鐘估算` +
        (estimate.incompleteCount > 0 ? `，包括而家未完成嘅 ${estimate.incompleteCount} 架` : '') + '。';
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
    truck.completedTime = nowTimeString();
    saveAllData();
    render();
    showToast(`✅ 已完成 #${truck.plate || '車輛'}`);
  }

  function undoComplete(id) {
    const slot = getCurrentSlot();
    const truck = slot.trucks.find(t => t.id === id);
    if (!truck) return;
    truck.completedTime = null;
    saveAllData();
    render();
    showToast(`↩️ 已取消完成狀態`);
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

  function addTruckFromQr(parsed) {
    if (parsed.date && parsed.date !== currentDate) {
      const ok = confirm(`QR Code 日期係 ${parsed.date}，同而家揀緊嘅 ${currentDate} 唔同。\n\n係咪轉去 ${parsed.date} 加入呢架車？`);
      if (!ok) return false;
      currentDate = parsed.date;
    }

    const day = getDayData(currentDate);
    if (parsed.deliveryNote) {
      for (const slot of day.slots) {
        const existing = slot.trucks.find(t => (t.deliveryNote || '').toUpperCase() === parsed.deliveryNote.toUpperCase());
        if (existing) {
          alert(`呢張送貨單 ${parsed.deliveryNote} 已經加入咗喺「${slot.name}」，唔會重複加入。`);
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
      time: nowTimeString(),
      completedTime: null,
      bodyNumber,
      slump,
      remark,
      spec: parsed.spec || '',
      deliveryNote: parsed.deliveryNote || '',
      cumulativeVolume: parsed.cumulativeVolume,
      productCode: parsed.productCode || '',
      source: 'qr',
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
    showToast(`✅ QR 已加入 ${parsed.plate} (${parsed.volume} m³)`);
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
  let qrMacro = false;
  let qrTorch = false;
  let qrZoom = 1; // 軟件放大倍數（同時會試硬件 zoom）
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

  function updateZoomUi() {
    if (el.zoomLabel) el.zoomLabel.textContent = qrZoom.toFixed(1) + '×';
    if (el.qrVideo) el.qrVideo.style.transform = qrZoom > 1 ? `scale(${qrZoom})` : '';
    if (el.btnMacro) el.btnMacro.classList.toggle('active', qrMacro);
    if (el.btnTorch) el.btnTorch.classList.toggle('active', qrTorch);
  }

  async function setQrZoom(zoom) {
    qrZoom = Math.min(3, Math.max(1, Math.round(zoom * 2) / 2));
    const caps = cameraCapabilities();
    if (caps.zoom && typeof caps.zoom.max === 'number') {
      const hwZoom = Math.min(caps.zoom.max, Math.max(caps.zoom.min || 1, qrZoom));
      await applyCameraConstraints({ zoom: hwZoom });
    }
    updateZoomUi();
  }

  async function tapToFocus(event) {
    if (!qrScanning || !el.cameraWrap) return;
    const rect = el.cameraWrap.getBoundingClientRect();
    const clientX = event.clientX != null ? event.clientX : (event.touches && event.touches[0] ? event.touches[0].clientX : rect.left + rect.width / 2);
    const clientY = event.clientY != null ? event.clientY : (event.touches && event.touches[0] ? event.touches[0].clientY : rect.top + rect.height / 2);
    const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    if (el.focusRing) {
      el.focusRing.style.left = (x * 100) + '%';
      el.focusRing.style.top = (y * 100) + '%';
      el.focusRing.classList.remove('show');
      void el.focusRing.offsetWidth; // 重新觸發動畫
      el.focusRing.classList.add('show');
    }
    const caps = cameraCapabilities();
    let applied = false;
    if (caps.pointsOfInterest) {
      applied = await applyCameraConstraints({ pointsOfInterest: [{ x, y }], focusMode: 'single-shot' });
      if (!applied) applied = await applyCameraConstraints({ pointsOfInterest: [{ x, y }] });
    }
    if (!applied && Array.isArray(caps.focusMode) && caps.focusMode.includes('single-shot')) {
      applied = await applyCameraConstraints({ focusMode: 'single-shot' });
    }
    if (!applied && Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
      // 切換一次對焦模式，迫鏡頭重新對焦
      await applyCameraConstraints({ focusMode: 'manual' });
      applied = await applyCameraConstraints({ focusMode: 'continuous' });
    }
    if (el.cameraStatus) {
      el.cameraStatus.textContent = applied
        ? '已喺你撳嘅位置重新對焦，將 QR Code 放喺框入面。'
        : '呢部機嘅瀏覽器唔開放手動對焦俾網頁，已幫你放大中央畫面輔助掃描；可以將手機拎遠少少再慢慢移近，或者開微距模式。';
      if (!applied && qrZoom < 1.5) await setQrZoom(1.5);
    }
  }

  async function toggleMacro() {
    qrMacro = !qrMacro;
    const caps = cameraCapabilities();
    let hwApplied = false;
    if (qrMacro) {
      // 硬件微距：手動對焦到最近距離（如果瀏覽器支援）
      if (caps.focusDistance && typeof caps.focusDistance.min === 'number') {
        hwApplied = await applyCameraConstraints({ focusMode: 'manual', focusDistance: caps.focusDistance.min });
      }
      await setQrZoom(Math.max(qrZoom, 2));
      if (el.cameraStatus) {
        el.cameraStatus.textContent = hwApplied
          ? '微距模式已開（硬件近距離對焦 + 放大）。將 QR Code 放喺畫面中央，慢慢移近。'
          : '微距模式已開（放大中央畫面掃描）。呢部機嘅瀏覽器唔開放硬件微距俾網頁，請將手機拎遠少少，令 QR Code 喺框入面夠大又對到焦。';
      }
    } else {
      if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
        await applyCameraConstraints({ focusMode: 'continuous' });
      }
      await setQrZoom(1);
      if (el.cameraStatus) el.cameraStatus.textContent = '微距模式已關，回復自動對焦。將 QR Code 放喺框入面。';
    }
    updateZoomUi();
  }

  async function toggleTorch() {
    qrTorch = !qrTorch;
    const ok = await applyCameraConstraints({ torch: qrTorch });
    if (!ok) {
      qrTorch = false;
      if (el.cameraStatus) el.cameraStatus.textContent = '呢部機嘅瀏覽器唔支援喺網頁開電筒。';
    }
    updateZoomUi();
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
    qrMacro = false;
    qrTorch = false;
    qrZoom = 1;
    updateZoomUi();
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
      if (el.btnTorch) el.btnTorch.style.display = caps.torch ? '' : 'none';
      qrMacro = false;
      qrTorch = false;
      qrZoom = 1;
      updateZoomUi();
      el.cameraStatus.textContent = '將 QR Code 放喺框入面，讀到會自動加入記錄。對唔到焦可以撳一下畫面對焦，或者開微距模式。';
      qrScanning = true;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      let frameCount = 0;
      const scanFrame = () => {
        if (!qrScanning) return;
        try {
          if (el.qrVideo.readyState >= 2 && el.qrVideo.videoWidth > 0) {
            frameCount += 1;
            const vw = el.qrVideo.videoWidth;
            const vh = el.qrVideo.videoHeight;
            // 微距/放大時主要掃中央裁切並放大解碼；同時隔幾格掃一次全畫面
            const useCenterCrop = qrZoom > 1 && frameCount % 4 !== 0;
            const cropRatio = useCenterCrop ? 1 / qrZoom : 1;
            const cropW = Math.round(vw * cropRatio);
            const cropH = Math.round(vh * cropRatio);
            const sx = Math.round((vw - cropW) / 2);
            const sy = Math.round((vh - cropH) / 2);
            const scale = Math.min(1.5, 1280 / cropW);
            canvas.width = Math.max(1, Math.round(cropW * scale));
            canvas.height = Math.max(1, Math.round(cropH * scale));
            ctx.drawImage(el.qrVideo, sx, sy, cropW, cropH, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
            if (code && code.data) {
              stopCameraScan();
              handleQrText(code.data);
              return;
            }
            // jsQR 讀唔到嗰陣，隔幾格用強力解碼器試一次（反光/低對比用）
            if (frameCount % 6 === 0 && !qrStrongBusy) {
              qrStrongBusy = true;
              decodeQrWithZxing(imageData).then(strongText => {
                qrStrongBusy = false;
                if (strongText && qrScanning) {
                  stopCameraScan();
                  handleQrText(strongText);
                }
              }).catch(() => { qrStrongBusy = false; });
            }
          }
        } catch (e) { /* 繼續下一格 */ }
        qrScanTimer = setTimeout(scanFrame, 100);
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

  async function decodeQrWithZxing(imageData) {
    if (!prepareZxing() || typeof window.ZXingWASM.readBarcodes !== 'function') return null;
    try {
      const results = await window.ZXingWASM.readBarcodes(imageData, {
        formats: ['QRCode'],
        tryHarder: true,
        tryRotate: true,
        tryInvert: true,
        tryDownscale: true,
        maxNumberOfSymbols: 1
      });
      return results && results.length && results[0].text ? results[0].text : null;
    } catch (e) {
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

  async function handleQrPhoto(file) {
    if (!file) return;
    if (typeof jsQR !== 'function') {
      alert('QR 解碼庫載入唔到，請重新整理頁面再試。');
      return;
    }
    showToast('🔍 讀緊相片 QR Code…');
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

      // 1) 先試全張相（太大就縮到最長邊 2000px，保留細節又唔會太慢）
      const fullScale = Math.min(1, 2000 / Math.max(width, height));
      let text = await decodeQrCanvasStrong(makeCanvas(0, 0, width, height, fullScale));
      if (text) { handleQrText(text); return; }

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

      for (let i = 0; i < tiles.length; i++) {
        const t = tiles[i];
        if (i % 8 === 0) {
          showToast(`🔍 自動放大搜尋 QR 中… (${i + 1}/${tiles.length})`);
          await new Promise(resolve => setTimeout(resolve, 0));
        }
        // 區塊放大到約 900px 闊嚟解碼
        const scale = Math.min(2, Math.max(1, 900 / t.size));
        text = await decodeQrCanvasStrong(makeCanvas(t.sx, t.sy, t.size, t.size, scale));
        if (text) { handleQrText(text); return; }
      }

      // 3) 最後一招：加強對比後再掃較大區塊
      showToast('🔍 加強對比再試…');
      const retryTiles = tiles.filter(t => t.size >= width * 0.5).slice(0, 24);
      for (const t of retryTiles) {
        const scale = Math.min(2, Math.max(1, 900 / t.size));
        const canvas = enhanceCanvasContrast(makeCanvas(t.sx, t.sy, t.size, t.size, scale));
        text = await decodeQrCanvasStrong(canvas);
        if (text) { handleQrText(text); return; }
      }

      alert('相片入面讀唔到 QR Code，已經自動放大分區搜尋過。\n\n試下影近啲、避開反光，或者用鏡頭掃描開微距模式。');
    } catch (e) {
      alert('讀取相片失敗，請再試一次，或者改用鏡頭掃描。');
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (bitmap && bitmap.close) bitmap.close();
      el.qrPhotoInput.value = '';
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

    const totalVol = trucks.reduce((sum, t) => sum + t.volume, 0);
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
        <div class="report-row"><span class="report-label">總車數:</span> <span class="report-val">${trucks.length} 架</span></div>
      </div>

      <div class="report-section">
        <div class="report-title">按規格已到</div>
        ${groupTrucksBySpec(trucks).map(g => `<div class="report-row"><span class="report-label">${escapeHtml(g.spec)}:</span> <span class="report-val">${g.volume.toFixed(1)} m³ (${g.count} 架)</span></div>`).join('')}
      </div>

      <div class="report-section">
        <div class="report-title">時間記錄</div>
        <div class="report-row"><span class="report-label">開槽時間 (第一車):</span> <span class="report-val">${startTime}</span></div>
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
    csvContent += "日期,槽名稱,規格,車次,車牌,立方數 (m³),加英泥時間,到達時間,完成時間,用時(分鐘),車身編號,Slump,備註,送貨單編號,累計送貨量 (m³),產品編號,每車規格\n";

    slot.trucks.forEach((t, idx) => {
      const duration = t.completedTime ? timeDiffMinutes(t.time, t.completedTime) : '';
      csvContent += [currentDate, slot.name, slot.spec || '', idx + 1, t.plate || '', t.volume, t.mixTime || '', t.time, t.completedTime || '', duration, t.bodyNumber || '', t.slump || '', t.remark || '', t.deliveryNote || '', t.cumulativeVolume == null ? '' : t.cumulativeVolume, t.productCode || '', t.spec || ''].map(csvCell).join(',') + "\n";
    });

    csvContent += `\n總計,${slot.trucks.reduce((sum, t) => sum + t.volume, 0).toFixed(1)},\n`;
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
  if (el.btnPhotoQr) el.btnPhotoQr.addEventListener('click', () => el.qrPhotoInput.click());
  if (el.qrPhotoInput) el.qrPhotoInput.addEventListener('change', (e) => handleQrPhoto(e.target.files[0]));
  if (el.btnCloseCamera) el.btnCloseCamera.addEventListener('click', stopCameraScan);
  if (el.btnCameraPhoto) el.btnCameraPhoto.addEventListener('click', () => { stopCameraScan(); el.qrPhotoInput.click(); });
  if (el.cameraWrap) el.cameraWrap.addEventListener('click', tapToFocus);
  if (el.btnMacro) el.btnMacro.addEventListener('click', toggleMacro);
  if (el.btnZoomIn) el.btnZoomIn.addEventListener('click', () => setQrZoom(qrZoom + 0.5));
  if (el.btnZoomOut) el.btnZoomOut.addEventListener('click', () => setQrZoom(qrZoom - 0.5));
  if (el.btnTorch) el.btnTorch.addEventListener('click', toggleTorch);

  setInterval(() => {
    try {
      const slot = getCurrentSlot();
      const arrived = slot.trucks.reduce((sum, t) => sum + t.volume, 0);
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
  el.truckTime.value = nowTimeString();
  render();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();