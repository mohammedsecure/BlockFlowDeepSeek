// بيانات التطبيق
const AppData = {
    // البيانات الحالية
    currentData: {
        cementBags: 500,
        lastQuarry: '2023-10-15',
        lastStone: '2023-10-10',
        dieselHours: 120,
        oilHours: 85,
        blocks4in: 1250,
        blocks6in: 800,
        blocks8in: 600
    },
    
    // بيانات الأيام
    daysData: {},
    
    // إعدادات
    settings: {
        palletSizes: {
            '4in': 14,
            '6in': 10,
            '8in': 8
        },
        weekStartsOn: 1, // الاثنين
        autoSaveInterval: 60 * 60 * 1000, // كل ساعة
        notificationTime: '21:00' // 9:00 مساءً
    },
    
    // حالة التطبيق
    state: {
        currentPage: 'control-panel',
        currentDate: new Date(),
        selectedDate: new Date(),
        editMode: false,
        currentBlockSize: '4in',
        currentBlockType: 'good',
        currentSum: 0,
        lastSum: 0,
        sumHistory: [],
        notificationShown: false
    }
};

// تهيئة التطبيق
function initApp() {
    // تهيئة التواريخ
    updateDateDisplay();
    setupDatePicker();
    
    // تحميل البيانات من التخزين المحلي
    loadData();
    
    // إعداد المستمعين للأحداث
    setupEventListeners();
    
    // إعداد شريط التبويبات حسب الجهاز
    setupNavigation();
    
    // تحديث عرض البيانات
    updateControlPanel();
    updateEndDayForm();
    
    // بدء الحفظ التلقائي
    startAutoSave();
    
    // التحقق من الإشعارات
    checkNotifications();
    
    // تحديث حالة زر النفاذية
    updateInstallButton();
}

// تحديث عرض التاريخ
function updateDateDisplay() {
    const today = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const dateStr = today.toLocaleDateString('ar-SA', options);
    const dayStr = today.toLocaleDateString('ar-SA', { weekday: 'long' });
    
    document.getElementById('current-date').textContent = dateStr;
    document.getElementById('current-day').textContent = dayStr;
    
    // تعيين تاريخ اليوم في نموذج إنهاء اليوم
    const dateInput = document.getElementById('day-date');
    const todayISO = today.toISOString().split('T')[0];
    dateInput.value = todayISO;
    AppState.selectedDate = today;
}

// إعداد منتقي التاريخ
function setupDatePicker() {
    const dateInput = document.getElementById('day-date');
    const prevBtn = document.getElementById('prev-day-btn');
    const nextBtn = document.getElementById('next-day-btn');
    const editBtn = document.getElementById('edit-day-btn');
    
    dateInput.addEventListener('change', function() {
        const selectedDate = new Date(this.value);
        AppState.selectedDate = selectedDate;
        updateEndDayForm();
    });
    
    prevBtn.addEventListener('click', function() {
        const current = new Date(AppState.selectedDate);
        current.setDate(current.getDate() - 1);
        AppState.selectedDate = current;
        dateInput.value = current.toISOString().split('T')[0];
        updateEndDayForm();
    });
    
    nextBtn.addEventListener('click', function() {
        const current = new Date(AppState.selectedDate);
        current.setDate(current.getDate() + 1);
        AppState.selectedDate = current;
        dateInput.value = current.toISOString().split('T')[0];
        updateEndDayForm();
    });
    
    editBtn.addEventListener('click', function() {
        AppState.editMode = true;
        updateEndDayForm();
    });
}

// إعداد مستمعي الأحداث
function setupEventListeners() {
    // التنقل بين الصفحات
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const page = this.dataset.page;
            switchPage(page);
        });
    });
    
    // إنهاء اليوم - تحقق من الصناديق
    document.getElementById('buy-cement-check').addEventListener('change', function() {
        document.getElementById('cement-bought-container').classList.toggle('hidden', !this.checked);
    });
    
    document.getElementById('buy-diesel-check').addEventListener('change', function() {
        document.getElementById('diesel-container').classList.toggle('hidden', !this.checked);
    });
    
    // اختيار حجم البلوك
    document.querySelectorAll('.size-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            AppState.currentBlockSize = this.dataset.size;
            updatePalletInfo();
        });
    });
    
    // تحديث معلومات الطبلية
    function updatePalletInfo() {
        const size = AppState.currentBlockSize;
        const palletSize = AppData.settings.palletSizes[size];
        document.getElementById('pallet-size-info').textContent = `سعة الطبلية: ${palletSize} بلوك`;
    }
    
    // أدوات الجمع
    document.getElementById('add-sum-btn').addEventListener('click', addToSum);
    document.getElementById('sum-input').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') addToSum();
    });
    
    document.getElementById('end-sum-btn').addEventListener('click', endSum);
    document.getElementById('undo-sum-btn').addEventListener('click', function() {
        showConfirmDialog('هل أنت متأكد من التراجع عن آخر عملية جمع؟', undoSum);
    });
    
    document.getElementById('restart-sum-btn').addEventListener('click', function() {
        showConfirmDialog('هل أنت متأكد من إعادة البدء من الصفر؟', restartSum);
    });
    
    // إنهاء اليوم
    document.getElementById('end-day-btn').addEventListener('click', showEndDayConfirmation);
    document.getElementById('confirm-end-day').addEventListener('click', saveDayData);
    
    // حفظ التعديل
    document.getElementById('save-edit-btn').addEventListener('click', saveEditedDay);
    document.getElementById('cancel-edit-btn').addEventListener('click', cancelEdit);
    
    // التصدير
    document.querySelectorAll('.export-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const type = this.dataset.type;
            handleExport(type);
        });
    });
    
    // الطباعة
    document.getElementById('print-btn').addEventListener('click', showPrintPreview);
    document.getElementById('print-now-btn').addEventListener('click', printTable);
    document.getElementById('export-print-btn').addEventListener('click', exportToPDF);
    
    // الاستيراد
    document.getElementById('import-btn').addEventListener('click', importData);
    
    // الإشعارات
    document.getElementById('notification-btn').addEventListener('click', showNotification);
    document.getElementById('goto-end-day').addEventListener('click', function() {
        switchPage('end-day');
        hideModal('notification-modal');
    });
    
    // إغلاق النوافذ المنبثقة
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', function() {
            const modal = this.closest('.modal');
            hideModal(modal.id);
        });
    });
    
    // تحديث الحساب عند تغيير القيم
    document.getElementById('pallets-count').addEventListener('input', calculateBlocks);
    document.getElementById('sum-input').addEventListener('input', calculateBlocks);
    document.querySelectorAll('input[name="block-type"]').forEach(radio => {
        radio.addEventListener('change', function() {
            AppState.currentBlockType = this.value;
            calculateBlocks();
        });
    });
    
    // تحديث لون عداد الزيت
    updateOilCounterColor();
}

