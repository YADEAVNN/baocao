// modules/so_chart.module.js
window.SOChartModule = {
  subRegionFilter: 'ALL',
  directorFilter: 'ALL',
  saleFilter: 'ALL',
  shopFilter: 'ALL', // Mã DVN chuỗi (String)
  searchQuery: '',
  primaryYear: null,
  compareYear: null,
  isFullscreen: false,

  // Trạng thái cho Cơ cấu sản phẩm (Product Mix) - Lọc Từ tháng -> Đến tháng
  productMixFromMonth: 1,
  productMixToMonth: 12,
  isImportingMix: false,
  hasLoadedMixFromCloud: false,
  PRODUCT_MIX_STORAGE_KEY: 'yadea_product_mix_v1',
  PRODUCT_MIX_CLOUD_ID: 'PRODUCT-MIX-CLOUD-V1',

  initHook() {
    if (window.I18N) {
      if (window.I18N.vi) window.I18N.vi.menu_so_chart = 'Biểu đồ S.O';
      if (window.I18N.zh) window.I18N.zh.menu_so_chart = 'S.O 趋势对比图';
    }

    if (Array.isArray(window.NavigationConfig)) {
      const exists = window.NavigationConfig.some(item => item.id === 'so_chart');
      if (!exists) {
        const selloutIdx = window.NavigationConfig.findIndex(item => item.id === 'sellout');
        const navItem = {
          id: 'so_chart',
          i18nKey: 'menu_so_chart',
          icon: 'bar-chart-big',
          group: 'DATA',
          roles: ['ADMIN', 'REGIONAL_DIRECTOR', 'SUPERVISOR', 'SALE']
        };
        if (selloutIdx >= 0) {
          window.NavigationConfig.splice(selloutIdx + 1, 0, navItem);
        } else {
          window.NavigationConfig.push(navItem);
        }
      }
    }

    if (window.OperationsModule && !window.OperationsModule._hookedSOChart) {
      const origRender = window.OperationsModule.render.bind(window.OperationsModule);
      window.OperationsModule.render = (moduleId) => {
        if (moduleId === 'so_chart') {
          return window.SOChartModule.render();
        }
        return origRender(moduleId);
      };
      window.OperationsModule._hookedSOChart = true;
    }

    this.ensureAppNavigationHook();
  },

  ensureAppNavigationHook() {
    if (!window.App) return;

    if (!window.App._hookedSOChartHeaderSync) {
      const origRenderCurrent = window.App.renderCurrentModule.bind(window.App);
      window.App.renderCurrentModule = () => {
        const isSOChart = window.AppState?.activeModule === 'so_chart';
        window.SOChartModule.syncHeaderFilterBar(isSOChart);
        const res = origRenderCurrent();
        window.SOChartModule.syncHeaderFilterBar(window.AppState?.activeModule === 'so_chart');
        return res;
      };

      const origNavigate = window.App.navigate.bind(window.App);
      window.App.navigate = (moduleId) => {
        window.SOChartModule.syncHeaderFilterBar(moduleId === 'so_chart');
        return origNavigate(moduleId);
      };

      window.App._hookedSOChartHeaderSync = true;
    }
  },

  syncHeaderFilterBar(shouldHide) {
    const monthSelect = document.getElementById('filter-month-num');
    const filterBarContainer = monthSelect ? monthSelect.closest('.px-6.py-2\\.5') : null;
    const advPanel = document.getElementById('advanced-filters');

    if (filterBarContainer) {
      if (shouldHide) {
        filterBarContainer.classList.add('hidden');
      } else {
        filterBarContainer.classList.remove('hidden');
      }
    }
    if (shouldHide && advPanel) {
      advPanel.classList.add('hidden');
    }
  },

  // =========================================================================
  // ENGINE XỬ LÝ CƠ CẤU SẢN PHẨM & VẼ BIỂU ĐỒ TRÒN DONUT CÓ MŨI TÊN CHỈ TÊN
  // =========================================================================
  cleanShortModelName(rawName) {
    if (!rawName) return 'KHÁC';
    // Cắt phần màu sắc sau dấu ngoặc, gom khoảng trắng thừa và chuẩn hóa IN HOA để không phân biệt hoa/thường
    const s = String(rawName)
      .split('(')[0]
      .split('（')[0]
      .split('[')[0]
      .split('—')[0]
      .replace(/\s+/g, ' ')
      .trim()
      .toUpperCase();

    return s || 'KHÁC';
  },

  parseExcelDateToYM(val, fallbackYear = 2026, fallbackMonth = 9) {
    if (val === null || val === undefined || val === '') {
      return { year: fallbackYear, month: fallbackMonth };
    }
    if (typeof val === 'number' && val > 35000 && val < 65000) {
      const utcDays = Math.floor(val - 25569);
      const dt = new Date(utcDays * 86400 * 1000);
      return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1 };
    }
    const str = String(val).trim();
    const m1 = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (m1) {
      return { year: parseInt(m1[1], 10), month: parseInt(m1[2], 10) };
    }
    const m2 = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (m2) {
      const p1 = parseInt(m2[1], 10);
      const p2 = parseInt(m2[2], 10);
      const yr = parseInt(m2[3], 10);
      const mo = p2 > 12 ? p1 : (p1 > 12 ? p2 : p1);
      return { year: yr, month: mo };
    }
    return { year: fallbackYear, month: fallbackMonth };
  },

  getProductMixDB() {
    const raw = localStorage.getItem(this.PRODUCT_MIX_STORAGE_KEY);
    if (!raw) return { updatedAt: '', updatedBy: '', totalCars: 0, data: {} };
    try {
      const parsed = JSON.parse(raw);
      return parsed && parsed.data ? parsed : { updatedAt: '', updatedBy: '', totalCars: 0, data: {} };
    } catch (e) {
      return { updatedAt: '', updatedBy: '', totalCars: 0, data: {} };
    }
  },

  saveProductMixDB(dbObj) {
    try {
      localStorage.setItem(this.PRODUCT_MIX_STORAGE_KEY, JSON.stringify(dbObj));
    } catch (e) {
      console.warn('Lưu LocalStorage Product Mix:', e);
    }
    this.syncProductMixToSupabase(dbObj);
  },

  async syncProductMixToSupabase(dbObj) {
    if (!window.SupabaseService || !window.SupabaseService.isConnected) return;
    try {
      const payload = {
        id: this.PRODUCT_MIX_CLOUD_ID,
        task_type: 'KPI_BOARDS_STORAGE',
        title: 'Dữ liệu Cơ Cấu Sản Phẩm (Product Mix)',
        note: JSON.stringify(dbObj),
        region: 'ALL',
        status: 'COMPLETED',
        updated_at: new Date().toISOString()
      };
      await window.SupabaseService.client.from('tasks').upsert([payload], { onConflict: 'id' });
    } catch (e) {
      console.warn('Đồng bộ Product Mix lên Cloud:', e);
    }
  },

  async fetchProductMixFromCloudIfNeeded() {
    if (this.hasLoadedMixFromCloud) return;
    if (!window.SupabaseService || !window.SupabaseService.isConnected) return;
    this.hasLoadedMixFromCloud = true;

    try {
      const { data, error } = await window.SupabaseService.client
        .from('tasks')
        .select('note, updated_at')
        .eq('id', this.PRODUCT_MIX_CLOUD_ID)
        .maybeSingle();

      if (!error && data && data.note) {
        const cloudDB = JSON.parse(data.note);
        if (cloudDB && cloudDB.data) {
          localStorage.setItem(this.PRODUCT_MIX_STORAGE_KEY, JSON.stringify(cloudDB));
          if (window.AppState?.activeModule === 'so_chart' || window.AppState?.activeModule === 'admin_shops') {
            window.App.renderCurrentModule();
          }
        }
      }
    } catch (e) {
      console.warn('Tải Product Mix từ Cloud:', e);
    }
  },

  triggerProductMixImport() {
    const inp = document.getElementById('so-product-mix-file-input');
    if (inp) {
      inp.value = '';
      inp.click();
    }
  },

  jumpToAdminProductMixImport() {
    if (window.AdminShopsModule) {
      window.AdminShopsModule.activeTab = 'PRODUCT_MIX';
    }
    if (window.App) {
      window.App.navigate('admin_shops');
    }
  },

  async handleProductMixFileUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (window.AppUtils && window.AppUtils.ensureXLSXLoaded) {
      await window.AppUtils.ensureXLSXLoaded();
    }
    if (!window.XLSX) {
      alert('Chưa tải được thư viện đọc Excel (SheetJS)!');
      return;
    }

    this.isImportingMix = true;
    window.App.renderCurrentModule();

    try {
      const buffer = await file.arrayBuffer();
      const workbook = window.XLSX.read(buffer, { type: 'array' });
      const ws = workbook.Sheets[workbook.SheetNames[0]];
      const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });

      if (!rows || rows.length < 2) {
        alert('File Excel không có dữ liệu!');
        this.isImportingMix = false;
        window.App.renderCurrentModule();
        return;
      }

      const headerRow = (rows[0] || []).map(c => String(c || '').trim().toUpperCase());
      const findCol = (keywords) => headerRow.findIndex(h => keywords.some(k => h.includes(k)));

      let colDate = findCol(['录单时间', 'THỜI GIAN', 'NGÀY', 'DATE', 'TIME']);
      let colDvn = findCol(['门店编码', 'MÃ DVN', 'DVN', 'MÃ CỬA HÀNG']);
      let colModel = findCol(['车型名称', 'TÊN XE', 'SẢN PHẨM', 'MODEL', 'LOẠI XE']);
      let colQty = findCol(['SỐ LƯỢNG', 'SL', '数量', 'QTY']);

      if (colDate === -1) colDate = 0;
      if (colDvn === -1) colDvn = 1;
      if (colModel === -1) colModel = 6;
      if (colQty === -1) colQty = 8;

      const dbObj = this.getProductMixDB();
      const mixData = dbObj.data || {};

      const periodsInFile = new Set();
      const tempParsedRows = [];

      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        if (!r) continue;
        const rawDvn = String(r[colDvn] || '').trim().toUpperCase();
        if (!rawDvn.startsWith('DVN')) continue;

        const rawModel = r[colModel];
        if (!rawModel) continue;

        const shortModel = this.cleanShortModelName(rawModel);
        const { year, month } = this.parseExcelDateToYM(r[colDate], this.primaryYear || 2026, 9);
        const ymKey = `${year}-${month < 10 ? '0' + month : month}`;

        let qty = 1;
        if (colQty >= 0 && r[colQty] !== null && r[colQty] !== undefined && r[colQty] !== '') {
          const parsedQ = Number(r[colQty]);
          if (!isNaN(parsedQ)) qty = parsedQ;
        }

        periodsInFile.add(ymKey);
        tempParsedRows.push({ dvn: rawDvn, ymKey, shortModel, qty });
      }

      if (tempParsedRows.length === 0) {
        alert('Không tìm thấy dòng giao dịch nào có Mã DVN (Cột B) và Tên xe (Cột G) hợp lệ!');
        this.isImportingMix = false;
        window.App.renderCurrentModule();
        return;
      }

      Object.keys(mixData).forEach(dvnKey => {
        periodsInFile.forEach(ym => {
          if (mixData[dvnKey] && mixData[dvnKey][ym]) {
            delete mixData[dvnKey][ym];
          }
        });
      });

      let importedCars = 0;
      const uniqueModelsSet = new Set();
      const uniqueShopsSet = new Set();

      tempParsedRows.forEach(item => {
        if (!mixData[item.dvn]) mixData[item.dvn] = {};
        if (!mixData[item.dvn][item.ymKey]) mixData[item.dvn][item.ymKey] = {};
        mixData[item.dvn][item.ymKey][item.shortModel] =
          (mixData[item.dvn][item.ymKey][item.shortModel] || 0) + item.qty;

        importedCars += item.qty;
        uniqueModelsSet.add(item.shortModel);
        uniqueShopsSet.add(item.dvn);
      });

      dbObj.data = mixData;
      dbObj.updatedAt = new Date().toLocaleString('vi-VN');
      dbObj.updatedBy = window.AppState?.userName || 'Admin';
      dbObj.totalCars = importedCars;

      this.saveProductMixDB(dbObj);
      this.isImportingMix = false;
      window.App.renderCurrentModule();

      alert(
        `🎉 Đã Import & Rút gọn tên sản phẩm thành công!\n` +
        `• Tổng số xe đọc từ Excel: ${importedCars.toLocaleString()} xe\n` +
        `• Số cửa hàng (DVN): ${uniqueShopsSet.size} shop\n` +
        `• Các kỳ tháng: ${Array.from(periodsInFile).sort().join(', ')}\n` +
        `• Các phiên bản xe (${uniqueModelsSet.size} mẫu): ${Array.from(uniqueModelsSet).slice(0, 12).join(', ')}`
      );
    } catch (err) {
      this.isImportingMix = false;
      window.App.renderCurrentModule();
      alert('Lỗi khi đọc file Excel Cơ cấu sản phẩm: ' + err.message);
    } finally {
      event.target.value = '';
    }
  },

  // Bộ lọc khoảng tháng: Từ tháng -> Đến tháng
  setProductMixMonthRange(fromM, toM) {
    let f = fromM !== null ? Number(fromM) : this.productMixFromMonth;
    let t = toM !== null ? Number(toM) : this.productMixToMonth;

    if (fromM !== null && f > t) t = f;
    if (toM !== null && t < f) f = t;

    this.productMixFromMonth = Math.max(1, Math.min(12, f));
    this.productMixToMonth = Math.max(1, Math.min(12, t));
    window.App.renderCurrentModule();
  },

  computeFilteredProductMix(filteredShops, year) {
    const dbObj = this.getProductMixDB();
    const mixData = dbObj.data || {};

    const modelTotals = new Map();
    const shopModelMatrix = new Map();
    let grandTotal = 0;

    const fromM = Math.min(this.productMixFromMonth, this.productMixToMonth);
    const toM = Math.max(this.productMixFromMonth, this.productMixToMonth);

    filteredShops.forEach(shop => {
      const dvnKey = String(shop.dvn).trim().toUpperCase();
      const shopData = mixData[dvnKey];
      if (!shopData) return;

      for (let m = fromM; m <= toM; m++) {
        const ymKey = `${year}-${m < 10 ? '0' + m : m}`;
        const monthModels = shopData[ymKey];
        if (!monthModels) continue;

        Object.entries(monthModels).forEach(([rawModelName, qty]) => {
          const n = Number(qty) || 0;
          if (n <= 0) return;

          // Tự động gộp không phân biệt hoa/thường ngay cả với dữ liệu cũ
          const modelName = this.cleanShortModelName(rawModelName);

          modelTotals.set(modelName, (modelTotals.get(modelName) || 0) + n);
          grandTotal += n;

          if (!shopModelMatrix.has(dvnKey)) {
            shopModelMatrix.set(dvnKey, {
              dvn: shop.dvn,
              name: shop.name,
              province: shop.province,
              sale: shop.sale,
              total: 0,
              models: {}
            });
          }
          const sEntry = shopModelMatrix.get(dvnKey);
          sEntry.total += n;
          sEntry.models[modelName] = (sEntry.models[modelName] || 0) + n;
        });
      }
    });

    const palette = [
      { bar: 'from-[#F26522] to-orange-400', badge: 'bg-orange-50 text-[#F26522] border-orange-200', hex: '#F26522' },
      { bar: 'from-blue-600 to-sky-400', badge: 'bg-blue-50 text-blue-700 border-blue-200', hex: '#2563eb' },
      { bar: 'from-emerald-600 to-teal-400', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', hex: '#10b981' },
      { bar: 'from-purple-600 to-indigo-400', badge: 'bg-purple-50 text-purple-700 border-purple-200', hex: '#8b5cf6' },
      { bar: 'from-amber-500 to-yellow-400', badge: 'bg-amber-50 text-amber-800 border-amber-200', hex: '#f59e0b' },
      { bar: 'from-rose-600 to-pink-400', badge: 'bg-rose-50 text-rose-700 border-rose-200', hex: '#e11d48' },
      { bar: 'from-cyan-600 to-teal-400', badge: 'bg-cyan-50 text-cyan-700 border-cyan-200', hex: '#06b6d4' },
      { bar: 'from-indigo-600 to-blue-400', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', hex: '#4f46e5' },
      { bar: 'from-teal-600 to-emerald-400', badge: 'bg-teal-50 text-teal-700 border-teal-200', hex: '#14b8a6' },
      { bar: 'from-slate-600 to-slate-400', badge: 'bg-slate-100 text-slate-700 border-slate-300', hex: '#64748b' }
    ];

    const rankedModels = Array.from(modelTotals.entries())
      .map(([model, qty]) => ({
        model,
        qty,
        pct: grandTotal > 0 ? Number(((qty / grandTotal) * 100).toFixed(1)) : 0
      }))
      .sort((a, b) => b.qty - a.qty)
      .map((item, idx) => ({
        ...item,
        style: palette[idx % palette.length]
      }));

    const shopBreakdownList = Array.from(shopModelMatrix.values())
      .sort((a, b) => b.total - a.total);

    return {
      updatedAt: dbObj.updatedAt,
      grandTotal,
      rankedModels,
      shopBreakdownList
    };
  },

  // Vẽ Biểu đồ Tròn Donut 3D có MŨI TÊN CHỈ RA TÊN XE & % (Chống đè chữ 2 bên Trái/Phải)
  renderDonutPieChartSVG(rankedModels, grandTotal) {
    const topSlices = rankedModels.slice(0, 7);
    const otherSlices = rankedModels.slice(7);
    const otherQty = otherSlices.reduce((acc, x) => acc + x.qty, 0);

    const slices = [...topSlices];
    if (otherQty > 0) {
      slices.push({
        model: `KHÁC (${otherSlices.length})`,
        qty: otherQty,
        pct: grandTotal > 0 ? Number(((otherQty / grandTotal) * 100).toFixed(1)) : 0,
        style: { hex: '#64748b' }
      });
    }

    const svgW = 540;
    const svgH = 340;
    const cx = 270;
    const cy = 168;
    const r = 82;
    const strokeW = 38;
    const outerR = r + strokeW / 2;
    const circumference = 2 * Math.PI * r;

    let accumulatedAngle = 0;
    let segmentsSvg = '';
    const leftCallouts = [];
    const rightCallouts = [];

    slices.forEach((item) => {
      const ratio = grandTotal > 0 ? item.qty / grandTotal : 0;
      const dashLen = Math.max(0, ratio * circumference);
      const dashOffset = -(accumulatedAngle / 360) * circumference;

      const midAngleDeg = accumulatedAngle + (ratio * 360) / 2 - 90;
      const midAngleRad = (midAngleDeg * Math.PI) / 180;
      accumulatedAngle += ratio * 360;

      segmentsSvg += `
        <circle
          cx="${cx}"
          cy="${cy}"
          r="${r}"
          fill="transparent"
          stroke="${item.style.hex}"
          stroke-width="${strokeW}"
          stroke-dasharray="${dashLen} ${circumference}"
          stroke-dashoffset="${dashOffset}"
          transform="rotate(-90 ${cx} ${cy})"
          class="transition-all duration-500 hover:opacity-90 cursor-pointer"
        >
          <title>${item.model}: ${item.qty.toLocaleString()} xe (${item.pct}%)</title>
        </circle>
      `;

      if (item.pct >= 2) {
        const startX = cx + (outerR + 2) * Math.cos(midAngleRad);
        const startY = cy + (outerR + 2) * Math.sin(midAngleRad);
        const kneeX = cx + (outerR + 20) * Math.cos(midAngleRad);
        const kneeY = cy + (outerR + 20) * Math.sin(midAngleRad);
        const isRight = Math.cos(midAngleRad) >= 0;

        const calloutObj = {
          model: item.model,
          pct: item.pct,
          qty: item.qty,
          color: item.style.hex,
          startX,
          startY,
          kneeX,
          y: kneeY,
          isRight
        };

        if (isRight) rightCallouts.push(calloutObj);
        else leftCallouts.push(calloutObj);
      }
    });

    const resolveVerticalCollisions = (arr) => {
      arr.sort((a, b) => a.y - b.y);
      const minGap = 28;
      for (let i = 1; i < arr.length; i++) {
        if (arr[i].y - arr[i - 1].y < minGap) {
          arr[i].y = arr[i - 1].y + minGap;
        }
      }
      if (arr.length > 0 && arr[arr.length - 1].y > 316) {
        const shift = arr[arr.length - 1].y - 316;
        arr.forEach(c => { c.y -= shift; });
      }
      if (arr.length > 0 && arr[0].y < 22) {
        arr[0].y = 22;
        for (let i = 1; i < arr.length; i++) {
          if (arr[i].y - arr[i - 1].y < minGap) {
            arr[i].y = arr[i - 1].y + minGap;
          }
        }
      }
    };

    resolveVerticalCollisions(rightCallouts);
    resolveVerticalCollisions(leftCallouts);

    const renderCalloutSvg = (c) => {
      const endX = c.isRight ? cx + outerR + 46 : cx - outerR - 46;
      const arrowTipX = c.isRight ? endX + 4 : endX - 4;
      const arrowPts = c.isRight
        ? `${endX - 1},${c.y - 3} ${arrowTipX},${c.y} ${endX - 1},${c.y + 3}`
        : `${endX + 1},${c.y - 3} ${arrowTipX},${c.y} ${endX + 1},${c.y + 3}`;

      const textX = c.isRight ? arrowTipX + 5 : arrowTipX - 5;
      const anchor = c.isRight ? 'start' : 'end';

      return `
        <g style="pointer-events: none;">
          <circle cx="${c.startX.toFixed(1)}" cy="${c.startY.toFixed(1)}" r="2.8" fill="${c.color}" stroke="#ffffff" stroke-width="1" />
          <polyline
            points="${c.startX.toFixed(1)},${c.startY.toFixed(1)} ${c.kneeX.toFixed(1)},${c.y.toFixed(1)} ${endX.toFixed(1)},${c.y.toFixed(1)}"
            fill="none"
            stroke="${c.color}"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <polygon points="${arrowPts}" fill="${c.color}" />
          <text x="${textX.toFixed(1)}" y="${(c.y - 2).toFixed(1)}" text-anchor="${anchor}" class="text-[11px] font-extrabold fill-slate-900 dark:fill-white">
            ${c.model}
          </text>
          <text x="${textX.toFixed(1)}" y="${(c.y + 10).toFixed(1)}" text-anchor="${anchor}" class="text-[9.5px] font-mono font-black" fill="${c.color}">
            ${c.pct}% (${c.qty.toLocaleString()} xe)
          </text>
        </g>
      `;
    };

    const calloutsSvg = [...rightCallouts, ...leftCallouts].map(renderCalloutSvg).join('');
    const top1 = slices[0];

    return `
      <svg viewBox="0 0 ${svgW} ${svgH}" class="w-full max-w-[540px] h-auto mx-auto select-none">
        <!-- Bóng đổ 3D dưới đáy vòng tròn -->
        <ellipse cx="${cx}" cy="${cy + outerR + 18}" rx="74" ry="8" fill="rgba(15, 23, 42, 0.10)" />
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="transparent" stroke="#f1f5f9" stroke-width="${strokeW}" />

        <!-- Các lát cắt dòng xe -->
        ${segmentsSvg}

        <!-- Vòng viền kính 3D bên trong -->
        <circle cx="${cx}" cy="${cy}" r="${r - strokeW / 2 + 1}" fill="transparent" stroke="rgba(255,255,255,0.7)" stroke-width="2" />

        <!-- Đường mũi tên chỉ ra tên xe & % -->
        ${calloutsSvg}

        <!-- Tâm Biểu đồ Donut -->
        <text x="${cx}" y="${cy - 15}" text-anchor="middle" class="text-[9px] font-extrabold uppercase fill-slate-400">TỔNG SẢN LƯỢNG</text>
        <text x="${cx}" y="${cy + 9}" text-anchor="middle" class="text-xl font-mono font-black fill-slate-900 dark:fill-white">${grandTotal.toLocaleString()}</text>
        <text x="${cx}" y="${cy + 24}" text-anchor="middle" class="text-[9.5px] font-bold fill-[#F26522]">
          ${top1 ? `Top 1: ${top1.model}` : 'xe bán ra'}
        </text>
      </svg>
    `;
  },

  renderProductMixSection(filteredShops, scopeLabel) {
    const mixStats = this.computeFilteredProductMix(filteredShops, this.primaryYear);
    const topModels = mixStats.rankedModels;
    const top6Cols = topModels.slice(0, 6);
    const isAdmin = window.AppState?.role === 'ADMIN';

    const fromM = Math.min(this.productMixFromMonth, this.productMixToMonth);
    const toM = Math.max(this.productMixFromMonth, this.productMixToMonth);
    const isFullYear = (fromM === 1 && toM === 12);
    const padM = (m) => (m < 10 ? `0${m}` : `${m}`);
    const periodText = isFullYear
      ? `Cả Năm ${this.primaryYear}`
      : fromM === toM
      ? `Tháng ${padM(fromM)}/${this.primaryYear}`
      : `Từ T${padM(fromM)} đến T${padM(toM)}/${this.primaryYear}`;

    return `
      <div class="card-3d p-5 sm:p-6 bg-white dark:bg-slate-900 space-y-5 border-t-4 border-t-indigo-600">
        <!-- HEADER CƠ CẤU SẢN PHẨM & BỘ LỌC TỪ THÁNG -> ĐẾN THÁNG -->
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3.5">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-black uppercase">
                PRODUCT MIX 3D
              </span>
              <h3 class="font-extrabold text-sm sm:text-base uppercase text-slate-900 dark:text-white">
                Biểu Đồ Tròn Cơ Cấu Sản Phẩm — ${periodText}
              </h3>
              ${mixStats.updatedAt ? `
                <span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                  Đồng bộ: ${mixStats.updatedAt}
                </span>
              ` : ''}
            </div>
            <p class="text-[11px] text-slate-500 mt-0.5">
              Phạm vi: <strong class="text-[#F26522]">${scopeLabel}</strong> • Giữ nguyên tên phiên bản trước dấu ngoặc, tự động gộp không phân biệt hoa/thường
            </p>
          </div>

          <!-- BỘ LỌC KHOẢNG THÁNG: CẢ NĂM | TỪ THÁNG ... ĐẾN THÁNG ... -->
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <div class="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-xl border border-slate-200 font-bold">
              <button
                type="button"
                onclick="SOChartModule.setProductMixMonthRange(1, 12)"
                class="px-3 py-1 rounded-lg transition cursor-pointer ${
                  isFullYear ? 'bg-[#111625] text-white shadow' : 'text-slate-600 hover:text-[#F26522]'
                }"
              >
                Cả Năm ${this.primaryYear}
              </button>

              <span class="text-slate-300">|</span>

              <div class="flex items-center gap-1 px-1.5">
                <span class="text-[11px] text-slate-500 font-bold">Từ:</span>
                <select
                  onchange="SOChartModule.setProductMixMonthRange(this.value, null)"
                  class="bg-white dark:bg-slate-900 border border-slate-200 rounded-lg px-2 py-1 font-extrabold text-[#F26522] focus:outline-none cursor-pointer"
                >
                  ${[1,2,3,4,5,6,7,8,9,10,11,12].map(m => `
                    <option value="${m}" ${fromM === m ? 'selected' : ''} class="text-black">Tháng ${padM(m)}</option>
                  `).join('')}
                </select>
              </div>

              <span class="text-slate-400 font-black">→</span>

              <div class="flex items-center gap-1 px-1.5">
                <span class="text-[11px] text-slate-500 font-bold">Đến:</span>
                <select
                  onchange="SOChartModule.setProductMixMonthRange(null, this.value)"
                  class="bg-white dark:bg-slate-900 border border-slate-200 rounded-lg px-2 py-1 font-extrabold text-[#F26522] focus:outline-none cursor-pointer"
                >
                  ${[1,2,3,4,5,6,7,8,9,10,11,12].map(m => `
                    <option value="${m}" ${toM === m ? 'selected' : ''} class="text-black">Tháng ${padM(m)}</option>
                  `).join('')}
                </select>
              </div>
            </div>
          </div>
        </div>

        ${mixStats.grandTotal > 0 ? `
          <!-- KHỐI CHÍNH: CỘT TRÁI BIỂU ĐỒ TRÒN CÓ MŨI TÊN CHỈ TÊN + CỘT PHẢI XẾP HẠNG CHI TIẾT -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <!-- Cột Trái (6 phần): Biểu đồ Tròn Donut có Mũi tên chỉ tên -->
            <div class="lg:col-span-6 flex flex-col items-center justify-center p-3 rounded-3xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 overflow-x-auto">
              ${this.renderDonutPieChartSVG(topModels, mixStats.grandTotal)}
              <div class="text-[11px] font-bold text-slate-500 mt-1 text-center">
                Biểu đồ tỷ trọng <strong class="text-slate-800 dark:text-white">${topModels.length} phiên bản xe</strong> (${periodText})
              </div>
            </div>

            <!-- Cột Phải (6 phần): Danh sách xếp hạng từng mẫu xe (hiển thị đầy đủ tên không bị cắt ...) -->
            <div class="lg:col-span-6 space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
              <div class="flex items-center justify-between text-xs font-extrabold text-slate-500 uppercase px-1">
                <span>Thứ hạng & Tên sản phẩm (Rút gọn)</span>
                <span>Số lượng & Tỷ trọng (%)</span>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                ${topModels.map((item, idx) => `
                  <div class="p-3 rounded-2xl border border-slate-200/90 bg-white dark:bg-slate-800/60 space-y-1.5 shadow-sm hover:border-[#F26522] transition">
                    <div class="flex items-start justify-between gap-2">
                      <div class="flex items-start gap-2 min-w-0">
                        <span class="w-3.5 h-3.5 mt-0.5 rounded-full shrink-0 shadow-sm" style="background:${item.style.hex}"></span>
                        <span class="font-mono text-[11px] font-bold text-slate-400 shrink-0 mt-0.5">#${idx + 1}</span>
                        <span class="font-extrabold text-xs leading-snug text-slate-900 dark:text-white break-words" title="${item.model}">${item.model}</span>
                      </div>
                      <div class="flex items-center gap-1.5 font-mono shrink-0">
                        <span class="font-black text-sm text-slate-900 dark:text-white">${item.qty.toLocaleString()}</span>
                        <span class="px-2 py-0.5 rounded-md border font-black text-[10px] ${item.style.badge}">${item.pct}%</span>
                      </div>
                    </div>
                    <div class="w-full h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div class="h-full rounded-full transition-all duration-500" style="width:${Math.max(4, item.pct)}%; background:${item.style.hex}"></div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <!-- BẢNG MA TRẬN CƠ CẤU SẢN PHẨM THEO TỪNG CỬA HÀNG (KHI LỌC NHIỀU SHOP) -->
          ${mixStats.shopBreakdownList.length > 1 ? `
            <div class="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h4 class="font-extrabold text-xs uppercase text-slate-800 dark:text-white flex items-center gap-2">
                  <i class="fa-solid fa-store text-[#F26522]"></i>
                  Chi Tiết Cơ Cấu Dòng Xe Theo Từng Cửa Hàng (${mixStats.shopBreakdownList.length} Shop)
                </h4>
                <span class="text-[11px] text-slate-400 font-semibold">Bấm vào Mã DVN để xem riêng Biểu đồ Tròn của cửa hàng đó</span>
              </div>

              <div class="overflow-x-auto max-h-[42vh] rounded-xl border border-slate-200">
                <table class="w-full text-left border-collapse text-xs">
                  <thead class="sticky top-0 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 uppercase font-extrabold border-b">
                    <tr>
                      <th class="py-2.5 px-3">Mã DVN</th>
                      <th class="py-2.5 px-3">Tên Đại Lý</th>
                      <th class="py-2.5 px-3 text-right text-[#F26522]">Tổng Xe</th>
                      ${top6Cols.map(c => `<th class="py-2.5 px-2.5 text-center font-mono">${c.model}</th>`).join('')}
                      <th class="py-2.5 px-3">Top 3 Dòng Xe Chủ Lực</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100 font-mono">
                    ${mixStats.shopBreakdownList.map(sh => {
                      const top3OfShop = Object.entries(sh.models)
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 3)
                        .map(([mName, count]) => {
                          const p = sh.total > 0 ? Math.round((count / sh.total) * 100) : 0;
                          return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-orange-50 text-slate-800 border border-orange-200 text-[10px] font-sans font-bold"><strong>${mName}:</strong> ${count} (${p}%)</span>`;
                        }).join(' ');

                      return `
                        <tr class="hover:bg-orange-50/40 transition">
                          <td class="py-2 px-3 font-black text-blue-600">
                            <button type="button" onclick="SOChartModule.selectQuickShop('${sh.dvn}')" class="hover:underline cursor-pointer">${sh.dvn}</button>
                          </td>
                          <td class="py-2 px-3 font-sans font-bold text-slate-900">
                            ${sh.name}
                            <span class="text-[10px] text-slate-400 font-normal ml-1">(${sh.province})</span>
                          </td>
                          <td class="py-2 px-3 text-right font-black text-[#F26522]">${sh.total.toLocaleString()}</td>
                          ${top6Cols.map(c => {
                            const v = sh.models[c.model] || 0;
                            return `<td class="py-2 px-2.5 text-center ${v > 0 ? 'font-bold text-slate-800' : 'text-slate-300'}">${v > 0 ? v : '—'}</td>`;
                          }).join('')}
                          <td class="py-2 px-3 space-x-1">${top3OfShop}</td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          ` : ''}
        ` : `
          <div class="py-10 px-4 text-center bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-300 space-y-3">
            <div class="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto text-xl">
              <i class="fa-solid fa-chart-pie"></i>
            </div>
            <div class="text-sm font-extrabold text-slate-700 dark:text-slate-200">
              Chưa có dữ liệu Cơ cấu sản phẩm cho ${periodText} (${scopeLabel})
            </div>
            <p class="text-xs text-slate-500 max-w-lg mx-auto">
              Dữ liệu Cơ cấu sản phẩm được quản trị viên cập nhật tại mục <strong>12. Danh sách Shop → Tab 3. Import Cơ Cấu Sản Phẩm</strong>.
            </p>
            ${isAdmin ? `
              <div class="pt-1">
                <button
                  type="button"
                  onclick="SOChartModule.jumpToAdminProductMixImport()"
                  class="btn-3d-orange px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
                >
                  <i class="fa-solid fa-arrow-right-to-bracket"></i>
                  <span>Đi tới Mục 12. Danh Sách Shop để Import Sản Phẩm</span>
                </button>
              </div>
            ` : ''}
          </div>
        `}
      </div>
    `;
  },

  // =========================================================================
  // CÁC HÀM GỐC CỦA BIỂU ĐỒ S.O
  // =========================================================================
  getShopRawSO(rawShop, year, month) {
    if (!rawShop) return null;
    if (window.DashboardModule && typeof window.DashboardModule.getRawSO === 'function') {
      return window.DashboardModule.getRawSO(rawShop, year, month);
    }
    const yKey = `so${year}`;
    const mKey = `T${Number(month)}`;
    if (rawShop[yKey] && rawShop[yKey][mKey] !== undefined && rawShop[yKey][mKey] !== null) {
      return Number(rawShop[yKey][mKey]);
    }
    if (year > 2026 && rawShop.so2026 && rawShop.so2026[`Y${year}_${mKey}`] !== undefined && rawShop.so2026[`Y${year}_${mKey}`] !== null) {
      return Number(rawShop.so2026[`Y${year}_${mKey}`]);
    }
    return null;
  },

  getAuthorizedShops() {
    const rawList = window.AdminShopsModule
      ? window.AdminShopsModule.getList()
      : (window.AppStore?.shops || []);

    const role = window.AppState?.role || 'SALE';
    const userRegion = window.AppState?.region || 'ALL';
    const assignedRegion = window.AppState?.assignedRegion || 'ALL';
    const effectiveRegion = role === 'ADMIN' ? userRegion : assignedRegion;

    const userNameNorm = window.AppUtils?.normalizePersonName
      ? window.AppUtils.normalizePersonName(window.AppState?.userName || '')
      : '';

    return rawList
      .map(item => {
        const enumRegion = window.AppUtils?.resolveMienCode
          ? window.AppUtils.resolveMienCode(item.mien, item.region)
          : (String(item.mien || '').toUpperCase().includes('NAM') ? 'SOUTH' : 'NORTH');

        return {
          dvn: String(item.dvn || '').trim(),
          svn: String(item.svn || '').trim(),
          name: item.name || '',
          mien: enumRegion,
          subRegion: item.region || item.subRegion || 'Khác',
          province: item.province || '',
          director: item.gdKhuVuc || item.director || 'Chưa phân công',
          supervisor: item.supervisor || item.gdMien || 'Chưa phân công',
          sale: item.sale || 'Chưa phân công',
          shopType: item.shopType || 'A形象店',
          rawRef: item
        };
      })
      .filter(s => {
        if (effectiveRegion !== 'ALL' && s.mien !== effectiveRegion) return false;
        if (role === 'SALE' && userNameNorm) {
          const saleNorm = window.AppUtils?.normalizePersonName
            ? window.AppUtils.normalizePersonName(s.sale)
            : '';
          if (saleNorm && saleNorm === userNameNorm) return true;
        }
        return true;
      });
  },

  getActiveYears(shops) {
    const candidateYears = [2025, 2026, 2027, 2028];
    const active = candidateYears.filter(y =>
      shops.some(s => {
        for (let m = 1; m <= 12; m++) {
          if (this.getShopRawSO(s.rawRef, y, m) !== null) return true;
        }
        return false;
      })
    );
    return active.length > 0 ? active : [2025, 2026];
  },

  setFilter(key, val) {
    this[key] = val;

    if (key === 'subRegionFilter') {
      this.directorFilter = 'ALL';
      this.saleFilter = 'ALL';
      this.shopFilter = 'ALL';
    } else if (key === 'directorFilter') {
      this.saleFilter = 'ALL';
      this.shopFilter = 'ALL';
    } else if (key === 'saleFilter') {
      this.shopFilter = 'ALL';
    }

    window.App.renderCurrentModule();
    if (key === 'searchQuery') {
      const inp = document.getElementById('so-chart-search-input');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    }
  },

  selectQuickShop(dvnCode) {
    this.shopFilter = String(dvnCode).trim();
    this.searchQuery = '';
    window.App.renderCurrentModule();
  },

  resetFilters() {
    this.subRegionFilter = 'ALL';
    this.directorFilter = 'ALL';
    this.saleFilter = 'ALL';
    this.shopFilter = 'ALL';
    this.searchQuery = '';
    window.App.renderCurrentModule();
  },

  setComparisonYears(primaryY, compareY) {
    if (primaryY !== null) this.primaryYear = Number(primaryY);
    if (compareY !== null) this.compareYear = Number(compareY);
    window.App.renderCurrentModule();
  },

  toggleFullscreen(forceState) {
    this.isFullscreen = typeof forceState === 'boolean' ? forceState : !this.isFullscreen;
    window.App.renderCurrentModule();
  },

  create3DPrismParts(cx, baseY, width, height, depthX, depthY, valueText, theme = 'ORANGE', topExtraBadge = '') {
    const x = cx - width / 2;
    const y = baseY - height;

    const gradFront = theme === 'BLUE' ? 'url(#soBlueFront)' : 'url(#soOrangeFront)';
    const actualGradTop = theme === 'BLUE' ? 'url(#soBlueTop)' : 'url(#soOrangeTop)';
    const gradSide = theme === 'BLUE' ? 'url(#soBlueSide)' : 'url(#soOrangeSide)';
    const badgeFill = theme === 'BLUE' ? '#1e40af' : '#c2410c';

    const floorShadow = `<polygon points="${x + 2},${baseY + 2} ${x + width + depthX + 7},${baseY - depthY + 4} ${x + width + depthX + 1},${baseY + 5}" fill="rgba(15, 23, 42, 0.16)" />`;
    const frontRect = `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${gradFront}" rx="1.5" />`;
    const topFace = `<polygon points="${x},${y} ${x + depthX},${y - depthY} ${x + width + depthX},${y - depthY} ${x + width},${y}" fill="${actualGradTop}" />`;
    const sideFace = `<polygon points="${x + width},${y} ${x + width + depthX},${y - depthY} ${x + width + depthX},${baseY - depthY} ${x + width},${baseY}" fill="${gradSide}" />`;
    const edgeHighlight = `<line x1="${x + width}" y1="${y}" x2="${x + width}" y2="${baseY}" stroke="rgba(255,255,255,0.55)" stroke-width="0.9" />`;

    const labelY = y - depthY - 14;
    const labelCenterX = cx + depthX / 2;
    const strLen = String(valueText || '').length;
    const rectW = Math.max(44, strLen * 6.2 + 10);
    const halfW = rectW / 2;

    const badgeSvg = `
      <g transform="translate(${labelCenterX}, ${labelY})" style="pointer-events: none;">
        <rect x="${-halfW}" y="-10" width="${rectW}" height="15" rx="4" fill="${badgeFill}" stroke="#ffffff" stroke-width="1.2" opacity="0.98" />
        <text x="0" y="0.5" text-anchor="middle" class="text-[8.5px] font-mono font-extrabold fill-white">${valueText}</text>
      </g>
      ${topExtraBadge}
    `;

    return {
      bodySvg: floorShadow + frontRect + topFace + sideFace + edgeHighlight,
      badgeSvg
    };
  },

  render3DComparisonChartSVG(monthlyStats, primaryYear, compareYear, isLarge = false) {
    let maxVal = 50;
    monthlyStats.forEach(m => {
      if (m.primaryVal !== null && m.primaryVal > maxVal) maxVal = m.primaryVal;
      if (m.compareVal !== null && m.compareVal > maxVal) maxVal = m.compareVal;
    });

    const step = maxVal > 5000 ? 1000 : maxVal > 1000 ? 250 : maxVal > 200 ? 50 : 10;
    const maxScale = Math.ceil((maxVal * 1.28) / step) * step;

    const svgWidth = 940;
    const svgHeight = isLarge ? 405 : 355;
    const baseY = isLarge ? 332 : 290;
    const chartH = isLarge ? 225 : 190;

    let slotBackgroundsSvg = '';
    let barsBodySvg = '';
    let badgesOverlaySvg = '';
    let axisLabelsSvg = '';

    const primarySplinePoints = [];
    const compareSplinePoints = [];
    const primaryDots = [];
    const compareDots = [];

    monthlyStats.forEach((item, idx) => {
      const groupCenterX = 96 + idx * 69;
      const barWidth = 20;
      const depthX = 8;
      const depthY = 6.5;

      const leftBarX = groupCenterX - 13;
      const rightBarX = groupCenterX + 13;

      if (idx % 2 === 0) {
        slotBackgroundsSvg += `<rect x="${groupCenterX - 31}" y="36" width="64" height="${baseY - 36}" rx="6" fill="rgba(148, 163, 184, 0.045)" />`;
      }

      if (item.compareVal !== null) {
        const ratioC = maxScale > 0 ? Math.min(1, item.compareVal / maxScale) : 0;
        const barHC = Math.max(7, Math.round(ratioC * chartH));
        const topYC = baseY - barHC;

        const lineX = leftBarX + depthX / 2;
        const lineY = topYC - depthY / 2;
        compareSplinePoints.push(`${lineX},${lineY}`);
        compareDots.push({ x: lineX, y: lineY });

        const partsC = this.create3DPrismParts(
          leftBarX,
          baseY,
          barWidth,
          barHC,
          depthX,
          depthY,
          item.compareVal.toLocaleString(),
          'BLUE'
        );

        barsBodySvg += `
          <g class="bar-3d-group">
            <title>Tháng ${item.monthLabel}/${compareYear}: ${item.compareVal.toLocaleString()} xe</title>
            ${partsC.bodySvg}
          </g>
        `;
        badgesOverlaySvg += partsC.badgeSvg;
      } else {
        barsBodySvg += `
          <g opacity="0.4">
            <rect x="${leftBarX - barWidth / 2}" y="${baseY - 3}" width="${barWidth}" height="3" rx="1" fill="#94a3b8" />
          </g>
        `;
      }

      if (item.primaryVal !== null) {
        const ratioP = maxScale > 0 ? Math.min(1, item.primaryVal / maxScale) : 0;
        const barHP = Math.max(7, Math.round(ratioP * chartH));
        const topYP = baseY - barHP;

        const lineX = rightBarX + depthX / 2;
        const lineY = topYP - depthY / 2;
        primarySplinePoints.push(`${lineX},${lineY}`);
        primaryDots.push({ x: lineX, y: lineY });

        let yoyBadgeSvg = '';
        if (item.yoyPct !== null) {
          const isPos = item.yoyPct >= 0;
          const yoyBg = isPos ? '#059669' : '#e11d48';
          const yoyText = `${isPos ? '+' : ''}${item.yoyPct}%`;
          const badgeY = topYP - depthY - 31;
          const yoyW = Math.max(40, yoyText.length * 6 + 10);
          yoyBadgeSvg = `
            <g transform="translate(${rightBarX + depthX / 2}, ${badgeY})" style="pointer-events: none;">
              <rect x="${-yoyW / 2}" y="-9" width="${yoyW}" height="13.5" rx="3.5" fill="${yoyBg}" stroke="#ffffff" stroke-width="1" />
              <text x="0" y="0.5" text-anchor="middle" class="text-[8px] font-mono font-black fill-white">${yoyText}</text>
            </g>
          `;
        }

        const tooltipDiff = item.diffVal !== null
          ? ` (${item.diffVal >= 0 ? '+' : ''}${item.diffVal.toLocaleString()} xe | YoY: ${item.yoyPct !== null ? (item.yoyPct >= 0 ? '+' + item.yoyPct + '%' : item.yoyPct + '%') : '—'})`
          : '';

        const partsP = this.create3DPrismParts(
          rightBarX,
          baseY,
          barWidth,
          barHP,
          depthX,
          depthY,
          item.primaryVal.toLocaleString(),
          'ORANGE',
          yoyBadgeSvg
        );

        barsBodySvg += `
          <g class="bar-3d-group">
            <title>Tháng ${item.monthLabel}/${primaryYear}: ${item.primaryVal.toLocaleString()} xe${tooltipDiff}</title>
            ${partsP.bodySvg}
          </g>
        `;
        badgesOverlaySvg += partsP.badgeSvg;
      } else {
        barsBodySvg += `
          <g opacity="0.4">
            <rect x="${rightBarX - barWidth / 2}" y="${baseY - 3}" width="${barWidth}" height="3" rx="1" fill="#cbd5e1" />
          </g>
        `;
      }

      axisLabelsSvg += `
        <g>
          <text x="${groupCenterX}" y="${baseY + 22}" text-anchor="middle" class="text-[11px] font-extrabold fill-slate-700 dark:fill-slate-200">${item.monthLabel}</text>
          ${item.diffVal !== null ? `
            <text x="${groupCenterX}" y="${baseY + 35}" text-anchor="middle" class="text-[9.5px] font-mono font-bold ${item.diffVal >= 0 ? 'fill-emerald-600' : 'fill-rose-600'}">
              ${item.diffVal >= 0 ? '+' : ''}${item.diffVal.toLocaleString()}
            </text>
          ` : `
            <text x="${groupCenterX}" y="${baseY + 35}" text-anchor="middle" class="text-[9px] font-mono fill-slate-400">—</text>
          `}
        </g>
      `;
    });

    const gridLevels = [1, 0.75, 0.5, 0.25, 0];
    const gridSvg = gridLevels.map(lv => {
      const yPos = Math.round(baseY - lv * chartH);
      const valLabel = Math.round(maxScale * lv).toLocaleString();
      return `
        <g transform="translate(0, ${yPos})">
          <text x="54" y="4" text-anchor="end" class="text-[10px] font-mono font-bold fill-slate-400">${valLabel}</text>
          ${lv > 0 ? `<line x1="62" y1="0" x2="915" y2="0" stroke="currentColor" stroke-opacity="0.14" stroke-dasharray="4 4" />` : ''}
        </g>
      `;
    }).join('');

    return `
      <svg viewBox="0 0 ${svgWidth} ${svgHeight}" class="w-full h-auto min-w-[760px] select-none">
        <defs>
          <linearGradient id="soOrangeFront" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#fb923c" />
            <stop offset="50%" stop-color="#F26522" />
            <stop offset="100%" stop-color="#c2410c" />
          </linearGradient>
          <linearGradient id="soOrangeTop" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#ffedd5" />
            <stop offset="100%" stop-color="#fdba74" />
          </linearGradient>
          <linearGradient id="soOrangeSide" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#ea580c" />
            <stop offset="100%" stop-color="#7c2d12" />
          </linearGradient>

          <linearGradient id="soBlueFront" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#60a5fa" />
            <stop offset="50%" stop-color="#2563eb" />
            <stop offset="100%" stop-color="#1e3a8a" />
          </linearGradient>
          <linearGradient id="soBlueTop" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#dbeafe" />
            <stop offset="100%" stop-color="#93c5fd" />
          </linearGradient>
          <linearGradient id="soBlueSide" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#1d4ed8" />
            <stop offset="100%" stop-color="#172554" />
          </linearGradient>

          <linearGradient id="soFloorGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="rgba(148, 163, 184, 0.14)" />
            <stop offset="100%" stop-color="rgba(148, 163, 184, 0.32)" />
          </linearGradient>
        </defs>

        <g class="text-slate-400">
          ${gridSvg}
        </g>

        ${slotBackgroundsSvg}
        <polygon points="62,${baseY} 76,${baseY - 10} 926,${baseY - 10} 915,${baseY}" fill="url(#soFloorGrad)" />
        <rect x="62" y="${baseY}" width="853" height="5" rx="2" fill="rgba(148, 163, 184, 0.38)" />

        ${barsBodySvg}

        ${compareSplinePoints.length > 1 ? `
          <polyline points="${compareSplinePoints.join(' ')}" fill="none" stroke="#3b82f6" stroke-width="2" stroke-dasharray="4 3" stroke-linecap="round" stroke-linejoin="round" opacity="0.85" />
          ${compareDots.map(d => `<circle cx="${d.x}" cy="${d.y}" r="2.8" fill="#1d4ed8" stroke="#ffffff" stroke-width="1.2" />`).join('')}
        ` : ''}
        ${primarySplinePoints.length > 1 ? `
          <polyline points="${primarySplinePoints.join(' ')}" fill="none" stroke="#10b981" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
          ${primaryDots.map(d => `<circle cx="${d.x}" cy="${d.y}" r="3.2" fill="#059669" stroke="#ffffff" stroke-width="1.4" />`).join('')}
        ` : ''}

        ${badgesOverlaySvg}
        ${axisLabelsSvg}
      </svg>
    `;
  },

  render() {
    this.ensureAppNavigationHook();
    this.syncHeaderFilterBar(true);
    this.fetchProductMixFromCloudIfNeeded();

    const authorizedShops = this.getAuthorizedShops();
    const activeYears = this.getActiveYears(authorizedShops);

    if (!this.primaryYear || !activeYears.includes(this.primaryYear)) {
      this.primaryYear = activeYears.includes(2026) ? 2026 : activeYears[activeYears.length - 1];
    }
    if (!this.compareYear || !activeYears.includes(this.compareYear) || this.compareYear === this.primaryYear) {
      const prevCandidate = this.primaryYear - 1;
      if (activeYears.includes(prevCandidate)) {
        this.compareYear = prevCandidate;
      } else {
        this.compareYear = activeYears.find(y => y !== this.primaryYear) || (this.primaryYear - 1);
      }
    }

    const subRegions = [...new Set(authorizedShops.map(s => s.subRegion).filter(Boolean))].sort();

    const shopsBySubRegion = authorizedShops.filter(s =>
      this.subRegionFilter === 'ALL' || s.subRegion === this.subRegionFilter
    );
    const directors = [...new Set(shopsBySubRegion.map(s => s.director).filter(Boolean))].sort();

    const shopsByDirector = shopsBySubRegion.filter(s =>
      this.directorFilter === 'ALL' || s.director === this.directorFilter
    );
    const sales = [...new Set(shopsByDirector.map(s => s.sale).filter(Boolean))].sort();

    const shopsBySale = shopsByDirector
      .filter(s => this.saleFilter === 'ALL' || s.sale === this.saleFilter)
      .sort((a, b) => String(a.dvn).localeCompare(String(b.dvn)));

    const q = this.searchQuery.trim().toLowerCase();
    const filteredShops = shopsBySale.filter(s => {
      const matchShop = this.shopFilter === 'ALL' || String(s.dvn) === String(this.shopFilter);
      const matchQuery = !q ||
        String(s.dvn).toLowerCase().includes(q) ||
        String(s.name).toLowerCase().includes(q) ||
        String(s.province).toLowerCase().includes(q);
      return matchShop && matchQuery;
    });

    const quickSearchSuggestions = q.length > 0
      ? shopsBySale.filter(s =>
          String(s.dvn).toLowerCase().includes(q) ||
          String(s.name).toLowerCase().includes(q)
        ).slice(0, 8)
      : [];

    const yearlyMonthlyMatrix = {};
    activeYears.forEach(y => {
      yearlyMonthlyMatrix[y] = Array(12).fill(null);
    });

    for (let m = 1; m <= 12; m++) {
      activeYears.forEach(y => {
        let sumM = 0;
        let hasAnyData = false;
        filteredShops.forEach(s => {
          const v = this.getShopRawSO(s.rawRef, y, m);
          if (v !== null && v !== undefined) {
            sumM += v;
            hasAnyData = true;
          }
        });
        yearlyMonthlyMatrix[y][m - 1] = hasAnyData ? sumM : null;
      });
    }

    const monthlyStats = [];
    let totalPrimaryFullYear = 0;
    let totalCompareFullYear = 0;
    let comparablePrimarySum = 0;
    let comparableCompareSum = 0;
    let comparableMonthsCount = 0;

    for (let m = 1; m <= 12; m++) {
      const pVal = yearlyMonthlyMatrix[this.primaryYear]?.[m - 1] ?? null;
      const cVal = yearlyMonthlyMatrix[this.compareYear]?.[m - 1] ?? null;

      if (pVal !== null) totalPrimaryFullYear += pVal;
      if (cVal !== null) totalCompareFullYear += cVal;

      let diffVal = null;
      let yoyPct = null;

      if (pVal !== null && cVal !== null) {
        diffVal = pVal - cVal;
        comparablePrimarySum += pVal;
        comparableCompareSum += cVal;
        comparableMonthsCount++;
        if (cVal > 0) {
          yoyPct = Math.round(((pVal - cVal) / cVal) * 100);
        }
      }

      monthlyStats.push({
        month: m,
        monthLabel: `T${m < 10 ? '0' + m : m}`,
        primaryVal: pVal,
        compareVal: cVal,
        diffVal,
        yoyPct
      });
    }

    const totalComparableDiff = comparableMonthsCount > 0
      ? (comparablePrimarySum - comparableCompareSum)
      : null;
    const totalComparableYoY = (comparableMonthsCount > 0 && comparableCompareSum > 0)
      ? (((comparablePrimarySum - comparableCompareSum) / comparableCompareSum) * 100).toFixed(1)
      : null;

    const selectedShopObj = this.shopFilter !== 'ALL'
      ? authorizedShops.find(s => String(s.dvn) === String(this.shopFilter))
      : null;

    const scopeLabel = selectedShopObj
      ? `${selectedShopObj.dvn} - ${selectedShopObj.name} (${selectedShopObj.province})`
      : this.saleFilter !== 'ALL'
      ? `Sale: ${this.saleFilter} (${filteredShops.length} Shop)`
      : this.directorFilter !== 'ALL'
      ? `GĐKV: ${this.directorFilter} (${filteredShops.length} Shop)`
      : this.subRegionFilter !== 'ALL'
      ? `Khu vực: ${this.subRegionFilter} (${filteredShops.length} Shop)`
      : `Toàn bộ phạm vi (${filteredShops.length} Shop)`;

    const hasActiveFilter =
      this.subRegionFilter !== 'ALL' ||
      this.directorFilter !== 'ALL' ||
      this.saleFilter !== 'ALL' ||
      this.shopFilter !== 'ALL' ||
      this.searchQuery.trim() !== '';

    return `
      <div class="space-y-5">
        <!-- 1. HEADER & BỘ LỌC LIÊN ĐỘNG 4 CẤP + TÌM NHANH DVN -->
        <div class="card-3d p-5 space-y-4 bg-white dark:bg-slate-900 border-t-4 border-t-[#F26522]">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-2.5 py-1 rounded-lg bg-[#F26522] text-white text-xs font-black uppercase tracking-wider">
                  3D S.O ANALYTICS
                </span>
                <h2 class="text-base sm:text-lg font-black text-slate-900 dark:text-white uppercase">
                  Biểu Đồ So Sánh Sản Lượng Sell-Out & Tăng Trưởng Cùng Kỳ (YoY)
                </h2>
              </div>
              <p class="text-xs text-slate-500 mt-1">
                Đang xem: <strong class="text-[#F26522]">${scopeLabel}</strong> • Các năm có dữ liệu hệ thống: <strong>${activeYears.join(', ')}</strong>
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2 text-xs">
              <div class="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 font-bold">
                <span class="w-2.5 h-2.5 rounded-sm bg-[#F26522] inline-block"></span>
                <span class="text-slate-500">Năm chính:</span>
                <select
                  onchange="SOChartModule.setComparisonYears(this.value, null)"
                  class="bg-transparent font-black text-[#F26522] focus:outline-none cursor-pointer"
                >
                  ${activeYears.map(y => `<option value="${y}" ${this.primaryYear === y ? 'selected' : ''} class="text-black">Năm ${y}</option>`).join('')}
                </select>

                <span class="text-slate-300 mx-1">vs</span>

                <span class="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block"></span>
                <span class="text-slate-500">Cùng kỳ:</span>
                <select
                  onchange="SOChartModule.setComparisonYears(null, this.value)"
                  class="bg-transparent font-black text-blue-600 focus:outline-none cursor-pointer"
                >
                  ${activeYears.map(y => `<option value="${y}" ${this.compareYear === y ? 'selected' : ''} class="text-black">Năm ${y}</option>`).join('')}
                </select>
              </div>

              <button
                type="button"
                onclick="SOChartModule.toggleFullscreen(true)"
                class="btn-3d-orange px-4 py-2 rounded-xl font-extrabold flex items-center gap-2 cursor-pointer"
                title="Phóng to biểu đồ toàn màn hình để trình bày với Đại lý"
              >
                <i class="fa-solid fa-expand"></i>
                <span>Phóng To Trình Bày Đại Lý</span>
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200/80 text-xs">
            <div>
              <label class="block text-[10px] font-extrabold uppercase text-slate-400 mb-1">1. Khu Vực (区域)</label>
              <select
                onchange="SOChartModule.setFilter('subRegionFilter', this.value)"
                class="w-full p-2 rounded-xl border border-slate-200 bg-white dark:bg-slate-900 font-bold text-orange-600 focus:outline-none focus:border-[#F26522] cursor-pointer"
              >
                <option value="ALL">-- Tất cả Khu vực (${subRegions.length}) --</option>
                ${subRegions.map(reg => `<option value="${reg}" ${this.subRegionFilter === reg ? 'selected' : ''}>${reg}</option>`).join('')}
              </select>
            </div>

            <div>
              <label class="block text-[10px] font-extrabold uppercase text-slate-400 mb-1">2. Giám Đốc Khu Vực</label>
              <select
                onchange="SOChartModule.setFilter('directorFilter', this.value)"
                class="w-full p-2 rounded-xl border border-slate-200 bg-white dark:bg-slate-900 font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#F26522] cursor-pointer"
              >
                <option value="ALL">-- Tất cả Giám đốc (${directors.length}) --</option>
                ${directors.map(dir => `<option value="${dir}" ${this.directorFilter === dir ? 'selected' : ''}>${dir}</option>`).join('')}
              </select>
            </div>

            <div>
              <label class="block text-[10px] font-extrabold uppercase text-slate-400 mb-1">3. Nhân Viên Sale</label>
              <select
                onchange="SOChartModule.setFilter('saleFilter', this.value)"
                class="w-full p-2 rounded-xl border border-slate-200 bg-white dark:bg-slate-900 font-bold text-blue-600 focus:outline-none focus:border-[#F26522] cursor-pointer"
              >
                <option value="ALL">-- Tất cả Sale (${sales.length}) --</option>
                ${sales.map(sl => {
                  const cnt = shopsByDirector.filter(x => x.sale === sl).length;
                  return `<option value="${sl}" ${this.saleFilter === sl ? 'selected' : ''}>${sl} (${cnt} shop)</option>`;
                }).join('')}
              </select>
            </div>

            <div>
              <label class="block text-[10px] font-extrabold uppercase text-slate-400 mb-1">
                4. Chọn Cửa Hàng (${shopsBySale.length} Shop)
              </label>
              <select
                onchange="SOChartModule.setFilter('shopFilter', this.value)"
                class="w-full p-2 rounded-xl border border-slate-200 bg-white dark:bg-slate-900 font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#F26522] cursor-pointer"
              >
                <option value="ALL">-- Tất cả Shop trong nhóm (${shopsBySale.length}) --</option>
                ${shopsBySale.map(sh => `
                  <option value="${sh.dvn}" ${String(this.shopFilter) === String(sh.dvn) ? 'selected' : ''}>
                    ${sh.dvn} - ${sh.name}
                  </option>
                `).join('')}
              </select>
            </div>

            <div class="relative">
              <div class="flex items-center justify-between mb-1">
                <label class="block text-[10px] font-extrabold uppercase text-slate-400">5. Tìm Nhanh DVN / Tên</label>
                ${hasActiveFilter ? `
                  <button
                    type="button"
                    onclick="SOChartModule.resetFilters()"
                    class="text-[10px] font-extrabold text-rose-600 hover:underline cursor-pointer"
                  >
                    Đặt lại lọc
                  </button>
                ` : ''}
              </div>
              <div class="relative">
                <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></i>
                <input
                  id="so-chart-search-input"
                  type="text"
                  value="${this.searchQuery}"
                  oninput="SOChartModule.setFilter('searchQuery', this.value)"
                  placeholder="Gõ mã DVN hoặc tên đại lý..."
                  class="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white dark:bg-slate-900 font-semibold focus:outline-none focus:border-[#F26522]"
                />
              </div>

              ${quickSearchSuggestions.length > 0 ? `
                <div class="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 rounded-xl shadow-2xl z-30 max-h-48 overflow-y-auto divide-y divide-slate-100">
                  ${quickSearchSuggestions.map(item => `
                    <button
                      type="button"
                      onclick="SOChartModule.selectQuickShop('${item.dvn}')"
                      class="w-full px-3 py-2 text-left hover:bg-orange-50 flex items-center justify-between gap-2 transition cursor-pointer"
                    >
                      <div class="truncate">
                        <span class="font-mono font-black text-blue-600">${item.dvn}</span>
                        <span class="font-bold text-slate-800 ml-1">${item.name}</span>
                      </div>
                      <span class="text-[10px] text-slate-400 shrink-0">${item.province}</span>
                    </button>
                  `).join('')}
                </div>
              ` : ''}
            </div>
          </div>
        </div>

        <!-- 2. 4 THẺ TỔNG HỢP SẢN LƯỢNG & TĂNG TRƯỞNG CÙNG KỲ (YoY) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="card-3d tilt-card p-4 border-t-4 border-t-[#F26522]">
            <div class="flex items-center justify-between text-[11px] font-extrabold uppercase text-slate-500">
              <span>TỔNG S.O NĂM ${this.primaryYear}</span>
              <span class="px-2 py-0.5 rounded bg-orange-100 text-[#F26522] font-mono text-[10px]">Cột Cam 3D</span>
            </div>
            <div class="my-1.5 text-2xl font-black font-mono text-[#F26522]">${totalPrimaryFullYear.toLocaleString()} xe</div>
            <div class="text-[11px] text-slate-500">
              Trung bình: <strong>${filteredShops.length > 0 ? (totalPrimaryFullYear / filteredShops.length).toFixed(1) : 0} xe/shop</strong> (${filteredShops.length} shop)
            </div>
          </div>

          <div class="card-3d tilt-card p-4 border-t-4 border-t-blue-600">
            <div class="flex items-center justify-between text-[11px] font-extrabold uppercase text-slate-500">
              <span>TỔNG S.O NĂM ${this.compareYear}</span>
              <span class="px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-mono text-[10px]">Cột Xanh 3D</span>
            </div>
            <div class="my-1.5 text-2xl font-black font-mono text-blue-600">${totalCompareFullYear.toLocaleString()} xe</div>
            <div class="text-[11px] text-slate-500">
              Cùng kỳ ${comparableMonthsCount} tháng có đối chiếu: <strong>${comparableCompareSum.toLocaleString()} xe</strong>
            </div>
          </div>

          <div class="card-3d tilt-card p-4 border-t-4 ${totalComparableDiff !== null && totalComparableDiff >= 0 ? 'border-t-emerald-500' : 'border-t-rose-500'}">
            <div class="flex items-center justify-between text-[11px] font-extrabold uppercase text-slate-500">
              <span>CHÊNH LỆCH XE CÙNG KỲ (${this.primaryYear} vs ${this.compareYear})</span>
              <i data-lucide="arrow-up-down" class="w-4 h-4 ${totalComparableDiff !== null && totalComparableDiff >= 0 ? 'text-emerald-600' : 'text-rose-600'}"></i>
            </div>
            <div class="my-1.5 text-2xl font-black font-mono ${totalComparableDiff === null ? 'text-slate-400' : totalComparableDiff >= 0 ? 'text-emerald-600' : 'text-rose-600'}">
              ${totalComparableDiff === null ? 'Chưa đủ DL' : `${totalComparableDiff >= 0 ? '+' : ''}${totalComparableDiff.toLocaleString()} xe`}
            </div>
            <div class="text-[11px] text-slate-500">
              Tính trên ${comparableMonthsCount} tháng có đủ dữ liệu cả 2 năm
            </div>
          </div>

          <div class="card-3d tilt-card p-4 border-t-4 ${totalComparableYoY !== null && Number(totalComparableYoY) >= 0 ? 'border-t-emerald-500' : 'border-t-rose-500'}">
            <div class="flex items-center justify-between text-[11px] font-extrabold uppercase text-slate-500">
              <span>TỶ LỆ TĂNG TRƯỞNG CÙNG KỲ (YoY)</span>
              <i data-lucide="trending-up" class="w-4 h-4 ${totalComparableYoY !== null && Number(totalComparableYoY) >= 0 ? 'text-emerald-600' : 'text-rose-600'}"></i>
            </div>
            <div class="my-1.5 text-2xl font-black font-mono ${totalComparableYoY === null ? 'text-slate-400' : Number(totalComparableYoY) >= 0 ? 'text-emerald-600' : 'text-rose-600'}">
              ${totalComparableYoY === null ? 'Chưa đủ DL' : `${Number(totalComparableYoY) >= 0 ? '+' : ''}${totalComparableYoY}%`}
            </div>
            <div class="text-[11px] text-slate-500">
              Lũy kế cùng kỳ: ${comparablePrimarySum.toLocaleString()} vs ${comparableCompareSum.toLocaleString()} xe
            </div>
          </div>
        </div>

        <!-- 3. BIỂU ĐỒ CỘT 3D VOLUMETRIC 2 MÀU SO SÁNH 12 THÁNG -->
        <div class="card-3d p-6 bg-white dark:bg-slate-900 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="font-extrabold text-sm sm:text-base uppercase tracking-wide text-slate-800 dark:text-white flex items-center gap-2">
                <i data-lucide="bar-chart-big" class="w-5 h-5 text-[#F26522]"></i>
                BIỂU ĐỒ 3D SO SÁNH S.O 12 THÁNG (NĂM ${this.primaryYear} VS NĂM ${this.compareYear}) — ĐƠN VỊ: XE
              </h3>
              <p class="text-[11px] text-slate-400">
                Mỗi tháng hiển thị 2 cột 3D riêng biệt: Cột Xanh (Năm ${this.compareYear}) & Cột Cam (Năm ${this.primaryYear}) kèm huy hiệu % YoY nổi rõ phía trên đường xu hướng
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-4 text-xs font-bold">
              <span class="flex items-center gap-1.5">
                <span class="w-3.5 h-3.5 rounded bg-blue-600 inline-block shadow-sm"></span>
                <span>S.O Năm ${this.compareYear}</span>
              </span>
              <span class="flex items-center gap-1.5">
                <span class="w-3.5 h-3.5 rounded bg-[#F26522] inline-block shadow-sm"></span>
                <span>S.O Năm ${this.primaryYear}</span>
              </span>
              <span class="flex items-center gap-1.5">
                <span class="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span>
                <span>Đường xu hướng ${this.primaryYear}</span>
              </span>
              <button
                type="button"
                onclick="SOChartModule.toggleFullscreen(true)"
                class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-extrabold flex items-center gap-1.5 transition cursor-pointer"
              >
                <i class="fa-solid fa-maximize text-[#F26522]"></i>
                <span>Phóng to</span>
              </button>
            </div>
          </div>

          <div class="w-full overflow-x-auto pt-1">
            ${this.render3DComparisonChartSVG(monthlyStats, this.primaryYear, this.compareYear, false)}
          </div>
        </div>

        <!-- 4. BẢNG SỐ LIỆU CHI TIẾT 12 THÁNG & TỔNG S.O TỪNG NĂM -->
        <div class="card-3d overflow-hidden bg-white dark:bg-slate-900">
          <div class="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="font-extrabold text-sm uppercase text-slate-900 dark:text-white flex items-center gap-2">
                <i class="fa-solid fa-table text-[#F26522]"></i>
                Bảng Số Liệu Chi Tiết 12 Tháng & Tổng S.O Các Năm (${activeYears.join(' - ')})
              </h3>
              <p class="text-[11px] text-slate-500">
                Hiển thị đầy đủ các năm có dữ liệu thực tế, chênh lệch số xe (+/-) và tỷ lệ % tăng trưởng cùng kỳ (YoY)
              </p>
            </div>
            <span class="px-3 py-1 rounded-lg bg-orange-50 text-[#F26522] text-xs font-extrabold">
              Phạm vi: ${scopeLabel}
            </span>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-right border-collapse text-xs">
              <thead>
                <tr class="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 uppercase font-extrabold border-b">
                  <th class="py-3.5 px-4 text-left sticky left-0 bg-slate-100 dark:bg-slate-800 z-10 min-w-[190px]">
                    Chỉ Tiêu / Năm Dữ Liệu
                  </th>
                  ${monthlyStats.map(m => `<th class="py-3.5 px-2.5 text-center font-mono">${m.monthLabel}</th>`).join('')}
                  <th class="py-3.5 px-4 text-right bg-orange-50 dark:bg-slate-700 text-[#F26522] font-black">
                    TỔNG NĂM
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                ${activeYears.map(y => {
                  const rowVals = yearlyMonthlyMatrix[y] || Array(12).fill(null);
                  const sumY = rowVals.reduce((acc, v) => acc + (v !== null ? v : 0), 0);
                  const hasAnyY = rowVals.some(v => v !== null);
                  const isPrimary = y === this.primaryYear;
                  const isCompare = y === this.compareYear;

                  return `
                    <tr class="${isPrimary ? 'bg-orange-50/40 dark:bg-orange-950/20 font-extrabold' : 'hover:bg-slate-50'}">
                      <td class="py-3 px-4 text-left font-sans font-extrabold sticky left-0 bg-white dark:bg-slate-900 z-10 flex items-center gap-2">
                        <span class="w-2.5 h-2.5 rounded-sm ${isPrimary ? 'bg-[#F26522]' : isCompare ? 'bg-blue-600' : 'bg-slate-400'}"></span>
                        <span class="text-slate-900 dark:text-white">Sản lượng S.O Năm ${y}</span>
                      </td>
                      ${rowVals.map(v => `
                        <td class="py-3 px-2.5 text-center ${v === null ? 'text-slate-300 font-normal' : isPrimary ? 'text-[#F26522] font-black' : isCompare ? 'text-blue-600 font-bold' : 'text-slate-700'}">
                          ${v === null ? '—' : v.toLocaleString()}
                        </td>
                      `).join('')}
                      <td class="py-3 px-4 text-right font-black text-sm bg-orange-50/50 dark:bg-slate-800 ${isPrimary ? 'text-[#F26522]' : 'text-slate-900 dark:text-white'}">
                        ${hasAnyY ? sumY.toLocaleString() + ' xe' : '—'}
                      </td>
                    </tr>
                  `;
                }).join('')}

                <tr class="bg-slate-50/90 dark:bg-slate-800/50 font-bold border-t-2 border-slate-200">
                  <td class="py-3 px-4 text-left font-sans font-extrabold text-slate-700 dark:text-slate-200 sticky left-0 bg-slate-50 dark:bg-slate-800 z-10">
                    Chênh lệch (${this.primaryYear} vs ${this.compareYear}) [Xe]
                  </td>
                  ${monthlyStats.map(m => `
                    <td class="py-3 px-2.5 text-center ${m.diffVal === null ? 'text-slate-300' : m.diffVal >= 0 ? 'text-emerald-600 font-extrabold' : 'text-rose-600 font-extrabold'}">
                      ${m.diffVal === null ? '—' : `${m.diffVal >= 0 ? '+' : ''}${m.diffVal.toLocaleString()}`}
                    </td>
                  `).join('')}
                  <td class="py-3 px-4 text-right font-black ${totalComparableDiff === null ? 'text-slate-400' : totalComparableDiff >= 0 ? 'text-emerald-600' : 'text-rose-600'}">
                    ${totalComparableDiff === null ? '—' : `${totalComparableDiff >= 0 ? '+' : ''}${totalComparableDiff.toLocaleString()} xe`}
                  </td>
                </tr>

                <tr class="bg-slate-50/90 dark:bg-slate-800/50 font-bold">
                  <td class="py-3 px-4 text-left font-sans font-extrabold text-slate-700 dark:text-slate-200 sticky left-0 bg-slate-50 dark:bg-slate-800 z-10">
                    Tăng trưởng YoY (${this.primaryYear} / ${this.compareYear}) [%]
                  </td>
                  ${monthlyStats.map(m => `
                    <td class="py-3 px-2.5 text-center">
                      ${m.yoyPct === null ? `<span class="text-slate-300">—</span>` : `
                        <span class="px-1.5 py-0.5 rounded text-[10px] font-black ${m.yoyPct >= 0 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}">
                          ${m.yoyPct >= 0 ? '+' : ''}${m.yoyPct}%
                        </span>
                      `}
                    </td>
                  `).join('')}
                  <td class="py-3 px-4 text-right font-black ${totalComparableYoY === null ? 'text-slate-400' : Number(totalComparableYoY) >= 0 ? 'text-emerald-600' : 'text-rose-600'}">
                    ${totalComparableYoY === null ? '—' : `${Number(totalComparableYoY) >= 0 ? '+' : ''}${totalComparableYoY}%`}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 5. KHỐI BIỂU ĐỒ TRÒN CƠ CẤU SẢN PHẨM CÓ MŨI TÊN CHỈ TÊN -->
        ${this.renderProductMixSection(filteredShops, scopeLabel)}
      </div>

      <!-- 6. MODAL PHÓNG TO TOÀN MÀN HÌNH ĐỂ GIÁM SÁT TRÌNH BÀY CHO ĐẠI LÝ -->
      ${this.isFullscreen ? `
        <div class="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
          <div class="card-3d w-full max-w-7xl bg-white dark:bg-slate-900 p-5 sm:p-7 rounded-3xl max-h-[95vh] overflow-y-auto space-y-5 border-2 border-[#F26522]/40 shadow-2xl">
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <div class="flex items-center gap-2">
                  <span class="px-3 py-1 rounded-lg bg-[#F26522] text-white text-xs font-black uppercase">
                    CHẾ ĐỘ TRÌNH CHIẾU ĐẠI LÝ
                  </span>
                  <h3 class="text-lg sm:text-xl font-black text-slate-900 dark:text-white uppercase">
                    ${scopeLabel}
                  </h3>
                </div>
                <p class="text-xs text-slate-500 mt-1">
                  So sánh trực tiếp sản lượng Sell-out 12 tháng giữa <strong>Năm ${this.primaryYear} (Cam 3D)</strong> và <strong>Năm ${this.compareYear} (Xanh 3D)</strong>
                </p>
              </div>

              <div class="flex items-center gap-3">
                <div class="hidden sm:flex items-center gap-3 text-xs font-extrabold mr-2">
                  <span class="px-3 py-1.5 rounded-xl bg-orange-50 text-[#F26522] border border-orange-200">
                    Năm ${this.primaryYear}: ${totalPrimaryFullYear.toLocaleString()} xe
                  </span>
                  <span class="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200">
                    Năm ${this.compareYear}: ${totalCompareFullYear.toLocaleString()} xe
                  </span>
                  ${totalComparableYoY !== null ? `
                    <span class="px-3 py-1.5 rounded-xl ${Number(totalComparableYoY) >= 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'} border">
                      YoY cùng kỳ: ${Number(totalComparableYoY) >= 0 ? '+' : ''}${totalComparableYoY}% (${totalComparableDiff >= 0 ? '+' : ''}${totalComparableDiff.toLocaleString()} xe)
                    </span>
                  ` : ''}
                </div>

                <button
                  type="button"
                  onclick="SOChartModule.toggleFullscreen(false)"
                  class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-rose-600 text-white text-xs font-extrabold flex items-center gap-2 transition cursor-pointer"
                >
                  <i class="fa-solid fa-compress"></i>
                  <span>Thu Nhỏ (Đóng)</span>
                </button>
              </div>
            </div>

            <div class="w-full overflow-x-auto py-2">
              ${this.render3DComparisonChartSVG(monthlyStats, this.primaryYear, this.compareYear, true)}
            </div>

            <div class="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center text-xs">
              ${monthlyStats.map(m => `
                <div class="p-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/70">
                  <div class="font-extrabold text-slate-700 dark:text-slate-200">${m.monthLabel}</div>
                  <div class="font-mono font-black text-[#F26522] text-sm mt-0.5">${m.primaryVal !== null ? m.primaryVal.toLocaleString() : '—'}</div>
                  <div class="font-mono text-[10px] text-blue-600 font-bold">CK: ${m.compareVal !== null ? m.compareVal.toLocaleString() : '—'}</div>
                  <div class="font-mono text-[10px] font-black mt-0.5 ${m.yoyPct === null ? 'text-slate-400' : m.yoyPct >= 0 ? 'text-emerald-600' : 'text-rose-600'}">
                    ${m.yoyPct === null ? '—' : `${m.yoyPct >= 0 ? '+' : ''}${m.yoyPct}%`}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      ` : ''}
    `;
  }
};

window.SOChartModule.initHook();
window.addEventListener('DOMContentLoaded', () => window.SOChartModule.ensureAppNavigationHook());