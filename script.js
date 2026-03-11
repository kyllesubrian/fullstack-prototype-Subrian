// ========================
// GLOBAL VARIABLES
// ========================
let currentUser = null;
const STORAGE_KEY = 'ipt_demo_v1';

// Database object
window.db = {
    accounts: [],
    departments: [],
    employees: [],
    requests: []
};

// ========================
// LOCAL STORAGE WITH DEFAULT ADMIN ACCOUNT
// ========================

function loadFromStorage() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            window.db = JSON.parse(saved);
            console.log('Data loaded from storage');
            
            // ENSURE DEFAULT ADMIN ACCOUNT ALWAYS EXISTS
            ensureDefaultAdmin();
        } else {
            seedInitialData();
            saveToStorage();
        }
    } catch (error) {
        console.error('Error loading from storage:', error);
        seedInitialData();
        saveToStorage();
    }
}

function ensureDefaultAdmin() {
    // Check if admin account exists
    const adminExists = window.db.accounts.some(acc => 
        acc.email === 'admin@example.com' && 
        acc.password === 'Password123!'
    );
    
    if (!adminExists) {
        // Add default admin account
        window.db.accounts.push({
            id: window.db.accounts.length + 1,
            firstName: 'Admin',
            lastName: 'User',
            email: 'admin@example.com',
            password: 'Password123!',
            role: 'admin',
            verified: true
        });
        saveToStorage();
        console.log('Default admin account added/restored');
    }
}

function saveToStorage() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(window.db));
        console.log('Data saved to storage');
    } catch (error) {
        console.error('Error saving to storage:', error);
    }
}

function seedInitialData() {
    window.db = {
        accounts: [
            {
                id: 1,
                firstName: 'Admin',
                lastName: 'User',
                email: 'admin@example.com',
                password: 'Password123!',
                role: 'admin',
                verified: true
            }
        ],
        departments: [
            { id: 1, name: 'Engineering', description: 'Software development and engineering' },
            { id: 2, name: 'Human Resources', description: 'HR and recruitment' }
        ],
        employees: [],
        requests: []
    };
}

// ========================
// ROUTING
// ========================

function navigateTo(hash) {
    window.location.hash = hash;
}

function handleRouting() {
    let hash = window.location.hash || '#/';
    
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    
    // Route mapping
    const routeMap = {
        '#/': 'home-page',
        '#/register': 'register-page',
        '#/login': 'login-page',
        '#/verify-email': 'verify-email-page',
        '#/profile': 'profile-page',
        '#/accounts': 'accounts-page',
        '#/departments': 'departments-page',
        '#/employees': 'employees-page',
        '#/requests': 'requests-page'
    };
    
    const pageId = routeMap[hash] || 'home-page';
    const targetPage = document.getElementById(pageId);
    
    if (targetPage) {
        targetPage.classList.add('active');
        
        // Protected routes
        const protectedRoutes = ['#/profile', '#/requests'];
        const adminRoutes = ['#/accounts', '#/departments', '#/employees'];
        
        if (protectedRoutes.includes(hash) && !currentUser) {
            showToast('Please log in to access this page', 'warning');
            navigateTo('#/login');
            return;
        }
        
        if (adminRoutes.includes(hash) && (!currentUser || currentUser.role !== 'admin')) {
            showToast('Admin access required', 'error');
            navigateTo('#/');
            return;
        }
        
        // Render page content
        if (hash === '#/profile') renderProfile();
        if (hash === '#/accounts') renderAccountsList();
        if (hash === '#/departments') renderDepartmentsList();
        if (hash === '#/employees') renderEmployeesList();
        if (hash === '#/requests') renderRequestsList();
    }
}

// ========================
// AUTHENTICATION
// ========================