// إعداد التنقل حسب الجهاز
function setupNavigation() {
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    if (isMobile) {
        document.getElementById('bottom-nav').style.display = 'flex';
        document.getElementById('side-nav').style.display = 'none';
    } else {
        document.getElementById('bottom-nav').style.display = 'none';
        document.getElementById('side-nav').style.display = 'flex';
    }
}

// تبديل الصفحات
function switchPage(pageId) {
    // تحديث حالة الأزرار
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.page === pageId);
    });
    
    // إخفاء جميع الصفحات وإظهار الصفحة المطلوبة
    document.querySelectorAll('.page').forEach(page => {
        page.classList.toggle('active', page.id === pageId);
    });
    
    AppState.currentPage = pageId;
    
    // إذا كانت صفحة إنهاء اليوم، تحديث النموذج
    if (pageId === 'end-day') {
        updateEndDayForm();
    }
}

// تحديث لوحة التحكم
function updateControlPanel() {
    document.getElementById('cement-bags').textContent = AppData.currentData.cementBags;
    document.getElementById('last-quarry').textContent = formatDate(AppData.currentData.lastQuarry);
    document.getElementById('last-stone').textContent = formatDate(AppData.currentData.lastStone);
    document.getElementById('diesel-hours').textContent = AppData.currentData.dieselHours;
    document.getElementById('oil-hours').textContent = AppData.currentData.oilHours;
    
    // تحديث إحصاءات البلوك
    document.getElementById('blocks-4in').textContent = AppData.currentData.blocks4in;
    document.getElementById('blocks-6in').textContent = AppData.currentData.blocks6in;
    document.getElementById('blocks-8in').textContent = AppData.currentData.blocks8in;
    
    // تحديث لون عداد الزيت
    updateOilCounterColor();
}

// تحديث لون عداد الزيت
function updateOilCounterColor() {
    const oilHours = AppData.currentData.oilHours;
    const oilElement = document.getElementById('oil-hours');
    
    // إعادة تعيين اللون
    oilElement.style.color = '';
    
    if (oilHours >= 200) {
        oilElement.style.color = '#e74c3c'; // أحمر
    } else if (oilHours >= 150) {
        oilElement.style.color = '#e67e22'; // برتقالي
    } else if (oilHours >= 100) {
        oilElement.style.color = '#f1c40f'; // أصفر
    } else if (oilHours >= 50) {
        oilElement.style.color = '#2ecc71'; // أخضر فاتح
    } else {
        oilElement.style.color = '#27ae60'; // أخضر
    }
}

// تحديث نموذج إنهاء اليوم
function updateEndDayForm() {
    const dateStr = AppState.selectedDate.toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];
    const isToday = dateStr === today;
    const isFuture = AppState.selectedDate > new Date();
    const isPast = AppState.selectedDate < new Date() && !isToday;
    
    // إظهار/إخفاء أزرار التعديل
    const editBtn = document.getElementById('edit-day-btn');
    const endDayBtn = document.getElementById('end-day-btn');
    const saveEditBtn = document.getElementById('save-edit-btn');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    
    if (isFuture) {
        editBtn.classList.add('hidden');
        endDayBtn.classList.add('hidden');
        saveEditBtn.classList.add('hidden');
        cancelEditBtn.classList.add('hidden');
        clearForm();
    } else if (isPast || (isToday && AppState.editMode)) {
        editBtn.classList.remove('hidden');
        
        if (AppState.editMode) {
            endDayBtn.classList.add('hidden');
            saveEditBtn.classList.remove('hidden');
            cancelEditBtn.classList.remove('hidden');
            document.getElementById('edit-date').textContent = formatDate(dateStr);
            loadDayData(dateStr);
        } else {
            endDayBtn.classList.add('hidden');
            saveEditBtn.classList.add('hidden');
            cancelEditBtn.classList.add('hidden');
            loadDayData(dateStr, false);
        }
    } else {
        editBtn.classList.add('hidden');
        endDayBtn.classList.remove('hidden');
        saveEditBtn.classList.add('hidden');
        cancelEditBtn.classList.add('hidden');
        clearForm();
    }
    
    // تعطيل الحقول في وضع العرض
    const formInputs = document.querySelectorAll('#end-day input, #end-day select, #end-day button:not(.nav-btn)');
    const isViewMode = isPast && !AppState.editMode;
    
    formInputs.forEach(input => {
        if (input.type !== 'radio' && input.type !== 'checkbox') {
            input.disabled = isViewMode;
        }
    });
}

