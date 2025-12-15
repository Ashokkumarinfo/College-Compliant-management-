// State Management
const STATE = {
    currentUser: null,
    view: 'auth', // auth, student, admin
    refreshInterval: null
};

// --- AUTHENTICATION ---
function switchAuthTab(role, event) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    // In a real app, we might change simple behaviors, but since we mock, we just track context if needed
    // For this simple mock, the login function handles role detection based on inputs
}

function handleLogin(e) {
    e.preventDefault();
    const username = e.target.username.value;
    const role = document.querySelector('.tab-btn.active').textContent.toLowerCase();

    if (role === 'admin' && username === 'admin') {
        loginUser('Admin User', 'admin');
    } else {
        // Default to student login for any other input
        loginUser(username || 'Student', 'student');
    }
}

function loginUser(name, role) {
    STATE.currentUser = { name, role };
    localStorage.setItem('currentUser', JSON.stringify(STATE.currentUser));
    navigate(role === 'admin' ? 'admin-portal' : 'student-portal');
    showToast(`Welcome back, ${name}!`);
}

function handleLogout() {
    STATE.currentUser = null;
    localStorage.removeItem('currentUser');
    navigate('auth-page');
    showToast('Logged out successfully');
}

function checkSession() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        STATE.currentUser = JSON.parse(savedUser);
        navigate(STATE.currentUser.role === 'admin' ? 'admin-portal' : 'student-portal');
    } else {
        navigate('auth-page');
    }
}

// --- ROUTING ---
function navigate(pageId) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    // Show target page
    document.getElementById(pageId).classList.add('active');

    // Refresh data based on view
    if (pageId === 'student-portal') loadStudentComplaints();
    if (pageId === 'admin-portal') renderAdminComplaints();
}

// --- DATA LOGIC ---
function getComplaints() {
    return JSON.parse(localStorage.getItem('complaints') || '[]');
}

function saveComplaint(complaint) {
    const complaints = getComplaints();
    complaints.unshift(complaint); // Add to top
    localStorage.setItem('complaints', JSON.stringify(complaints));
}

function updateComplaintStatus(id, newStatus) {
    const complaints = getComplaints();
    const index = complaints.findIndex(c => c.id === id);
    if (index !== -1) {
        complaints[index].status = newStatus;
        localStorage.setItem('complaints', JSON.stringify(complaints));
        return true;
    }
    return false;
}

// --- STUDENT FEATURES ---
function handleSubmitComplaint(e) {
    e.preventDefault();
    const form = e.target;

    const newComplaint = {
        id: Date.now().toString(),
        studentName: STATE.currentUser.name,
        title: form.title.value,
        category: form.category.value,
        urgency: form.urgency.value,
        description: form.description.value,
        status: 'Pending',
        timestamp: new Date().toISOString()
    };

    saveComplaint(newComplaint);
    form.reset();
    showToast('Complaint submitted successfully!');
    loadStudentComplaints();
}

function loadStudentComplaints() {
    const listEl = document.getElementById('student-complaints-list');
    const allComplaints = getComplaints();
    // Filter only my complaints
    // Note: Since we don't have unique user IDs in this simple mock, we filter by name
    const myComplaints = allComplaints.filter(c => c.studentName === STATE.currentUser.name);

    if (myComplaints.length === 0) {
        listEl.innerHTML = '<div class="empty-state" style="text-align:center; padding: 2rem; color: var(--text-secondary);">No complaints found.</div>';
        return;
    }

    listEl.innerHTML = myComplaints.map(c => `
        <div class="complaint-item">
            <div class="complaint-header">
                <span class="complaint-title">${c.title}</span>
                <span class="badge status-${c.status.toLowerCase()}">${c.status}</span>
            </div>
            <p class="complaint-desc">${c.description}</p>
            <div class="complaint-meta">
                <span>${c.category}</span> • 
                <span class="urgency-${c.urgency.toLowerCase()}">Priority: ${c.urgency}</span> • 
                <span>${new Date(c.timestamp).toLocaleDateString()}</span>
            </div>
        </div>
    `).join('');
}

// --- ADMIN FEATURES ---
function renderAdminComplaints() {
    const filterStatus = document.getElementById('filter-status').value;
    const allComplaints = getComplaints();

    // Update Stats
    document.getElementById('stat-total').textContent = allComplaints.length;
    document.getElementById('stat-pending').textContent = allComplaints.filter(c => c.status === 'Pending').length;
    document.getElementById('stat-resolved').textContent = allComplaints.filter(c => c.status === 'Resolved').length;

    // Filter Table
    const filtered = filterStatus === 'All'
        ? allComplaints
        : allComplaints.filter(c => c.status === filterStatus);

    const tbody = document.getElementById('admin-complaints-body');

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color: var(--text-secondary);">No data found</td></tr>';
        return;
    }

    tbody.innerHTML = filtered.map(c => `
        <tr>
            <td>#${c.id.slice(-4)}</td>
            <td>${c.studentName}</td>
            <td>${c.category}</td>
            <td>${c.title}</td>
            <td><span class="urgency-${c.urgency.toLowerCase()}">${c.urgency}</span></td>
            <td><span class="badge status-${c.status.toLowerCase()}">${c.status}</span></td>
            <td>
                ${c.status === 'Pending'
            ? `<button class="btn btn-sm btn-resolve" onclick="resolveComplaint('${c.id}')">Resolve</button>`
            : '<span style="color:var(--text-secondary); font-size:0.875rem;">No actions</span>'}
            </td>
        </tr>
    `).join('');
}

window.resolveComplaint = function (id) {
    if (confirm('Mark this complaint as resolved?')) {
        updateComplaintStatus(id, 'Resolved');
        renderAdminComplaints();
        showToast('Complaint resolved.');
    }
};

// --- UTILS ---
function showToast(msg) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.style.cssText = `
        background: var(--accent-color);
        color: white;
        padding: 1rem 2rem;
        border-radius: 8px;
        margin-bottom: 1rem;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        animation: fadeIn 0.3s ease-in-out;
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 1000;
    `;
    toast.textContent = msg;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkSession();
});
