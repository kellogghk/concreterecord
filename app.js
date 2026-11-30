(function () {
  'use strict';

  // ---------- State ----------
  let currentDate = formatDate(new Date());
  let data = loadAllData();

  // ---------- DOM ----------
  const el = {
    dateInput: document.getElementById('current-date'),
    totalArrived: document.getElementById('total-arrived'),
    totalRemaining: document.getElementById('total-remaining'),
    trucksNeeded: document.getElementById('trucks-needed'),
    progressFill: document.getElementById('progress-fill'),
    progressText: document.getElementById('progress-text'),
    displayTarget: document.getElementById('display-target'),
    displaySpec: document.getElementById('display-spec'),
    displayCapacity: document.getElementById('display-capacity'),
    truckCount: document.getElementById('truck-count'),
    
    // ETA
    etaBanner: document.getElementById('eta-banner'),
    etaDuration: document.getElementById('eta-duration'),
    etaFinishTime: document.getElementById('eta-finish-time'),

    // Inputs
    truckPlate: document.getElementById('truck-plate'),
    truckVolume: document.getElementById('truck-volume'),
    truckTime: document.getElementById('truck-time'),
    btnAdd: document.getElementById('btn-add-truck'),
    truckList: document.getElementById('truck-list'),
    emptyState: document.getElementById('empty-state'),
    
    // Header buttons
    btnExportCsv: document.getElementById('btn-export-csv'),
    btnBackup: document.getElementById('btn-backup'),
    btnSettings: document.getElementById('btn-settings'),
    
    // Settings Modal
    settingsModal: document.getElementById('settings-modal'),
    btnCloseSettings: document.getElementById('btn-close-settings'),
    settingTarget: document.getElementById('setting-target'),
    settingSpec: document.getElementById('setting-spec'),
    settingCapacity: document.getElementById('setting-capacity'),
    btnSaveSettings: document.getElementById('btn-save-settings'),
    
    // Edit Modal
    editModal: document.getElementById('edit-modal'),
    btnCloseEdit: document.getElementById('btn-close-edit'),
    editId: document.getElementById('edit-id'),
    editPlate: document.getElementById('edit-plate'),
    editVolume: document.getElementById('edit-volume'),
    editTime: document.getElementById('edit-time'),
    btnSaveEdit: document.getElementById('btn-save-edit'),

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

  // 計算兩個時間相差幾多分鐘 (格式 HH:MM)
  function timeDiffMinutes(start, end) {
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    let diff = (eh * 60 + em) - (sh * 60 + sm);
    if (diff < 0) diff += 24 * 60; // 跨日處理
    return diff;
  }

  // 將分鐘轉做好睇嘅字串
  function formatDuration(mins) {
    if (mins < 60) return `${Math.round(mins)} 分鐘`;
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    return `${h} 小時 ${m} 分鐘`;
  }

  // 計算完成時間加上時長
  function addMinutesToTime(timeStr, mins) {
    const [h, m] = timeStr.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m + mins, 0, 0);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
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
      data[dateStr] = {
        target: null,
        spec: '',           // 新加：規格
        capacity: null,
        trucks: []          // { id, plate, volume, time, completedTime }
      };
    }
    // 兼容舊數據
    const day = data[dateStr];
    if (!day.trucks) day.trucks = [];
    day.trucks.forEach(t => {
      if (t.plate === undefined) t.plate = '';
      if (t.completedTime === undefined) t.completedTime = null;
    });
    return day;
  }

  function nowTimeString() {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  // ---------- Render ----------
  function render() {
    const day = getDayData(currentDate);

    el.dateInput.value = currentDate;

    const arrived = day.trucks.reduce((sum, t) => sum + t.volume, 0);
    const target = day.target != null ? day.target : 0;
    const remaining = Math.max(0, target - arrived);
    const capacity = day.capacity != null && day.capacity > 0 ? day.capacity : null;

    el.totalArrived.textContent = arrived.toFixed(1);
    el.totalRemaining.textContent = remaining.toFixed(1);

    // 計算仲要幾多架車
    let neededTrucks = 0;
    if (capacity && remaining > 0) {
      neededTrucks = Math.ceil(remaining / capacity);
      el.trucksNeeded.textContent = neededTrucks;
    } else if (remaining <= 0 && target > 0) {
      el.trucksNeeded.textContent = '0';
    } else {
      el.trucksNeeded.textContent = '—';
    }

    // 進度條
    let pct = 0;
    if (target > 0) {
      pct = Math.min(100, (arrived / target) * 100);
    }
    el.progressFill.style.width = pct + '%';
    el.progressText.textContent = pct.toFixed(0) + '%';

    // 資訊列
    el.displayTarget.textContent = day.target != null ? day.target + ' m³' : '未設定';
    el.displaySpec.textContent = day.spec ? day.spec : '未設定';
    el.displayCapacity.textContent = day.capacity != null ? day.capacity + ' m³' : '未設定';
    el.truckCount.textContent = day.trucks.length;

    // 計算預計完工時間 (ETA)
    updateETA(day, remaining, neededTrucks);

    // 渲染列表
    const trucks = [...day.trucks].reverse();
    el.truckList.innerHTML = '';

    if (trucks.length === 0) {
      el.emptyState.classList.add('show');
    } else {
      el.emptyState.classList.remove('show');
      trucks.forEach((t, idx) => {
        const realIndex = day.trucks.length - idx;
        const isDone = !!t.completedTime;
        const durationMins = isDone ? timeDiffMinutes(t.time, t.completedTime) : 0;

        const item = document.createElement('div');
        item.className = `truck-item ${isDone ? 'completed' : ''}`;
        
        item.innerHTML = `
          <div class="truck-main-row">
            <div class="truck-left">
              <div class="truck-vol">${t.volume.toFixed(1)} m³</div>
              <div class="truck-info">
                ${t.plate ? `<span class="truck-plate">${t.plate}</span>` : ''}
                <span>到達: ${t.time}</span>
                ${isDone ? `<span style="color:var(--primary)">完成: ${t.completedTime} (用咗 ${durationMins} 分鐘)</span>` : ''}
              </div>
            </div>
            <div class="truck-right">
              <span class="truck-index">#${realIndex}</span>
            </div>
          </div>
          <div class="action-btns">
            ${isDone 
              ? `<button class="btn-action btn-complete done">✅ 已完成</button>`
              : `<button class="btn-action btn-complete" data-id="${t.id}">⏱️ 撳此標記完成</button>`
            }
            <button class="btn-action btn-edit" data-id="${t.id}">✏️ 改</button>
            <button class="btn-delete" data-id="${t.id}">🗑️ 刪</button>
          </div>
        `;
        el.truckList.appendChild(item);
      });
    }

    if (!el.truckTime.value) {
      el.truckTime.value = nowTimeString();
    }
  }

  // 計算 ETA (Estimated Time of Arrival)
  function updateETA(day, remainingVol, neededTrucks) {
    if (remainingVol <= 0 || neededTrucks <= 0) {
      el.etaBanner.style.display = 'none';
      return;
    }

    // 計算有幾多車已經完成（有 completedTime）
    const completedTrucks = day.trucks.filter(t => t.completedTime);
    if (completedTrucks.length === 0) {
      el.etaBanner.style.display = 'flex';
      el.etaDuration.textContent = '未有足夠數據';
      el.etaFinishTime.textContent = '--:--';
      return;
    }

    // 計算每架車平均卸貨時間
    const totalMins = completedTrucks.reduce((sum, t) => sum + timeDiffMinutes(t.time, t.completedTime), 0);
    const avgMinsPerTruck = totalMins / completedTrucks.length;

    // 預計總共需要幾多時間
    const totalRemainingMins = avgMinsPerTruck * neededTrucks;
    
    // 用最後一架車嘅完成時間做基準，推算最終完工時間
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
    const time = el.truckTime.value;

    if (!volStr || isNaN(volStr) || parseFloat(volStr) <= 0) {
      alert('請輸入有效嘅立方數');
      el.truckVolume.focus();
      return;
    }
    if (!time) {
      alert('請選擇到達時間');
      return;
    }

    const volume = parseFloat(volStr);
    const day = getDayData(currentDate);

    day.trucks.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      plate: plate,
      volume,
      time,
      completedTime: null
    });

    saveAllData();
    el.truckPlate.value = '';
    el.truckVolume.value = '';
    el.truckTime.value = nowTimeString();
    render();
    el.truckVolume.focus();
  }

  function markComplete(id) {
    const day = getDayData(currentDate);
    const truck = day.trucks.find(t => t.id === id);
    if (!truck) return;

    const nowTime = nowTimeString();
    truck.completedTime = nowTime;
    
    saveAllData();
    render();
    
    // 可以喺度加個小提示
    // alert(`車牌 ${truck.plate || ''} 已完成！用咗 ${timeDiffMinutes(truck.time, nowTime)} 分鐘。`);
  }

  function deleteTruck(id) {
    if (!confirm('確定刪除呢架車嘅記錄？')) return;
    const day = getDayData(currentDate);
    day.trucks = day.trucks.filter(t => t.id !== id);
    saveAllData();
    render();
  }

  function clearDay() {
    const day = getDayData(currentDate);
    if (day.trucks.length === 0) return;
    if (!confirm('確定清空今日所有車次記錄？\n（目標同車容設定會保留）')) return;
    day.trucks = [];
    saveAllData();
    render();
  }

  // Edit Truck
  function openEditModal(id) {
    const day = getDayData(currentDate);
    const truck = day.trucks.find(t => t.id === id);
    if (!truck) return;
    
    el.editId.value = id;
    el.editPlate.value = truck.plate || '';
    el.editVolume.value = truck.volume;
    el.editTime.value = truck.time;
    el.editModal.classList.remove('hidden');
  }

  function saveEdit() {
    const id = el.editId.value;
    const plate = el.editPlate.value.trim().toUpperCase();
    const volStr = el.editVolume.value.trim();
    const time = el.editTime.value;

    if (!volStr || isNaN(volStr) || parseFloat(volStr) <= 0) {
      alert('請輸入有效嘅立方數');
      return;
    }
    if (!time) {
      alert('請選擇到達時間');
      return;
    }

    const day = getDayData(currentDate);
    const truck = day.trucks.find(t => t.id === id);
    if (truck) {
      truck.plate = plate;
      truck.volume = parseFloat(volStr);
      truck.time = time;
      saveAllData();
      render();
    }
    closeEditModal();
  }

  function closeEditModal() {
    el.editModal.classList.add('hidden');
  }

  // Settings
  function openSettings() {
    const day = getDayData(currentDate);
    el.settingTarget.value = day.target != null ? day.target : '';
    el.settingSpec.value = day.spec || '';
    el.settingCapacity.value = day.capacity != null ? day.capacity : '';
    el.settingsModal.classList.remove('hidden');
  }

  function closeSettings() {
    el.settingsModal.classList.add('hidden');
  }

  function saveSettings() {
    const targetStr = el.settingTarget.value.trim();
    const specStr = el.settingSpec.value.trim();
    const capacityStr = el.settingCapacity.value.trim();

    const day = getDayData(currentDate);

    if (targetStr === '') {
      day.target = null;
    } else {
      const t = parseFloat(targetStr);
      if (isNaN(t) || t < 0) {
        alert('目標石矢量請輸入有效數字');
        return;
      }
      day.target = t;
    }

    day.spec = specStr;

    if (capacityStr === '') {
      day.capacity = null;
    } else {
      const c = parseFloat(capacityStr);
      if (isNaN(c) || c <= 0) {
        alert('平均車容請輸入大於 0 嘅數字');
        return;
      }
      day.capacity = c;
    }

    saveAllData();
    closeSettings();
    render();
  }

  // Export CSV (Excel)
  function exportCsv() {
    const day = getDayData(currentDate);
    if (day.trucks.length === 0) {
      alert('今日未有記錄，無法匯出。');
      return;
    }

    let csvContent = "\uFEFF"; // BOM
    csvContent += "日期,規格,車次,車牌,立方數 (m³),到達時間,完成時間,用時(分鐘)\n";

    day.trucks.forEach((t, idx) => {
      const duration = t.completedTime ? timeDiffMinutes(t.time, t.completedTime) : '';
      csvContent += `${currentDate},${day.spec || ''},${idx + 1},${t.plate || ''},${t.volume},${t.time},${t.completedTime || ''},${duration}\n`;
    });

    csvContent += `\n總計,${day.trucks.reduce((sum, t) => sum + t.volume, 0).toFixed(1)},\n`;
    if (day.target != null) {
      csvContent += `當日目標,${day.target},\n`;
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `落石矢記錄_${currentDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // Backup & Restore JSON
  function openBackupModal() {
    el.backupModal.classList.remove('hidden');
  }
  function closeBackupModal() {
    el.backupModal.classList.add('hidden');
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
          closeBackupModal();
          alert('還原成功！');
        }
      } catch (err) {
        alert('讀取失敗，請確保檔案是正確的 JSON 備份檔。');
      }
      event.target.value = '';
    };
    reader.readAsText(file);
  }

  function changeDate(offset) {
    const d = parseDate(currentDate);
    d.setDate(d.getDate() + offset);
    currentDate = formatDate(d);
    render();
  }

  function goToday() {
    currentDate = formatDate(new Date());
    render();
  }

  // ---------- Events ----------
  el.btnAdd.addEventListener('click', addTruck);
  el.truckVolume.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addTruck();
  });

  el.truckList.addEventListener('click', (e) => {
    const btnDelete = e.target.closest('.btn-delete');
    if (btnDelete) deleteTruck(btnDelete.dataset.id);
    
    const btnEdit = e.target.closest('.btn-edit');
    if (btnEdit) openEditModal(btnEdit.dataset.id);

    const btnComplete = e.target.closest('.btn-complete:not(.done)');
    if (btnComplete) markComplete(btnComplete.dataset.id);
  });

  // Header events
  el.btnExportCsv.addEventListener('click', exportCsv);
  el.btnBackup.addEventListener('click', openBackupModal);
  el.btnSettings.addEventListener('click', openSettings);

  // Settings Modal Events
  el.btnCloseSettings.addEventListener('click', closeSettings);
  el.btnSaveSettings.addEventListener('click', saveSettings);
  el.settingsModal.addEventListener('click', (e) => {
    if (e.target === el.settingsModal) closeSettings();
  });

  // Edit Modal Events
  el.btnCloseEdit.addEventListener('click', closeEditModal);
  el.btnSaveEdit.addEventListener('click', saveEdit);
  el.editModal.addEventListener('click', (e) => {
    if (e.target === el.editModal) closeEditModal();
  });

  // Backup Modal Events
  el.btnCloseBackup.addEventListener('click', closeBackupModal);
  el.btnDownloadBackup.addEventListener('click', downloadBackup);
  el.importFile.addEventListener('change', importBackup);
  el.backupModal.addEventListener('click', (e) => {
    if (e.target === el.backupModal) closeBackupModal();
  });

  // Date Nav Events
  el.btnPrev.addEventListener('click', () => changeDate(-1));
  el.btnNext.addEventListener('click', () => changeDate(1));
  el.btnToday.addEventListener('click', goToday);
  el.dateInput.addEventListener('change', () => {
    currentDate = el.dateInput.value;
    render();
  });

  el.btnClearDay.addEventListener('click', clearDay);

  // ---------- Init ----------
  el.truckTime.value = nowTimeString();
  render();

  // Register service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();