// مسح النموذج
function clearForm() {
    document.getElementById('quarry-tracks').value = '';
    document.getElementById('stone-tracks').value = '';
    document.getElementById('cement-used').value = '';
    document.getElementById('buy-cement-check').checked = false;
    document.getElementById('cement-bought').value = '';
    document.getElementById('cement-bought-container').classList.add('hidden');
    document.getElementById('genset-hours').value = '';
    document.getElementById('buy-diesel-check').checked = false;
    document.getElementById('diesel-liters').value = '';
    document.getElementById('new-genset-hours').value = '';
    document.getElementById('diesel-container').classList.add('hidden');
    document.getElementById('new-oil-check').checked = false;
    document.getElementById('pallets-count').value = '';
    document.getElementById('sum-input').value = '';
    document.getElementById('good-blocks').checked = true;
    
    AppState.currentSum = 0;
    AppState.lastSum = 0;
    AppState.sumHistory = [];
    updateSumDisplay();
    calculateBlocks();
}

// تحميل بيانات يوم معين
function loadDayData(dateStr, forEdit = true) {
    const dayData = AppData.daysData[dateStr];
    
    if (dayData) {
        // تعبئة النموذج بالبيانات
        document.getElementById('quarry-tracks').value = dayData.quarryTracks || '';
        document.getElementById('stone-tracks').value = dayData.stoneTracks || '';
        document.getElementById('cement-used').value = dayData.cementUsed || '';
        
        if (dayData.cementBought) {
            document.getElementById('buy-cement-check').checked = true;
            document.getElementById('cement-bought').value = dayData.cementBought;
            document.getElementById('cement-bought-container').classList.remove('hidden');
        }
        
        document.getElementById('genset-hours').value = dayData.gensetHours || '';
        
        if (dayData.dieselLiters) {
            document.getElementById('buy-diesel-check').checked = true;
            document.getElementById('diesel-liters').value = dayData.dieselLiters;
            document.getElementById('new-genset-hours').value = dayData.newGensetHours || '';
            document.getElementById('diesel-container').classList.remove('hidden');
        }
        
        document.getElementById('new-oil-check').checked = dayData.newOil || false;
        
        // بيانات البلوك
        if (dayData.blockSize) {
            AppState.currentBlockSize = dayData.blockSize;
            document.querySelectorAll('.size-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.size === dayData.blockSize);
            });
            updatePalletInfo();
        }
        
        document.getElementById('pallets-count').value = dayData.palletsCount || '';
        
        if (dayData.blockType) {
            AppState.currentBlockType = dayData.blockType;
            document.getElementById('good-blocks').checked = dayData.blockType === 'good';
            document.getElementById('bad-blocks').checked = dayData.blockType === 'bad';
        }
        
        AppState.currentSum = dayData.sumValue || 0;
        AppState.lastSum = dayData.lastSum || 0;
        updateSumDisplay();
        calculateBlocks();
    } else {
        clearForm();
    }
}

// إضافة إلى المجموع
function addToSum() {
    const input = document.getElementById('sum-input');
    const value = parseFloat(input.value) || 0;
    
    if (value > 0) {
        AppState.sumHistory.push(AppState.currentSum);
        AppState.currentSum += value;
        input.value = '';
        updateSumDisplay();
        calculateBlocks();
        showToast(`تمت إضافة ${value} إلى المجموع`);
    }
}

// إنهاء الجمع
function endSum() {
    const input = document.getElementById('sum-input');
    const value = parseFloat(input.value) || 0;
    
    if (value > 0) {
        AppState.sumHistory.push(AppState.currentSum);
        AppState.currentSum += value;
        input.value = '';
        updateSumDisplay();
        calculateBlocks();
        showToast('تم إنهاء عملية الجمع');
    }
}

// التراجع عن آخر عملية جمع
function undoSum() {
    if (AppState.sumHistory.length > 0) {
        AppState.currentSum = AppState.sumHistory.pop();
        updateSumDisplay();
        calculateBlocks();
        showToast('تم التراجع عن آخر عملية جمع');
    }
}

// إعادة البدء من الصفر
function restartSum() {
    AppState.sumHistory = [];
    AppState.currentSum = 0;
    AppState.lastSum = 0;
    updateSumDisplay();
    calculateBlocks();
    showToast('تم إعادة البدء من الصفر');
}

// تحديث عرض المجموع
function updateSumDisplay() {
    document.getElementById('current-sum').textContent = AppState.currentSum;
    document.getElementById('last-sum-value').textContent = AppState.lastSum;
}

