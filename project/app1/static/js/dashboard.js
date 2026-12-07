/**
 * سامانه مدیریت کاربران - پنل مدیریت
 * مدیریت کامل کاربران با LocalStorage
 */

const STORAGE_KEY = 'userManagement_users';
const ITEMS_PER_PAGE = 5;

let currentPage = 1;
let searchQuery = '';
let deleteTargetId = null;
let editingUserId = null;
let selectedImageData = null;

// ===== ابزارهای کمکی =====

function getUsers() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch (e) {
        console.error('خطا در خواندن اطلاعات:', e);
        showToast('خطا در خواندن اطلاعات کاربران', 'error');
        return [];
    }
}

function saveUsers(users) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
        return true;
    } catch (e) {
        console.error('خطا در ذخیره اطلاعات:', e);
        showToast('خطا در ذخیره اطلاعات. فضای ذخیره‌سازی ممکن است پر باشد.', 'error');
        return false;
    }
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${type === 'error' ? '❌' : type === 'warning' ? '⚠️' : '✅'}</span>
        <span class="toast-message">${message}</span>
    `;
    container.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('hide');
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

function formatDate(isoString) {
    try {
        const date = new Date(isoString);
        return new Intl.DateTimeFormat('fa-IR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }).format(date);
    } catch {
        return isoString;
    }
}

function getInitials(firstName, lastName) {
    const f = (firstName || '').charAt(0);
    const l = (lastName || '').charAt(0);
    return (f + l) || '?';
}

// ===== اعتبارسنجی =====

function validateName(name) {
    if (!name || name.trim().length === 0) return 'این فیلد الزامی است';
    if (name.trim().length < 2) return 'حداقل ۲ کاراکتر وارد کنید';
    if (!/^[\u0600-\u06FFa-zA-Z\s]+$/.test(name.trim())) return 'فقط حروف فارسی یا انگلیسی مجاز است';
    return null;
}

function validatePhone(phone) {
    if (!phone || phone.trim().length === 0) return 'شماره تلفن الزامی است';
    const cleaned = phone.trim().replace(/\s/g, '');
    if (!/^\d+$/.test(cleaned)) return 'شماره تلفن فقط باید شامل اعداد باشد';
    if (cleaned.length !== 11) return 'شماره تلفن باید ۱۱ رقم باشد';
    if (!cleaned.startsWith('09')) return 'شماره تلفن باید با ۰۹ شروع شود';
    return null;
}

function validateNationalId(nationalId) {
    if (!nationalId || nationalId.trim().length === 0) return 'کد ملی الزامی است';
    const cleaned = nationalId.trim();
    if (!/^\d+$/.test(cleaned)) return 'کد ملی فقط باید شامل اعداد باشد';
    if (cleaned.length !== 10) return 'کد ملی باید ۱۰ رقم باشد';
    if (/^(\d)\1{9}$/.test(cleaned)) return 'کد ملی نامعتبر است';
    return null;
}

function isPhoneDuplicate(phone, excludeId = null) {
    return getUsers().some(u => u.phone === phone.trim() && u.id !== excludeId);
}

function isNationalIdDuplicate(nationalId, excludeId = null) {
    return getUsers().some(u => u.nationalId === nationalId.trim() && u.id !== excludeId);
}

function showFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const error = document.getElementById(errorId);
    if (input) input.classList.add('error');
    if (error) {
        error.textContent = message;
        error.classList.add('show');
    }
}

function clearFieldError(inputId, errorId) {
    const input = document.getElementById(inputId);
    const error = document.getElementById(errorId);
    if (input) input.classList.remove('error');
    if (error) {
        error.textContent = '';
        error.classList.remove('show');
    }
}

function clearFormErrors() {
    ['formFirstName', 'formLastName', 'formPhone', 'formNationalId'].forEach(f => {
        clearFieldError(f, f + 'Error');
    });
    clearFieldError('formProfileImage', 'formImageError');
}

// ===== آمار =====

function updateStats() {
    const users = getUsers();
    const now = new Date();
    const todayStr = now.toDateString();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const total = users.length;
    const monthCount = users.filter(u => {
        const d = new Date(u.createdAt);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }).length;
    const todayCount = users.filter(u => new Date(u.createdAt).toDateString() === todayStr).length;

    document.getElementById('totalUsers').textContent = total.toLocaleString('fa-IR');
    document.getElementById('monthUsers').textContent = monthCount.toLocaleString('fa-IR');
    document.getElementById('todayUsers').textContent = todayCount.toLocaleString('fa-IR');
}

// ===== فیلتر و صفحه‌بندی =====

function getFilteredUsers() {
    let users = getUsers();
    // جدیدترین‌ها اول
    users.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        users = users.filter(u =>
            (u.firstName || '').toLowerCase().includes(q) ||
            (u.lastName || '').toLowerCase().includes(q) ||
            (u.phone || '').includes(q) ||
            (u.nationalId || '').includes(q) ||
            `${u.firstName} ${u.lastName}`.toLowerCase().includes(q)
        );
    }
    return users;
}

function getPaginatedUsers() {
    const filtered = getFilteredUsers();
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return {
        users: filtered.slice(start, start + ITEMS_PER_PAGE),
        total: filtered.length,
        totalPages: Math.ceil(filtered.length / ITEMS_PER_PAGE) || 1
    };
}

// ===== رندر جدول =====

function renderTable() {
    const { users, total, totalPages } = getPaginatedUsers();
    const tbody = document.getElementById('usersTableBody');
    const emptyState = document.getElementById('emptyState');
    const pagination = document.getElementById('pagination');

    if (total === 0) {
        tbody.innerHTML = '';
        emptyState.style.display = 'block';
        pagination.style.display = 'none';
        updateStats();
        return;
    }

    emptyState.style.display = 'none';
    pagination.style.display = 'flex';

    tbody.innerHTML = users.map(user => {
        const avatarHtml = user.profileImage
            ? `<img src="${user.profileImage}" alt="${user.firstName}" class="user-avatar">`
            : `<div class="user-avatar-placeholder">${getInitials(user.firstName, user.lastName)}</div>`;

        return `
            <tr data-id="${user.id}">
                <td>${avatarHtml}</td>
                <td>${escapeHtml(user.firstName)}</td>
                <td>${escapeHtml(user.lastName)}</td>
                <td dir="ltr" style="text-align: right;">${escapeHtml(user.phone)}</td>
                <td dir="ltr" style="text-align: right;">${escapeHtml(user.nationalId)}</td>
                <td>${formatDate(user.createdAt)}</td>
                <td>
                    <div class="actions-cell">
                        <button class="btn btn-sm btn-view" title="مشاهده" onclick="viewUser('${user.id}')">👁️</button>
                        <button class="btn btn-sm btn-edit-sm" title="ویرایش" onclick="editUser('${user.id}')">✏️</button>
                        <button class="btn btn-sm btn-delete" title="حذف" onclick="confirmDelete('${user.id}')">🗑️</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    renderPagination(total, totalPages);
    updateStats();
}

