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

  function timeDiffMinutes(start, end) {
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
        spec: '',
        capacity: null,
        trucks: []
      };
    }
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
    if (target > 0) {
      pct = Math.min(100, (arrived / target) * 100);
    }
    el.progressFill.style.width = pct + '%';
    el.progressText.textContent = pct.toFixed(0) + '%';

    el.displayTarget.textContent = day.target != null ? day.target + ' m³' : '未設定';
    el.displaySpec.textContent = day.spec ? day.spec : '未設定';
    el.displayCapacity.textContent = day.capacity != null ? day.capacity + ' m³' : '未設定';
    el.truckCount.textContent = day.trucks.length;

    updateETA(day, remaining, neededTrucks);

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

    // 如果時間格係空，自動填入現在時間
    if (!el.truckTime.value) {
      el.truckTime.value = nowTimeString();
    }
  }

  function updateETA(day, remainingVol, neededTrucks) {
    if (remainingVol <= 0 || neededTrucks <= 0) {
      el.etaBanner.style.display = 'none';
      return;
    }

    const completedTrucks = day.trucks.filter(t => t.completedTime);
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
    
    // 強制抓取最新系統時間（忽略 input 格舊有嘅時間，除非用戶手動改咗）
    let time = el.truckTime.value;
    
    // 如果你想強制每次加入都用「當下」系統時間（無視輸入格），可以將上面句改成：
    // let time = nowTimeString(); 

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
    
    // 關鍵：每次加入後，自動將時間格重置為當前最新系統時間
    el