// حساب البلوكات
function calculateBlocks() {
    const palletsCount = parseInt(document.getElementById('pallets-count').value) || 0;
    const blockSize = AppState.currentBlockSize;
    const blockType = AppState.currentBlockType;
    const sumValue = AppState.currentSum;
    
    const palletSize = AppData.settings.palletSizes[blockSize];
    const totalBlocks = palletsCount * palletSize;
    
    let goodBlocks, badBlocks;
    
    if (blockType === 'good') {
        goodBlocks = sumValue;
        badBlocks = totalBlocks - goodBlocks;
    } else {
        badBlocks = sumValue;
        goodBlocks = totalBlocks - badBlocks;
    }
    
    // التأكد من أن القيم غير سالبة
    goodBlocks = Math.max(0, goodBlocks);
    badBlocks = Math.max(0, badBlocks);
    
    document.getElementById('good-blocks-result').textContent = goodBlocks;
    document.getElementById('bad-blocks-result').textContent = badBlocks;
    document.getElementById('total-blocks-result').textContent = totalBlocks;
}

// عرض تأكيد إنهاء اليوم
function showEndDayConfirmation() {
    // جمع البيانات للمراجعة
    const reviewData = [];
    
    const quarryTracks = document.getElementById('quarry-tracks').value;
    if (quarryTracks) reviewData.push(`شاحنات رمل: ${quarryTracks}`);
    
    const stoneTracks = document.getElementById('stone-tracks').value;
    if (stoneTracks) reviewData.push(`شاحنات أحجار: ${stoneTracks}`);
    
    const cementUsed = document.getElementById('cement-used').value;
    if (cementUsed) reviewData.push(`أكياس إسمنت مستخدمة: ${cementUsed}`);
    
    if (document.getElementById('buy-cement-check').checked) {
        const cementBought = document.getElementById('cement-bought').value;
        if (cementBought) reviewData.push(`أكياس إسمنت مشتراة: ${cementBought}`);
    }
    
    const gensetHours = document.getElementById('genset-hours').value;
    if (gensetHours) reviewData.push(`ساعات تشغيل المولدة: ${gensetHours}`);
    
    if (document.getElementById('buy-diesel-check').checked) {
        const dieselLiters = document.getElementById('diesel-liters').value;
        if (dieselLiters) reviewData.push(`مازوت مضاف: ${dieselLiters} لتر`);
        
        const newGensetHours = document.getElementById('new-genset-hours').value;
        if (newGensetHours) reviewData.push(`ساعات بعد التعبئة: ${newGensetHours}`);
    }
    
    if (document.getElementById('new-oil-check').checked) {
        reviewData.push(`تبديل زيت جديد للمولدة`);
    }
    
    const goodBlocks = document.getElementById('good-blocks-result').textContent;
    const badBlocks = document.getElementById('bad-blocks-result').textContent;
    const totalBlocks = document.getElementById('total-blocks-result').textContent;
    
    reviewData.push(`البلوك الجيد: ${goodBlocks}`);
    reviewData.push(`البلوك التالف: ${badBlocks}`);
    reviewData.push(`إجمالي البلوك: ${totalBlocks}`);
    
    // عرض البيانات للمراجعة
    const reviewContainer = document.getElementById('review-data');
    reviewContainer.innerHTML = reviewData.map(item => `<p>${item}</p>`).join('');
    
    showModal('confirm-end-day-modal');
}

// حفظ بيانات اليوم
function saveDayData() {
    const dateStr = AppState.selectedDate.toISOString().split('T')[0];
    const dayData = {};
    
    // جمع البيانات من النموذج
    dayData.quarryTracks = parseInt(document.getElementById('quarry-tracks').value) || 0;
    dayData.stoneTracks = parseInt(document.getElementById('stone-tracks').value) || 0;
    dayData.cementUsed = parseInt(document.getElementById('cement-used').value) || 0;
    
    if (document.getElementById('buy-cement-check').checked) {
        dayData.cementBought = parseInt(document.getElementById('cement-bought').value) || 0;
    }
    
    dayData.gensetHours = parseFloat(document.getElementById('genset-hours').value) || 0;
    
    if (document.getElementById('buy-diesel-check').checked) {
        dayData.dieselLiters = parseInt(document.getElementById('diesel-liters').value) || 0;
        dayData.newGensetHours = parseFloat(document.getElementById('new-genset-hours').value) || 0;
    }
    
    dayData.newOil = document.getElementById('new-oil-check').checked;
    
    // بيانات البلوك
    dayData.blockSize = AppState.currentBlockSize;
    dayData.palletsCount = parseInt(document.getElementById('pallets-count').value) || 0;
    dayData.blockType = AppState.currentBlockType;
    dayData.sumValue = AppState.currentSum;
    dayData.lastSum = AppState.lastSum;
    
    // حساب البلوك النهائي
    const palletSize = AppData.settings.palletSizes[dayData.blockSize];
    const totalBlocks = dayData.palletsCount * palletSize;
    
    if (dayData.blockType === 'good') {
        dayData.goodBlocks = dayData.sumValue;
        dayData.badBlocks = totalBlocks - dayData.goodBlocks;
    } else {
        dayData.badBlocks = dayData.sumValue;
        dayData.goodBlocks = totalBlocks - dayData.badBlocks;
    }
    
    // التأكد من أن القيم غير سالبة
    dayData.goodBlocks = Math.max(0, dayData.goodBlocks);
    dayData.badBlocks = Math.max(0, dayData.badBlocks);
    
    // حفظ البيانات
    AppData.daysData[dateStr] = dayData;
    
    // تحديث البيانات الحالية
    updateCurrentData(dayData);
    
    // حفظ في التخزين المحلي
    saveData();
    
    // إغلاق النافذة وإعادة تعيين النموذج
    hideModal('confirm-end-day-modal');
    showToast('تم حفظ بيانات اليوم بنجاح');
    
    // الانتقال إلى لوحة التحكم
    switchPage('control-panel');
}