function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function renderPagination(total, totalPages) {
    const info = document.getElementById('paginationInfo');
    const controls = document.getElementById('paginationControls');

    const start = (currentPage - 1) * ITEMS_PER_PAGE + 1;
    const end = Math.min(currentPage * ITEMS_PER_PAGE, total);
    info.textContent = `نمایش ${start.toLocaleString('fa-IR')} تا ${end.toLocaleString('fa-IR')} از ${total.toLocaleString('fa-IR')} کاربر`;

    let html = '';
    html += `<button ${currentPage === 1 ? 'disabled' : ''} onclick="goToPage(${currentPage - 1})" title="قبلی">›</button>`;

    const maxVisible = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let endPage = Math.min(totalPages, startPage + maxVisible - 1);
    if (endPage - startPage < maxVisible - 1) {
        startPage = Math.max(1, endPage - maxVisible + 1);
    }

    if (startPage > 1) {
        html += `<button onclick="goToPage(1)">1</button>`;
        if (startPage > 2) html += `<button disabled>…</button>`;
    }

    for (let i = startPage; i <= endPage; i++) {
        html += `<button class="${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i.toLocaleString('fa-IR')}</button>`;
    }

    if (endPage < totalPages) {
        if (endPage < totalPages - 1) html += `<button disabled>…</button>`;
        html += `<button onclick="goToPage(${totalPages})">${totalPages.toLocaleString('fa-IR')}</button>`;
    }

    html += `<button ${currentPage === totalPages ? 'disabled' : ''} onclick="goToPage(${currentPage + 1})" title="بعدی">‹</button>`;

    controls.innerHTML = html;
}

function goToPage(page) {
    const { totalPages } = getPaginatedUsers();
    if (page < 1 || page > totalPages) return;
    currentPage = page;
    renderTable();
}

// ===== مشاهده کاربر =====

