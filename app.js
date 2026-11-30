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
    displayCapacity: document.getElementById('display-capacity'),
    truckCount: document.getElementById('truck-count'),
    truckVolume: document.getElementById('truck-volume'),
    truckTime: document.getElementById('truck-time'),
    btnAdd: document.getElementById('btn-add-truck'),
    truckList: document.getElementById('truck-list'),
    emptyState: document.getElementById('empty-state'),
    btnSettings: document.getElementById('btn-settings'),
    settingsModal: document.getElementById('settings-modal'),
    btnCloseSettings: document.getElementById('btn-close-settings'),
    settingTarget: document.getElementById('setting-target'),
    settingCapacity: document.getElementById('setting-capacity'),
    btnSaveSettings: document.getElementById('btn-save-settings'),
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
        target: null,       // 當日目標 m³
        capacity: null,     // 平均車容 m³
        trucks: []          // { id, volume, time }
      };
    }
    return data[dateStr];
  }

  function nowTimeString() {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  // ---------- Render ----------
  function render() {
    const day = getDayData(currentDate);

    // Date input
    el.dateInput.value = currentDate;

    // Summary numbers
    const arrived = day.trucks.reduce((sum, t) => sum + t.volume, 0);
    const target = day.target != null ? day.target : 0;
    const remaining = Math.max(0, target - arrived);
    const capacity = day.capacity != null && day.capacity > 0 ? day.capacity : null;

    el.totalArrived.textContent = arrived.toFixed(1);
    el.totalRemaining.textContent = remaining.toFixed(1);

    if (capacity && remaining > 0) {
      const needed = Math.ceil(remaining / capacity);
      el.trucksNeeded.textContent = needed;
    } else if (remaining <= 0 && target > 0) {
      el.trucksNeeded.textContent = '0';
    } else {
      el.trucksNeeded.textContent = '—';
    }

    // Progress
    let pct = 0;
    if (target > 0) {
      pct = Math.min(100, (arrived / target) * 100);
    }
    el.progressFill.style.width = pct + '%';
    el.progressText.textContent = pct.toFixed(0) + '%';

    // Info row
    el.displayTarget.textContent = day.target != null ? day.target + ' m³' : '未設定';
    el.displayCapacity.textContent = day.capacity != null ? day.capacity + ' m³' : '未設定';
    el.truckCount.textContent = day.trucks.length;

    // Truck list (newest first)
    const trucks = [...day.trucks].reverse();
    el.truckList.innerHTML = '';

    if (trucks.length === 0) {
      el.emptyState.classList.add('show');
    } else {
      el.emptyState.classList.remove('show');
      trucks.forEach((t, idx) => {
        const realIndex = day.trucks.length - idx; // 顯示第幾架
        const item = document.createElement('div');
        item.className = 'truck-item';
        item.innerHTML = `
          <div class="truck-left">
            <div class="truck-vol">${t.volume.toFixed(1)} m³</div>
            <div class="truck-time">${t.time}</div>
          </div>
          <div class="truck-right">
            <span class="truck-index">#${realIndex}</span>
            <button class="btn-delete" data-id="${t.id}" title="刪除">🗑️</button>
          </div>
        `;
        el.truckList.appendChild(item);
      });
    }

    // Time default
    if (!el.truckTime.value) {
      el.truckTime.value = nowTimeString();
    }
  }

  // ---------- Actions ----------
  function addTruck() {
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
      volume,
      time
    });

    saveAllData();
    el.truckVolume.value = '';
    el.truckTime.value = nowTimeString();
    render();
    el.truckVolume.focus();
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

  function openSettings() {
    const day = getDayData(currentDate);
    el.settingTarget.value = day.target != null ? day.target : '';
    el.settingCapacity.value = day.capacity != null ? day.capacity : '';
    el.settingsModal.classList.remove('hidden');
  }

  function closeSettings() {
    el.settingsModal.classList.add('hidden');
  }

  function saveSettings() {
    const targetStr = el.settingTarget.value.trim();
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
    const btn = e.target.closest('.btn-delete');
    if (btn) {
      deleteTruck(btn.dataset.id);
    }
  });

  el.btnSettings.addEventListener('click', openSettings);
  el.btnCloseSettings.addEventListener('click', closeSettings);
  el.btnSaveSettings.addEventListener('click', saveSettings);
  el.settingsModal.addEventListener('click', (e) => {
    if (e.target === el.settingsModal) closeSettings();
  });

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

  // Register service worker for PWA
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