// حفظ التعديل
function saveEditedDay() {
    saveDayData();
    AppState.editMode = false;
    updateEndDayForm();
}

// إلغاء التعديل
function cancelEdit() {
    AppState.editMode = false;
    updateEndDayForm();
}

// تحديث البيانات الحالية
function updateCurrentData(dayData) {
    // تحديث أكياس الإسمنت
    if (dayData.cementUsed) {
        AppData.currentData.cementBags -= dayData.cementUsed;
    }
    
    if (dayData.cementBought) {
        AppData.currentData.cementBags += dayData.cementBought;
    }
    
    // تحديث تواريخ آخر شراء
    const dateStr = AppState.selectedDate.toISOString().split('T')[0];
    
    if (dayData.quarryTracks > 0) {
        AppData.currentData.lastQuarry = dateStr;
    }
    
    if (dayData.stoneTracks > 0) {
        AppData.currentData.lastStone = dateStr;
    }
    
    // تحديث ساعات المولدة
    if (dayData.gensetHours) {
        AppData.currentData.dieselHours += dayData.gensetHours;
        AppData.currentData.oilHours += dayData.gensetHours;
    }
    
    if (dayData.newGensetHours) {
        AppData.currentData.dieselHours = dayData.newGensetHours;
    }
    
    if (dayData.newOil) {
        AppData.currentData.oilHours = 0;
    }
    
    // تحديث إحصاءات البلوك
    const blockSize = dayData.blockSize;
    const goodBlocks = dayData.goodBlocks || 0;
    
    if (blockSize === '4in') {
        AppData.currentData.blocks4in += goodBlocks;
    } else if (blockSize === '6in') {
        AppData.currentData.blocks6in += goodBlocks;
    } else if (blockSize === '8in') {
        AppData.currentData.blocks8in += goodBlocks;
    }
    
    // تحديث لوحة التحكم
    updateControlPanel();
}

// التصدير
function handleExport(type) {
    let startDate, endDate;
    const today = new Date();
    
    if (type === 'day') {
        startDate = new Date(AppState.selectedDate);
        endDate = new Date(AppState.selectedDate);
    } else if (type === 'week') {
        // الأسبوع يبدأ يوم الاثنين
        startDate = getWeekStartDate(today);
        endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + 6);
    } else if (type === 'month') {
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
        endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    } else if (type === 'custom') {
        showModal('custom-export-modal');
        return;
    }
    
    exportData(startDate, endDate);
}

// تصدير البيانات
function exportData(startDate, endDate) {
    const format = document.querySelector('input[name="export-format"]:checked').value;
    const data = getDataForExport(startDate, endDate);
    
    let blob, filename;
    
    if (format === 'json') {
        const jsonStr = JSON.stringify(data, null, 2);
        blob = new Blob([jsonStr], { type: 'application/json' });
        filename = `BlockFlow_${formatDate(startDate, 'dd-MM-yyyy')}_to_${formatDate(endDate, 'dd-MM-yyyy')}.json`;
    } else {
        // CSV
        const csvStr = convertToCSV(data);
        blob = new Blob([csvStr], { type: 'text/csv' });
        filename = `BlockFlow_${formatDate(startDate, 'dd-MM-yyyy')}_to_${formatDate(endDate, 'dd-MM-yyyy')}.csv`;
    }
    
    // تنزيل الملف
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast(`تم تصدير البيانات إلى ${filename}`);
}

// تحويل إلى CSV
function convertToCSV(data) {
    const headers = ['التاريخ', 'أكياس الإسمنت المتبقية', 'أكياس مستخدمة', 'شاحنات أحجار', 'شاحنات رمل', 'مازوت (لتر)', 'ساعات المولدة', 'حجم البلوك', 'كمية البلوك'];
    
    const rows = data.map(day => [
        formatDate(day.date, 'dd/MM/yyyy'),
        day.cementRemain || 0,
        day.cementUsed || 0,
        day.stoneTracks || 0,
        day.quarryTracks || 0,
        day.dieselLiters || 0,
        day.gensetHours || 0,
        day.blockSize || '',
        day.goodBlocks || 0
    ]);
    
    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
    ].join('\n');
    
    return csvContent;
}

// الحصول على بيانات للتصدير
function getDataForExport(startDate, endDate) {
    const result = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
        const dateStr = currentDate.toISOString().split('T')[0];
        const dayData = AppData.daysData[dateStr];
        
        if (dayData) {
            result.push({
                date: dateStr,
                ...dayData
            });
        }
        
        currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return result;
}

