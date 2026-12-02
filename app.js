(function () {
  'use strict';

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

    // Inputs
    truckPlate: document.getElementById('truck-plate'),
    truckVolume: document.getElementById('truck-volume'),
    truckMixTime: document.getElementById('truck-mix-time'),
    truckTime: document.getElementById('truck-time'),
    truckCubes: document.getElementById('truck-cubes'),
    truckSlump: document.getElementById('truck-slump'),
    truckRemark: document.getElementById('truck-remark'),
    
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
    editCubes: document.getElementById('edit-cubes'),
    editSlump: document.getElementById('edit-slump'),
    editRemark: document.getElementById('edit-remark'),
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
        if (t.plate === undefined) t.plate = '';
        if (t.mixTime === undefined) t.mixTime = '';
        if (t.completedTime === undefined) t.completedTime = null;
        if (t.cubes === undefined) t.cubes = 0;
        if (t.slump === undefined) t.slump = '';
        if (t.remark === undefined) t.remark = '';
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
    el.displaySpec.textContent = slot.spec ? slot.spec : '未設定';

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
                ${t.plate ? `<span class="truck-plate">${t.plate}</span>` : ''}
                ${t.mixTime ? `<span style="color:var(--text)">英泥: ${t.mixTime}</span>` : ''}
                <span>到達: ${t.time}</span>
                ${transportMins !== null ? `<span style="color:var(--warning)">(運: ${transportMins}分)</span>` : ''}
                ${isDone ? `<span style="color:var(--primary)">完成: ${t.completedTime} (用咗 ${durationMins} 分鐘)</span>` : ''}
              </div>
              <div class="truck-tags">
                ${t.slump ? `<span class="tag tag-blue">Slump: ${t.slump}</span>` : ''}
                ${t.cubes > 0 ? `<span class="tag tag-orange">🧱 磚仔: ${t.cubes} 粒</span>` : ''}
              </div>
              ${t.remark ? `<div class="tag-remark">📝 ${t.remark}</div>` : ''}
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
    if (remainingVol <= 0 || neededTrucks <= 0) {
      el.etaBanner.style.display = 'none';
      return;
    }

    const completedTrucks = slot.trucks.filter(t => t.completedTime);
    if (completedTrucks.length === 0) {
      el.etaBanner.style.display = 'flex';
      el.etaDuration.textContent = '未有足夠數據';
      el.etaFinishTime.textContent = '--:--';
      return;
    }

    const totalMins = completedTrucks.reduce((sum, t) => sum + timeDiffMinutes(t.time, t.completedTime), 0);
    const avgMinsPerTruck = totalMins / completedTrucks.length;
    const totalRemainingMins = avgMinsPerTruck * neededTrucks;
    const lastCompletedTime = completedTrucks[completedTrucks.length - 1].completedTime;
    const expectedFinish = addMinutesToTime(lastCompletedTime, totalRemainingMins);

    el.etaBanner.style.display = 'flex';
    el.etaDuration.textContent = formatDuration(totalRemainingMins);
    el.etaFinishTime.textContent = expectedFinish;
  }

  // ---------- Actions ----------
  function addTruck() {
    const plate = el.truckPlate.value.trim().toUpperCase();
    const volStr = el.truckVolume.value.trim();
    const mixTime = el.truckMixTime.value;
    const cubes = parseInt(el.truckCubes.value) || 0;
    const slump = el.truckSlump.value.trim();
    const remark = el.truckRemark.value.trim();
    const time = nowTimeString(); 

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
      cubes: cubes,
      slump: slump,
      remark: remark
    });

    saveAllData();
    
    el.truckPlate.value = '';
    el.truckVolume.value = '';
    el.truckMixTime.value = '';
    el.truckCubes.value = '';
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
    el.editCubes.value = truck.cubes || '';
    el.editSlump.value = truck.slump || '';
    el.editRemark.value = truck.remark || '';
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
      truck.cubes = parseInt(el.editCubes.value) || 0;
      truck.slump = el.editSlump.value.trim();
      truck.remark = el.editRemark.value.trim();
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

    const cubeTrucks = trucks.filter(t => t.cubes > 0);
    const totalCubes = cubeTrucks.reduce((sum, t) => sum + t.cubes, 0);

    let html = `
      <div class="report-section">
        <div class="report-title">${slot.name} - ${currentDate}</div>
        <div class="report-row"><span class="report-label">石矢規格:</span> <span class="report-val">${slot.spec || '未設定'}</span></div>
        <div class="report-row"><span class="report-label">總落石矢量:</span> <span class="report-val" style="color:var(--primary)">${totalVol.toFixed(1)} m³</span></div>
        <div class="report-row"><span class="report-label">總車數:</span> <span class="report-val">${trucks.length} 架</span></div>
      </div>

      <div class="report-section">
        <div class="report-title">時間記錄</div>
        <div class="report-row"><span class="report-label">開槽時間 (第一車):</span> <span class="report-val">${startTime}</span></div>
        <div class="report-row"><span class="report-label">收槽時間 (最後車):</span> <span class="report-val">${endTime}</span></div>
        <div class="report-row"><span class="report-label">總共用時:</span> <span class="report-val" style="color:var(--warning)">${formatDuration(totalDuration)}</span></div>
      </div>

      <div class="report-section">
        <div class="report-title">磚仔記錄</div>
        <div class="report-row"><span class="report-label">總共做咗:</span> <span class="report-val" style="color:var(--blue)">${totalCubes} 粒</span></div>
        ${cubeTrucks.length > 0 ? `
          <ul class="report-list">
            ${cubeTrucks.map(t => `<li>車牌: ${t.plate || '無'} (${t.cubes} 粒)</li>`).join('')}
          </ul>
        ` : '<div class="report-row" style="font-size:0.85rem; color:var(--text-dim);">未有做磚仔記錄</div>'}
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
              <strong style="font-size: 0.95rem;">#${i+1} ${t.plate || '無車牌'}</strong>
              <strong style="color:var(--primary)">${t.volume}m³</strong>
            </div>
            <div style="color:var(--text); margin-bottom: 4px;">
              ${mixTimeDisplay}${timeDisplay}${transportDisplay}
            </div>
            <div style="color:var(--text-dim);">
              ${t.slump ? `Slump: ${t.slump} | ` : ''} 
              ${t.cubes > 0 ? `🧱 磚仔: ${t.cubes}粒 | ` : ''}
            </div>
            ${t.remark ? `<div style="color:var(--warning); margin-top: 2px;">📝 ${t.remark}</div>` : ''}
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
    csvContent += "日期,槽名稱,規格,車次,車牌,立方數 (m³),加英泥時間,到達時間,完成時間,用時(分鐘),磚仔(粒),Slump,備註\n";

    slot.trucks.forEach((t, idx) => {
      const duration = t.completedTime ? timeDiffMinutes(t.time, t.completedTime) : '';
      csvContent += `${currentDate},${slot.name},${slot.spec || ''},${idx + 1},${t.plate || ''},${t.volume},${t.mixTime || ''},${t.time},${t.completedTime || ''},${duration},${t.cubes || 0},${t.slump || ''},${t.remark || ''}\n`;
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

  // ---------- Init ----------
  el.truckTime.value = nowTimeString();
  render();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();