function viewUser(id) {
    const user = getUsers().find(u => u.id === id);
    if (!user) {
        showToast('کاربر یافت نشد', 'error');
        return;
    }

    const body = document.getElementById('viewModalBody');
    const avatarHtml = user.profileImage
        ? `<img src="${user.profileImage}" alt="" class="user-detail-avatar">`
        : `<div class="user-detail-avatar-placeholder">${getInitials(user.firstName, user.lastName)}</div>`;

    body.innerHTML = `
        ${avatarHtml}
        <div class="detail-row">
            <span class="detail-label">نام</span>
            <span class="detail-value">${escapeHtml(user.firstName)}</span>
        </div>
        <div class="detail-row">
            <span class="detail-label">نام خانوادگی</span>
            <span class="detail-value">${escapeHtml(user.lastName)}</span>
        </div>
        <div class="detail-row">
            <span class="detail-label">شماره تلفن</span>
            <span class="detail-value" dir="ltr">${escapeHtml(user.phone)}</span>
        </div>
        <div class="detail-row">
            <span class="detail-label">کد ملی</span>
            <span class="detail-value" dir="ltr">${escapeHtml(user.nationalId)}</span>
        </div>
        <div class="detail-row">
            <span class="detail-label">تاریخ ثبت‌نام</span>
            <span class="detail-value">${formatDate(user.createdAt)}</span>
        </div>
    `;

    openModal('viewModal');
}

// ===== افزودن / ویرایش =====

function openAddModal() {
    editingUserId = null;
    selectedImageData = null;
    document.getElementById('formModalTitle').textContent = 'افزودن کاربر جدید';
    document.getElementById('userForm').reset();
    document.getElementById('editUserId').value = '';
    resetFormAvatar();
    clearFormErrors();
    openModal('formModal');
}

function editUser(id) {
    const user = getUsers().find(u => u.id === id);
    if (!user) {
        showToast('کاربر یافت نشد', 'error');
        return;
    }

    editingUserId = id;
    selectedImageData = user.profileImage || null;
    document.getElementById('formModalTitle').textContent = 'ویرایش کاربر';
    document.getElementById('editUserId').value = id;
    document.getElementById('formFirstName').value = user.firstName;
    document.getElementById('formLastName').value = user.lastName;
    document.getElementById('formPhone').value = user.phone;
    document.getElementById('formNationalId').value = user.nationalId;

    const preview = document.getElementById('formAvatarPreview');
    if (user.profileImage) {
        preview.innerHTML = `<img src="${user.profileImage}" alt="پروفایل">`;
    } else {
        resetFormAvatar();
    }

    clearFormErrors();
    openModal('formModal');
}

function resetFormAvatar() {
    document.getElementById('formAvatarPreview').innerHTML = '<span class="placeholder-icon">👤</span>';
    document.getElementById('formProfileImage').value = '';
}

document.getElementById('formProfileImage').addEventListener('change', function (e) {
    const file = e.target.files[0];
    clearFieldError('formProfileImage', 'formImageError');

    if (!file) return;

    if (!file.type.startsWith('image/')) {
        showFieldError('formProfileImage', 'formImageError', 'فقط فایل تصویری مجاز است');
        return;
    }
    if (file.size > 2 * 1024 * 1024) {
        showFieldError('formProfileImage', 'formImageError', 'حجم تصویر نباید بیشتر از ۲ مگابایت باشد');
        return;
    }

    const reader = new FileReader();
    reader.onload = function (event) {
        selectedImageData = event.target.result;
        document.getElementById('formAvatarPreview').innerHTML =
            `<img src="${selectedImageData}" alt="پیش‌نمایش">`;
    };
    reader.onerror = function () {
        showFieldError('formProfileImage', 'formImageError', 'خطا در خواندن تصویر');
    };
    reader.readAsDataURL(file);
});