// الاستيراد
function importData() {
    const fileInput = document.getElementById('import-file');
    const files = fileInput.files;
    
    if (files.length === 0) {
        showToast('يرجى اختيار ملف للاستيراد');
        return;
    }
    
    let filesProcessed = 0;
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const reader = new FileReader();
        
        reader.onload = function(e) {
            try {
                const content = e.target.result;
                let importedData;
                
                if (file.name.endsWith('.json')) {
                    importedData = JSON.parse(content);
                } else if (file.name.endsWith('.csv')) {
                    importedData = parseCSV(content);
                } else {
                    throw new Error('صيغة الملف غير مدعومة');
                }
                
                // دمج البيانات
                mergeImportedData(importedData);
                filesProcessed++;
                
                if (filesProcessed === files.length) {
                    showToast(`تم استيراد ${filesProcessed} ملف بنجاح`);
                    fileInput.value = '';
                    updateControlPanel();
                }
            } catch (error) {
                showToast(`خطأ في استيراد الملف ${file.name}: ${error.message}`);
            }
        };
        
        reader.readAsText(file);
    }
}

// تحليل CSV
function parseCSV(csvText) {
    const lines = csvText.split('\n');
    const headers = lines[0].split(',');
    const result = [];
    
    for (let i = 1; i < lines.length; i++) {
        if (lines[i].trim() === '') continue;
        
        const values = lines[i].split(',');
        const item = {};
        
        for (let j = 0; j < headers.length; j++) {
            item[headers[j]] = values[j] || '';
        }
        
        result.push(item);
    }
    
    return result;
}

// دمج البيانات المستوردة
function mergeImportedData(importedData) {
    importedData.forEach(item => {
        const dateStr = item.date;
        const existingData = AppData.daysData[dateStr];
        
        if (!existingData) {
            // لا توجد بيانات موجودة، احفظ الجديدة
            AppData.daysData[dateStr] = item;
        } else if (isDataEmpty(item) && !isDataEmpty(existingData)) {
            // البيانات الجديدة فارغة والموجودة ليست فارغة، احتفظ بالموجودة
            return;
        } else if (!isDataEmpty(item) && isDataEmpty(existingData)) {
            // البيانات الجديدة غير فارغة والموجودة فارغة، احفظ الجديدة
            AppData.daysData[dateStr] = item;
        } else if (JSON.stringify(item) !== JSON.stringify(existingData)) {
            // تضارب في البيانات، عرض للمستخدم
            showConflictDialog(dateStr, existingData, item);
        }
    });
    
    saveData();
}

// التحقق مما إذا كانت البيانات فارغة
function isDataEmpty(data) {
    const values = Object.values(data).filter(val => 
        val !== undefined && val !== null && val !== '' && val !== 0
    );
    return values.length === 0;
}

// عرض نافذة تضارب البيانات
function showConflictDialog(dateStr, existingData, newData) {
    document.getElementById('conflict-date').textContent = formatDate(dateStr);
    document.getElementById('existing-data').innerHTML = formatDataForDisplay(existingData);
    document.getElementById('new-data').innerHTML = formatDataForDisplay(newData);
    
    const modal = document.getElementById('import-conflict-modal');
    modal.classList.add('active');
    
    // إعداد مستمعي الأحداث
    document.getElementById('keep-existing').onclick = function() {
        // الاحتفاظ بالبيانات الموجودة (لا تفعل شيئا)
        hideModal('import-conflict-modal');
    };
    
    document.getElementById('keep-new').onclick = function() {
        // الاحتفاظ بالبيانات الجديدة
        AppData.daysData[dateStr] = newData;
        hideModal('import-conflict-modal');
        saveData();
    };
    
    document.getElementById('skip-conflict').onclick = function() {
        // تخطي هذا اليوم (لا تحفظ أي شيء)
        hideModal('import-conflict-modal');
    };
}

// تنسيق البيانات للعرض
function formatDataForDisplay(data) {
    const items = [];
    
    if (data.quarryTracks) items.push(`شاحنات رمل: ${data.quarryTracks}`);
    if (data.stoneTracks) items.push(`شاحنات أحجار: ${data.stoneTracks}`);
    if (data.cementUsed) items.push(`إسمنت مستخدم: ${data.cementUsed}`);
    if (data.cementBought) items.push(`إسمنت مشترى: ${data.cementBought}`);
    if (data.gensetHours) items.push(`ساعات المولدة: ${data.gensetHours}`);
    if (data.dieselLiters) items.push(`مازوت: ${data.dieselLiters} لتر`);
    if (data.goodBlocks) items.push(`بلوك جيد: ${data.goodBlocks}`);
    if (data.badBlocks) items.push(`بلوك تالف: ${data.badBlocks}`);
    
    return items.map(item => `<p>${item}</p>`).join('');
}

// عرض معاينة الطباعة
function showPrintPreview() {
    const monthOption = document.getElementById('print-month').value;
    let startDate, endDate;
    const today = new Date();
    
    if (monthOption === 'current') {
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
        endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    } else if (monthOption === 'previous') {
        startDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        endDate = new Date(today.getFullYear(), today.getMonth(), 0);
    } else {
        // شهر مخصص
        startDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        endDate = new Date(today.getFullYear(), today.getMonth(), 0);
    }
    
    const tableData = getDataForPrint(startDate, endDate);
    renderPrintTable(tableData);
    showModal('print-modal');
}