function handleRegister(e) {
    e.preventDefault();
    
    const firstName = document.getElementById('first-name').value.trim();
    const lastName = document.getElementById('last-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    
    if (!firstName || !lastName || !email || !password) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    if (password.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        return;
    }
    
    const existing = window.db.accounts.find(acc => acc.email === email);
    if (existing) {
        showToast('Email already registered', 'error');
        return;
    }
    
    const newAccount = {
        id: window.db.accounts.length + 1,
        firstName,
        lastName,
        email,
        password,
        role: 'user',
        verified: false
    };
    
    window.db.accounts.push(newAccount);
    saveToStorage();
    
    localStorage.setItem('unverified_email', email);
    document.getElementById('verify-email-address').textContent = email;
    
    showToast('Registration successful! Please verify your email.', 'success');
    navigateTo('#/verify-email');
}

function handleVerifyEmail() {
    const email = localStorage.getItem('unverified_email');
    
    if (!email) {
        showToast('No email to verify', 'error');
        return;
    }
    
    const account = window.db.accounts.find(acc => acc.email === email);
    if (account) {
        account.verified = true;
        saveToStorage();
        localStorage.removeItem('unverified_email');
        showToast('Email verified successfully! You can now log in.', 'success');
        navigateTo('#/login');
    } else {
        showToast('Account not found', 'error');
    }
}

function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    
    const account = window.db.accounts.find(acc => 
        acc.email === email && 
        acc.password === password && 
        acc.verified === true
    );
    
    if (account) {
        localStorage.setItem('auth_token', email);
        setAuthState(true, account);
        showToast(`Welcome back, ${account.firstName}!`, 'success');
        navigateTo('#/profile');
    } else {
        showToast('Invalid email, password, or account not verified', 'error');
    }
}

function setAuthState(isAuth, user = null) {
    currentUser = user;
    const body = document.body;
    
    if (isAuth && user) {
        body.classList.remove('not-authenticated');
        body.classList.add('authenticated');
        
        if (user.role === 'admin') {
            body.classList.add('is-admin');
        } else {
            body.classList.remove('is-admin');
        }
        
        const usernameDisplay = document.getElementById('username-display');
        if (usernameDisplay) {
            usernameDisplay.textContent = `${user.firstName} ${user.lastName}`;
        }
    } else {
        body.classList.remove('authenticated', 'is-admin');
        body.classList.add('not-authenticated');
    }
}

function handleLogout(e) {
    e.preventDefault();
    localStorage.removeItem('auth_token');
    setAuthState(false);
    showToast('Logged out successfully', 'info');
    navigateTo('#/');
}

function checkAuthOnLoad() {
    const token = localStorage.getItem('auth_token');
    if (token) {
        const user = window.db.accounts.find(acc => 
            acc.email === token && acc.verified === true
        );
        if (user) {
            setAuthState(true, user);
        } else {
            localStorage.removeItem('auth_token');
        }
    }
}

// ========================
// PROFILE PAGE
// ========================

function renderProfile() {
    if (!currentUser) return;
    
    document.getElementById('profile-name').textContent = 
        `${currentUser.firstName} ${currentUser.lastName}`;
    document.getElementById('profile-email').textContent = currentUser.email;
    
    const roleBadge = document.getElementById('profile-role');
    roleBadge.textContent = currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1);
    roleBadge.className = `badge ${currentUser.role === 'admin' ? 'bg-primary' : 'bg-secondary'}`;
    
    document.getElementById('edit-profile-btn').onclick = () => {
        showToast('Edit Profile feature coming soon!', 'info');
    };
}

// ========================
// ADMIN: ACCOUNTS CRUD
// ========================