document.getElementById('saveUserBtn').addEventListener('click', function () {
    clearFormErrors();

    const firstName = document.getElementById('formFirstName').value;
    const lastName = document.getElementById('formLastName').value;
    const phone = document.getElementById('formPhone').value;
    const nationalId = document.getElementById('formNationalId').value;
    const excludeId = editingUserId;

    let hasError = false;

    const fnErr = validateName(firstName);
    if (fnErr) { showFieldError('formFirstName', 'formFirstNameError', fnErr); hasError = true; }

    const lnErr = validateName(lastName);
    if (lnErr) { showFieldError('formLastName', 'formLastNameError', lnErr); hasError = true; }

    const phErr = validatePhone(phone);
    if (phErr) {
        showFieldError('formPhone', 'formPhoneError', phErr);
        hasError = true;
    } else if (isPhoneDuplicate(phone, excludeId)) {
        showFieldError('formPhone', 'formPhoneError', 'این شماره تلفن قبلاً ثبت شده است');
        hasError = true;
    }

    const niErr = validateNationalId(nationalId);
    if (niErr) {
        showFieldError('formNationalId', 'formNationalIdError', niErr);
        hasError = true;
    } else if (isNationalIdDuplicate(nationalId, excludeId)) {
        showFieldError('formNationalId', 'formNationalIdError', 'این کد ملی قبلاً ثبت شده است');
        hasError = true;
    }

    if (hasError) return;

    const users = getUsers();

    if (editingUserId) {
        const idx = users.findIndex(u => u.id === editingUserId);
        if (idx === -1) {
            showToast('کاربر یافت نشد', 'error');
            return;
        }
        users[idx] = {
            ...users[idx],
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            phone: phone.trim(),
            nationalId: nationalId.trim(),
            profileImage: selectedImageData
        };
        if (saveUsers(users)) {
            showToast('اطلاعات کاربر با موفقیت به‌روزرسانی شد');
            closeModal('formModal');
            renderTable();
        }
    } else {
        const newUser = {
            id: generateId(),
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            phone: phone.trim(),
            nationalId: nationalId.trim(),
            profileImage: selectedImageData || null,
            createdAt: new Date().toISOString()
        };
        users.push(newUser);
        if (saveUsers(users)) {
            showToast('کاربر جدید با موفقیت اضافه شد');
            closeModal('formModal');
            currentPage = 1;
            renderTable();
        }
    }
});

// ===== حذف =====

function confirmDelete(id) {
    const user = getUsers().find(u => u.id === id);
    if (!user) {
        showToast('کاربر یافت نشد', 'error');
        return;
    }
    deleteTargetId = id;
    document.getElementById('deleteUserName').textContent =
        `${user.firstName} ${user.lastName}`;
    openModal('deleteModal');
}

document.getElementById('confirmDeleteBtn').addEventListener('click', function () {
    if (!deleteTargetId) return;

    let users = getUsers();
    users = users.filter(u => u.id !== deleteTargetId);

    if (saveUsers(users)) {
        showToast('کاربر با موفقیت حذف شد');
        closeModal('deleteModal');
        deleteTargetId = null;

        // اگر صفحه فعلی خالی شد، به صفحه قبل برو
        const { totalPages } = getPaginatedUsers();
        if (currentPage > totalPages) currentPage = Math.max(1, totalPages);
        renderTable();
    }
});

document.getElementById('cancelDeleteBtn').addEventListener('click', function () {
    deleteTargetId = null;
    closeModal('deleteModal');
});

// ===== مودال‌ها =====

function openModal(id) {
    document.getElementById(id).classList.add('show');
    document.body.style.overflow = 'hidden';
}

function closeModal(id) {
    document.getElementById(id).classList.remove('show');
    document.body.style.overflow = '';
}

// بستن مودال‌ها
document.getElementById('closeViewModal').addEventListener('click', () => closeModal('viewModal'));
document.getElementById('closeViewBtn').addEventListener('click', () => closeModal('viewModal'));
document.getElementById('closeFormModal').addEventListener('click', () => closeModal('formModal'));
document.getElementById('cancelFormBtn').addEventListener('click', () => closeModal('formModal'));

// بستن با کلیک روی overlay
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', function (e) {
        if (e.target === this) {
            this.classList.remove('show');
            document.body.style.overflow = '';
        }
    });
});

// بستن با Escape
document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.show').forEach(m => {
            m.classList.remove('show');
        });
        document.body.style.overflow = '';
    }
});

// ===== جستجو =====

document.getElementById('searchInput').addEventListener('input', function () {
    searchQuery = this.value;
    currentPage = 1;
    renderTable();
});

// ===== افزودن کاربر =====

document.getElementById('addUserBtn').addEventListener('click', openAddModal);

// پاک کردن خطا هنگام تایپ
['formFirstName', 'formLastName', 'formPhone', 'formNationalId'].forEach(field => {
    document.getElementById(field).addEventListener('input', function () {
        clearFieldError(field, field + 'Error');
    });
});

// ===== راه‌اندازی اولیه =====

document.addEventListener('DOMContentLoaded', function () {
    renderTable();
});