// الحصول على بيانات للطباعة
function getDataForPrint(startDate, endDate) {
    const result = [];
    const currentDate = new Date(startDate);
    let total4in = 0, total6in = 0, total8in = 0;
    let totalDiesel = 0, totalHours = 0;
    let totalCementLoaded = 0, totalCementUsed = 0;
    let totalStone = 0, totalQuarry = 0;
    
    while (currentDate <= endDate) {
        const dateStr = currentDate.toISOString().split('T')[0];
        const dayData = AppData.daysData[dateStr] || {};
        
        // حساب الإجماليات
        if (dayData.cementBought) totalCementLoaded += dayData.cementBought;
        if (dayData.cementUsed) totalCementUsed += dayData.cementUsed;
        if (dayData.stoneTracks) totalStone += dayData.stoneTracks;
        if (dayData.quarryTracks) totalQuarry += dayData.quarryTracks;
        if (dayData.dieselLiters) totalDiesel += dayData.dieselLiters;
        if (dayData.gensetHours) totalHours += dayData.gensetHours;
        
        if (dayData.blockSize === '4in' && dayData.goodBlocks) total4in += dayData.goodBlocks;
        if (dayData.blockSize === '6in' && dayData.goodBlocks) total6in += dayData.goodBlocks;
        if (dayData.blockSize === '8in' && dayData.goodBlocks) total8in += dayData.goodBlocks;
        
        // إضافة بيانات اليوم
        result.push({
            date: formatDate(dateStr, 'dd/MM/yyyy'),
            cementRemain: calculateCementRemain(dateStr),
            cementUsed: dayData.cementUsed || 0,
            stoneBuy: dayData.stoneTracks || 0,
            quarryBuy: dayData.quarryTracks || 0,
            diesel: dayData.dieselLiters ? `جديد ${dayData.dieselLiters} لتر` : (dayData.gensetHours ? `${dayData.gensetHours} ساعة` : ''),
            dailyHours: dayData.newGensetHours || dayData.gensetHours || 0,
            blockInfo: dayData.blockSize ? `${dayData.blockSize}/${dayData.goodBlocks || 0}` : ''
        });
        
        currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return {
        days: result,
        totals: {
            total4in,
            total6in,
            total8in,
            totalDiesel,
            totalHours,
            totalCementLoaded,
            totalCementUsed,
            cementRemain: AppData.currentData.cementBags,
            totalStone,
            totalQuarry,
            lastOilChange: getLastOilChangeDate()
        }
    };
}

// حساب الإسمنت المتبقي ليوم معين
function calculateCementRemain(dateStr) {
    // هذا تبسيط، في التطبيق الحقيقي يجب تتبع الإسمنت يومًا بيوم
    return AppData.currentData.cementBags;
}

// الحصول على تاريخ آخر تبديل زيت
function getLastOilChangeDate() {
    // هذا تبسيط، في التطبيق الحقيقي يجب تتبع تاريخ آخر تبديل زيت
    for (const dateStr in AppData.daysData) {
        if (AppData.daysData[dateStr].newOil) {
            return formatDate(dateStr, 'dd/MM/yyyy');
        }
    }
    return '--/--/----';
}

// عرض جدول الطباعة
function renderPrintTable(data) {
    const table = document.getElementById('print-table');
    table.innerHTML = '';
    
    // رأس الجدول
    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    
    const headers = ['التاريخ', 'الإسمنت', 'الأحجار', 'الرمل', 'المازوت', 'ساعات المولدة', 'البلوك'];
    const subHeaders = ['', 'متبقي | مستخدم', 'شراء', 'شراء', 'شراء & ساعات', 'ساعات يومية', 'حجم/كمية'];
    
    headers.forEach(header => {
        const th = document.createElement('th');
        th.textContent = header;
        th.rowSpan = 2;
        headerRow.appendChild(th);
    });
    
    thead.appendChild(headerRow);
    
    const subHeaderRow = document.createElement('tr');
    subHeaders.forEach(subHeader => {
        const th = document.createElement('th');
        th.textContent = subHeader;
        subHeaderRow.appendChild(th);
    });
    
    thead.appendChild(subHeaderRow);
    table.appendChild(thead);
    
    // جسم الجدول
    const tbody = document.createElement('tbody');
    
    data.days.forEach(day => {
        const row = document.createElement('tr');
        
        const cells = [
            day.date,
            `${day.cementRemain} | ${day.cementUsed}`,
            day.stoneBuy || '-',
            day.quarryBuy || '-',
            day.diesel || '-',
            day.dailyHours || '-',
            day.blockInfo || '-'
        ];
        
        cells.forEach(cell => {
            const td = document.createElement('td');
            td.textContent = cell;
            row.appendChild(td);
        });
        
        tbody.appendChild(row);
    });
    
    // صف الإجماليات
    const totalRow = document.createElement('tr');
    totalRow.className = 'total-row';
    
    const totalCell = document.createElement('td');
    totalCell.colSpan = 7;
    totalCell.textContent = 'الإجمالي';
    totalCell.style.textAlign = 'center';
    totalCell.style.fontWeight = 'bold';
    totalRow.appendChild(totalCell);
    
    tbody.appendChild(totalRow);
    
    // الإجماليات التفصيلية
    const totals = data.totals;
    
    const totalRows = [
        [`إجمالي بلوك 4 بوصة`, totals.total4in],
        [`إجمالي بلوك 6 بوصة`, totals.total6in],
        [`إجمالي بلوك 8 بوصة`, totals.total8in],
        [`إجمالي المازوت`, `${totals.totalDiesel} لتر`],
        [`ساعات المولدة`, `${totals.totalHours} ساعة / آخر تبديل زيت: ${totals.lastOilChange}`],
        [`الإسمنت`, `${totals.totalCementLoaded} مشترى / ${totals.totalCementUsed} مستخدم / متبقي لليوم التالي ${totals.cementRemain}`],
        [`الأحجار`, totals.totalStone],
        [`الرمل`, totals.totalQuarry]
    ];
    
    totalRows.forEach(rowData => {
        const row = document.createElement('tr');
        
        const labelCell = document.createElement('td');
        labelCell.textContent = rowData[0];
        labelCell.colSpan = 3;
        labelCell.style.fontWeight = 'bold';
        row.appendChild(labelCell);
        
        const valueCell = document.createElement('td');
        valueCell.textContent = rowData[1];
        valueCell.colSpan = 4;
        row.appendChild(valueCell);
        
        tbody.appendChild(row);
    });
    
    table.appendChild(tbody);
}

// الطباعة
function printTable() {
    window.print();
}

// تصدير إلى PDF
function exportToPDF() {
    showToast('في التطبيق الحقيقي، سيتم تصدير الجدول كملف PDF');
    // في التطبيق الحقيقي، يمكن استخدام مكتبة مثل jsPDF
}

// التحقق من الإشعارات
function checkNotifications() {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    
    // إذا كانت الساعة 9 مساءً أو بعدها ولم يتم إنهاء اليوم
    if (currentHour >= 21 && !AppState.notificationShown) {
        const todayStr = now.toISOString().split('T')[0];
        
        if (!AppData.daysData[todayStr]) {
            showNotification();
            AppState.notificationShown = true;
        }
    }
    
    // إعادة تعيين الإشعار عند منتصف الليل
    if (currentHour === 0 && currentMinute === 0) {
        AppState.notificationShown = false;
    }
}

// عرض الإشعار
function showNotification() {
    showModal('notification-modal');
}

// عرض نافذة منبثقة
function showModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

// إخفاء نافذة منبثقة
function hideModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// عرض رسالة تأكيد
function showConfirmDialog(message, callback) {
    document.getElementById('confirm-sum-action-text').textContent = message;
    
    const confirmBtn = document.getElementById('confirm-sum-action');
    confirmBtn.onclick = function() {
        callback();
        hideModal('confirm-sum-action-modal');
    };
    
    showModal('confirm-sum-action-modal');
}

// عرض رسالة منبثقة
function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    
    toastMessage.textContent = message;
    toast.classList.add('active');
    
    setTimeout(() => {
        toast.classList.remove('active');
    }, 3000);
}