function renderAccountsList() {
    const container = document.getElementById('accounts-table-container');
    
    let html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead class="table-light">
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Verified</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    window.db.accounts.forEach(acc => {
        html += `
            <tr>
                <td>${acc.firstName} ${acc.lastName}</td>
                <td>${acc.email}</td>
                <td><span class="badge ${acc.role === 'admin' ? 'bg-primary' : 'bg-secondary'}">${acc.role}</span></td>
                <td>
                    ${acc.verified 
                        ? '<i class="bi bi-check-circle-fill text-success"></i>' 
                        : '<i class="bi bi-x-circle-fill text-danger"></i>'}
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="editAccount(${acc.id})">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-warning" onclick="resetPassword(${acc.id})">
                        <i class="bi bi-key"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteAccount(${acc.id})" 
                        ${acc.email === 'admin@example.com' ? 'disabled' : ''}>
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    
    html += `</tbody></table></div>`;
    container.innerHTML = html;
}

let accountModal;
document.addEventListener('DOMContentLoaded', () => {
    accountModal = new bootstrap.Modal(document.getElementById('accountModal'));
});

window.openAddAccountModal = function() {
    document.getElementById('accountModalTitle').textContent = 'Add Account';
    document.getElementById('account-form').reset();
    document.getElementById('account-id').value = '';
    document.getElementById('password-field-container').style.display = 'block';
    document.getElementById('account-password').required = true;
    accountModal.show();
};

window.editAccount = function(id) {
    const account = window.db.accounts.find(acc => acc.id === id);
    if (!account) return;
    
    document.getElementById('accountModalTitle').textContent = 'Edit Account';
    document.getElementById('account-id').value = account.id;
    document.getElementById('account-first-name').value = account.firstName;
    document.getElementById('account-last-name').value = account.lastName;
    document.getElementById('account-email').value = account.email;
    document.getElementById('account-role').value = account.role;
    document.getElementById('account-verified').checked = account.verified;
    
    document.getElementById('password-field-container').style.display = 'none';
    document.getElementById('account-password').required = false;
    
    accountModal.show();
};

window.saveAccount = function() {
    const id = document.getElementById('account-id').value;
    const firstName = document.getElementById('account-first-name').value.trim();
    const lastName = document.getElementById('account-last-name').value.trim();
    const email = document.getElementById('account-email').value.trim();
    const password = document.getElementById('account-password').value;
    const role = document.getElementById('account-role').value;
    const verified = document.getElementById('account-verified').checked;
    
    if (!firstName || !lastName || !email) {
        showToast('Please fill in all required fields', 'error');
        return;
    }
    
    if (!id && password.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        return;
    }
    
    if (id) {
        const account = window.db.accounts.find(acc => acc.id === parseInt(id));
        if (account) {
            account.firstName = firstName;
            account.lastName = lastName;
            account.email = email;
            account.role = role;
            account.verified = verified;
        }
    } else {
        const newAccount = {
            id: window.db.accounts.length + 1,
            firstName,
            lastName,
            email,
            password,
            role,
            verified
        };
        window.db.accounts.push(newAccount);
    }
    
    saveToStorage();
    accountModal.hide();
    renderAccountsList();
    showToast('Account saved successfully', 'success');
};

window.resetPassword = function(id) {
    const newPassword = prompt('Enter new password (min 6 characters):');
    if (newPassword) {
        if (newPassword.length < 6) {
            showToast('Password must be at least 6 characters', 'error');
            return;
        }
        const account = window.db.accounts.find(acc => acc.id === id);
        if (account) {
            account.password = newPassword;
            saveToStorage();
            showToast('Password reset successfully', 'success');
        }
    }
};

window.deleteAccount = function(id) {
    const account = window.db.accounts.find(acc => acc.id === id);
    
    // Prevent deleting default admin account
    if (account && account.email === 'admin@example.com') {
        showToast('Cannot delete the default admin account', 'error');
        return;
    }
    
    if (id === currentUser?.id) {
        showToast('Cannot delete your own account', 'error');
        return;
    }
    
    if (confirm('Are you sure you want to delete this account?')) {
        window.db.accounts = window.db.accounts.filter(acc => acc.id !== id);
        saveToStorage();
        renderAccountsList();
        showToast('Account deleted successfully', 'success');
    }
};

// ========================
// ADMIN: DEPARTMENTS
// ========================

function renderDepartmentsList() {
    const container = document.getElementById('departments-table-container');
    
    let html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead class="table-light">
                    <tr>
                        <th>Name</th>
                        <th>Description</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    window.db.departments.forEach(dept => {
        html += `
            <tr>
                <td>${dept.name}</td>
                <td>${dept.description}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="showToast('Edit department coming soon!', 'info')">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="showToast('Delete department coming soon!', 'info')">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    
    html += `</tbody></table></div>`;
    container.innerHTML = html;
}

document.getElementById('add-department-btn')?.addEventListener('click', () => {
    showToast('Add Department feature coming soon!', 'info');
});

// ========================
// ADMIN: EMPLOYEES
// ========================

function renderEmployeesList() {
    const container = document.getElementById('employees-table-container');
    
    let html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead class="table-light">
                    <tr>
                        <th>Employee ID</th>
                        <th>User Email</th>
                        <th>Position</th>
                        <th>Department</th>
                        <th>Hire Date</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    window.db.employees.forEach(emp => {
        const user = window.db.accounts.find(acc => acc.id === emp.userId);
        const dept = window.db.departments.find(d => d.id === emp.departmentId);
        
        html += `
            <tr>
                <td>${emp.employeeId}</td>
                <td>${user?.email || 'Unknown'}</td>
                <td>${emp.position}</td>
                <td>${dept?.name || 'Unknown'}</td>
                <td>${emp.hireDate}</td>
                <td>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteEmployee(${emp.id})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    
    html += `</tbody></table></div>`;
    container.innerHTML = html;
    
    populateEmployeeDropdowns();
}

function populateEmployeeDropdowns() {
    const emailSelect = document.getElementById('employee-email');
    const deptSelect = document.getElementById('employee-department');
    
    if (emailSelect) {
        emailSelect.innerHTML = '<option value="">Select User</option>';
        window.db.accounts.forEach(acc => {
            emailSelect.innerHTML += `<option value="${acc.email}">${acc.email}</option>`;
        });
    }
    
    if (deptSelect) {
        deptSelect.innerHTML = '<option value="">Select Department</option>';
        window.db.departments.forEach(dept => {
            deptSelect.innerHTML += `<option value="${dept.id}">${dept.name}</option>`;
        });
    }
}

let employeeModal;
document.addEventListener('DOMContentLoaded', () => {
    employeeModal = new bootstrap.Modal(document.getElementById('employeeModal'));
});

document.getElementById('add-employee-btn')?.addEventListener('click', () => {
    document.getElementById('employee-form').reset();
    populateEmployeeDropdowns();
    employeeModal.show();
});

window.saveEmployee = function() {
    const employeeId = document.getElementById('employee-id').value.trim();
    const email = document.getElementById('employee-email').value;
    const position = document.getElementById('employee-position').value.trim();
    const departmentId = parseInt(document.getElementById('employee-department').value);
    const hireDate = document.getElementById('employee-hire-date').value;
    
    if (!employeeId || !email || !position || !departmentId || !hireDate) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    const user = window.db.accounts.find(acc => acc.email === email);
    if (!user) {
        showToast('User email not found', 'error');
        return;
    }
    
    const newEmployee = {
        id: window.db.employees.length + 1,
        employeeId,
        userId: user.id,
        position,
        departmentId,
        hireDate
    };
    
    window.db.employees.push(newEmployee);
    saveToStorage();
    employeeModal.hide();
    renderEmployeesList();
    showToast('Employee added successfully', 'success');
};

window.deleteEmployee = function(id) {
    if (confirm('Are you sure you want to delete this employee?')) {
        window.db.employees = window.db.employees.filter(emp => emp.id !== id);
        saveToStorage();
        renderEmployeesList();
        showToast('Employee deleted successfully', 'success');
    }
};

// ========================
// USER REQUESTS
// ========================

let requestItems = [];

function renderRequestsList() {
    const container = document.getElementById('requests-table-container');
    
    if (!currentUser) {
        container.innerHTML = '<p class="text-center text-muted">Please log in to view your requests.</p>';
        return;
    }
    
    const userRequests = window.db.requests.filter(req => req.employeeEmail === currentUser.email);
    
    if (userRequests.length === 0) {
        container.innerHTML = '<p class="text-center text-muted">You have no requests yet.</p>';
        return;
    }
    
    let html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead class="table-light">
                    <tr>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Items</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    userRequests.forEach(req => {
        let statusClass = '';
        switch(req.status) {
            case 'Pending': statusClass = 'bg-warning text-dark'; break;
            case 'Approved': statusClass = 'bg-success'; break;
            case 'Rejected': statusClass = 'bg-danger'; break;
        }
        
        const itemsList = req.items.map(item => `${item.name} (${item.qty})`).join(', ');
        
        html += `
            <tr>
                <td>${new Date(req.date).toLocaleDateString()}</td>
                <td>${req.type}</td>
                <td>${itemsList}</td>
                <td><span class="badge ${statusClass}">${req.status}</span></td>
            </tr>
        `;
    });
    
    html += `</tbody></table></div>`;
    container.innerHTML = html;
}

let requestModal;
document.addEventListener('DOMContentLoaded', () => {
    requestModal = new bootstrap.Modal(document.getElementById('requestModal'));
});

document.getElementById('add-request-btn')?.addEventListener('click', () => {
    requestItems = [];
    renderItems();
    document.getElementById('request-form').reset();
    requestModal.show();
});

document.getElementById('add-item-btn')?.addEventListener('click', () => {
    requestItems.push({ name: '', qty: 1 });
    renderItems();
});

function renderItems() {
    const container = document.getElementById('items-container');
    
    if (requestItems.length === 0) {
        container.innerHTML = '<p class="text-muted text-center p-3">No items added yet. Click "Add Item" to start.</p>';
        return;
    }
    
    let html = '';
    requestItems.forEach((item, index) => {
        html += `
            <div class="row mb-2 align-items-center">
                <div class="col-5">
                    <input type="text" class="form-control form-control-sm" 
                           placeholder="Item name" value="${item.name}"
                           onchange="updateItem(${index}, 'name', this.value)">
                </div>
                <div class="col-3">
                    <input type="number" class="form-control form-control-sm" 
                           placeholder="Qty" min="1" value="${item.qty}"
                           onchange="updateItem(${index}, 'qty', parseInt(this.value) || 1)">
                </div>
                <div class="col-2">
                    <span class="badge bg-secondary">${item.qty}</span>
                </div>
                <div class="col-2">
                    <button class="btn btn-sm btn-outline-danger" onclick="removeItem(${index})">
                        <i class="bi bi-x"></i>
                    </button>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

window.updateItem = function(index, field, value) {
    if (requestItems[index]) {
        requestItems[index][field] = value;
    }
};

window.removeItem = function(index) {
    requestItems.splice(index, 1);
    renderItems();
};

window.saveRequest = function() {
    if (!currentUser) {
        showToast('Please log in to create a request', 'error');
        requestModal.hide();
        return;
    }
    
    const type = document.getElementById('request-type').value;
    
    if (!type) {
        showToast('Please select a request type', 'error');
        return;
    }
    
    const validItems = requestItems.filter(item => item.name && item.name.trim() !== '');
    
    if (validItems.length === 0) {
        showToast('Please add at least one item', 'error');
        return;
    }
    
    const newRequest = {
        id: window.db.requests.length + 1,
        type,
        items: validItems,
        status: 'Pending',
        date: new Date().toISOString(),
        employeeEmail: currentUser.email
    };
    
    window.db.requests.push(newRequest);
    saveToStorage();
    
    requestModal.hide();
    renderRequestsList();
    showToast('Request submitted successfully', 'success');
};

// ========================
// TOAST NOTIFICATIONS
// ========================

function showToast(message, type = 'info') {
    const toastEl = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    
    toastMessage.textContent = message;
    
    const header = toastEl.querySelector('.toast-header');
    header.className = 'toast-header';
    
    switch(type) {
        case 'success':
            header.classList.add('bg-success', 'text-white');
            break;
        case 'error':
            header.classList.add('bg-danger', 'text-white');
            break;
        case 'warning':
            header.classList.add('bg-warning');
            break;
        default:
            header.classList.add('bg-primary', 'text-white');
    }
    
    const toast = new bootstrap.Toast(toastEl);
    toast.show();
}

// ========================
// EVENT LISTENERS
// ========================

document.addEventListener('DOMContentLoaded', function() {
    // Load data
    loadFromStorage();
    
    // Check authentication
    checkAuthOnLoad();
    
    // Setup routing
    handleRouting();
    window.addEventListener('hashchange', handleRouting);
    
    // Set default hash
    if (!window.location.hash) {
        navigateTo('#/');
    }
    
    // Form submissions
    document.getElementById('register-form')?.addEventListener('submit', handleRegister);
    document.getElementById('login-form')?.addEventListener('submit', handleLogin);
    
    // Verify email button
    document.getElementById('simulate-verify-btn')?.addEventListener('click', handleVerifyEmail);
    
    // Logout button
    document.getElementById('logoutBtn')?.addEventListener('click', handleLogout);
    
    // Save account button
    document.getElementById('save-account-btn')?.addEventListener('click', window.saveAccount);
    
    // Save employee button
    document.getElementById('save-employee-btn')?.addEventListener('click', window.saveEmployee);
    
    // Save request button
    document.getElementById('save-request-btn')?.addEventListener('click', window.saveRequest);
    
    // Add account button
    document.getElementById('add-account-btn')?.addEventListener('click', window.openAddAccountModal);
});