// تنسيق التاريخ
function formatDate(dateStr, format = 'dd/MM/yyyy') {
    if (!dateStr) return '--/--/----';
    
    const date = new Date(dateStr);
    
    if (format === 'dd/MM/yyyy') {
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    } else if (format === 'dd-MM-yyyy') {
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
    }
    
    return date.toLocaleDateString('ar-SA');
}

// الحصول على تاريخ بداية الأسبوع
function getWeekStartDate(date) {
    const dayOfWeek = date.getDay();
    const diff = date.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // تعديل لجعل الاثنين هو اليوم الأول
    return new Date(date.setDate(diff));
}

// بدء الحفظ التلقائي
function startAutoSave() {
    setInterval(() => {
        saveData();
        console.log('تم الحفظ التلقائي');
    }, AppData.settings.autoSaveInterval);
}

// حفظ البيانات في التخزين المحلي
function saveData() {
    const saveData = {
        currentData: AppData.currentData,
        daysData: AppData.daysData,
        settings: AppData.settings,
        state: AppState
    };
    
    localStorage.setItem('blockFlowData', JSON.stringify(saveData));
}

// تحميل البيانات من التخزين المحلي
function loadData() {
    const savedData = localStorage.getItem('blockFlowData');
    
    if (savedData) {
        try {
            const parsedData = JSON.parse(savedData);
            
            if (parsedData.currentData) AppData.currentData = parsedData.currentData;
            if (parsedData.daysData) AppData.daysData = parsedData.daysData;
            if (parsedData.settings) AppData.settings = { ...AppData.settings, ...parsedData.settings };
            if (parsedData.state) {
                // استعادة التواريخ
                if (parsedData.state.currentDate) {
                    parsedData.state.currentDate = new Date(parsedData.state.currentDate);
                }
                if (parsedData.state.selectedDate) {
                    parsedData.state.selectedDate = new Date(parsedData.state.selectedDate);
                }
                
                AppState = { ...AppState, ...parsedData.state };
            }
        } catch (error) {
            console.error('خطأ في تحميل البيانات:', error);
        }
    }
}

// تحديث زر التثبيت
function updateInstallButton() {
    // في التطبيق الحقيقي، يمكن إضافة منطق للتثبيت
}

// تهيئة التطبيق عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', initApp);

// تسجيل Service Worker للتطبيق PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('service-worker.js')
            .then(registration => {
                console.log('Service Worker مسجل بنجاح:', registration);
            })
            .catch(error => {
                console.log('فشل تسجيل Service Worker:', error);
            });
    });
}