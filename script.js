/**
 * LoanTrust - Banking System Logic
 * Uses localStorage for data persistence.
 */

// --- STATE MANAGEMENT ---
const State = {
    currentUser: null,
    users: JSON.parse(localStorage.getItem('lt_users')) || [],
    transactions: JSON.parse(localStorage.getItem('lt_transactions')) || [],
    loans: JSON.parse(localStorage.getItem('lt_loans')) || [],
    
    save() {
        localStorage.setItem('lt_users', JSON.stringify(this.users));
        localStorage.setItem('lt_transactions', JSON.stringify(this.transactions));
        localStorage.setItem('lt_loans', JSON.stringify(this.loans));
    }
};

// --- CORE FUNCTIONS ---

const App = {
    init() {
        this.router();
        this.renderNav();
        
        // Check session
        const sessionUser = sessionStorage.getItem('lt_session_user');
        if (sessionUser) {
            State.currentUser = JSON.parse(sessionUser);
            this.router('dashboard'); // Redirect to dashboard if logged in
        } else {
            this.router('login'); 
        }
    },

    router(route = 'login') {
        const app = document.getElementById('app');
        app.innerHTML = ''; // Clear current view
        
        switch(route) {
            case 'login':
                this.renderLogin(app);
                break;
            case 'register':
                this.renderRegister(app);
                break;
            case 'dashboard':
                if (!State.currentUser) {
                    this.router('login');
                    return;
                }
                if (State.currentUser.role === 'admin') {
                    this.renderAdminDashboard(app);
                } else {
                    this.renderUserDashboard(app);
                }
                break;
        }
        this.renderNav();
    },

    renderNav() {
        const nav = document.getElementById('nav-links');
        if (State.currentUser) {
            nav.innerHTML = `
                <span style="margin-right: 15px; font-weight: 500;">Hello, ${State.currentUser.name}</span>
                <button class="btn btn-secondary" onclick="App.logout()">Logout</button>
            `;
        } else {
            nav.innerHTML = ``;
        }
    },

    logout() {
        State.currentUser = null;
        sessionStorage.removeItem('lt_session_user');
        this.showNotification('Logged out successfully');
        this.router('login');
    },

    // --- VIEWS ---

    renderLogin(container) {
        container.innerHTML = `
            <div class="auth-container">
                <h1 class="auth-title">Welcome Back</h1>
                <p class="auth-subtitle">Secure Login to LoanTrust</p>
                <form id="login-form">
                    <div class="form-group">
                        <label class="form-label">Account Number / Username</label>
                        <input type="text" class="form-input" id="login-id" required placeholder="User ID">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Password</label>
                        <input type="password" class="form-input" id="login-pass" required placeholder="••••••••">
                    </div>
                    <button type="submit" class="btn btn-primary btn-block">Sign In</button>
                    <div class="auth-switch">
                        Don't have an account? <a onclick="App.router('register')">Open an Account</a>
                    </div>
                </form>
            </div>
        `;

        document.getElementById('login-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const id = document.getElementById('login-id').value;
            const pass = document.getElementById('login-pass').value;
            
            // Hardcoded Admin
            if (id === 'admin' && pass === 'admin123') {
                const adminUser = { id: 'admin', name: 'Administrator', role: 'admin' };
                State.currentUser = adminUser;
                sessionStorage.setItem('lt_session_user', JSON.stringify(adminUser));
                this.showNotification('Welcome, Administrator', 'success');
                this.router('dashboard');
                return;
            }

            const user = State.users.find(u => (u.accountNumber === id || u.username === id) && u.password === pass);
            if (user) {
                State.currentUser = user;
                sessionStorage.setItem('lt_session_user', JSON.stringify(user));
                this.showNotification(`Welcome back, ${user.name}`, 'success');
                this.router('dashboard');
            } else {
                this.showNotification('Invalid credentials', 'error');
            }
        });
    },

    renderRegister(container) {
        container.innerHTML = `
            <div class="auth-container">
                <h1 class="auth-title">Join LoanTrust</h1>
                <p class="auth-subtitle">Create your premium banking account</p>
                <form id="register-form">
                    <div class="form-group">
                        <label class="form-label">Full Name</label>
                        <input type="text" class="form-input" id="reg-name" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Username</label>
                        <input type="text" class="form-input" id="reg-user" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Password</label>
                        <input type="password" class="form-input" id="reg-pass" required>
                    </div>
                    <button type="submit" class="btn btn-primary btn-block">Register Account</button>
                    <div class="auth-switch">
                        Already have an account? <a onclick="App.router('login')">Sign In</a>
                    </div>
                </form>
            </div>
        `;

        document.getElementById('register-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('reg-name').value;
            const username = document.getElementById('reg-user').value;
            const pass = document.getElementById('reg-pass').value;

            if (State.users.find(u => u.username === username)) {
                this.showNotification('Username already exists', 'error');
                return;
            }

            const accountNumber = 'LT' + Math.floor(100000 + Math.random() * 900000);
            const newUser = {
                id: Date.now().toString(),
                name,
                username,
                password: pass,
                accountNumber,
                role: 'user',
                balance: 0,
                joined: new Date().toISOString()
            };

            State.users.push(newUser);
            State.save();
            
            this.showNotification(`Account created! Your Account Number is ${accountNumber}`, 'success');
            // Auto login
            State.currentUser = newUser;
            sessionStorage.setItem('lt_session_user', JSON.stringify(newUser));
            this.router('dashboard');
        });
    },

    renderUserDashboard(container) {
        const user = State.users.find(u => u.id === State.currentUser.id); // Get fresh data
        const recentTx = State.transactions.filter(t => t.userId === user.id).reverse().slice(0, 5);

        container.innerHTML = `
            <div class="dashboard-grid">
                <aside class="dashboard-sidebar">
                    <div class="dashboard-menu-item active" onclick="App.switchTab('overview')">
                        <i class="fa-solid fa-chart-pie"></i> Overview
                    </div>
                    <div class="dashboard-menu-item" onclick="App.switchTab('deposit')">
                        <i class="fa-solid fa-plus-circle"></i> Deposit
                    </div>
                    <div class="dashboard-menu-item" onclick="App.switchTab('withdraw')">
                        <i class="fa-solid fa-minus-circle"></i> Withdraw
                    </div>
                     <div class="dashboard-menu-item" onclick="App.switchTab('transfer')">
                        <i class="fa-solid fa-money-bill-transfer"></i> Transfer
                    </div>
                    <div class="dashboard-menu-item" onclick="App.switchTab('loan')">
                        <i class="fa-solid fa-landmark"></i> Apply for Loan
                    </div>
                </aside>

                <div class="dashboard-content" id="user-content-area">
                    <!-- Default Overview -->
                    ${this.getOverviewHtml(user, recentTx)}
                </div>
            </div>
        `;
    },

    getOverviewHtml(user, transactions) {
        return `
            <section class="card balance-card">
                <h3>Total Balance</h3>
                <div class="balance-amount">$${user.balance.toFixed(2)}</div>
                <p>Account Number: ${user.accountNumber}</p>
            </section>

            <section class="card">
                <h2><i class="fa-solid fa-clock-rotate-left"></i> Recent Transactions</h2>
                <div class="transaction-list">
                    ${transactions.length ? transactions.map(t => `
                        <div class="transaction-item">
                            <div class="tx-icon">
                                <i class="fa-solid ${t.type === 'deposit' || t.type === 'loan_approved' ? 'fa-arrow-down' : 'fa-arrow-up'}"></i>
                            </div>
                            <div class="tx-info">
                                <div><strong>${this.capitalize(t.type)}</strong></div>
                                <small class="text-muted">${new Date(t.date).toLocaleDateString()}</small>
                            </div>
                            <div class="tx-amount ${t.amount >= 0 ? 'positive' : 'negative'}">
                                ${t.amount >= 0 ? '+' : ''}$${t.amount}
                            </div>
                        </div>
                    `).join('') : '<p>No transactions yet.</p>'}
                </div>
            </section>
        `;
    },

    switchTab(tab) {
        // Update sidebar active state
        document.querySelectorAll('.dashboard-menu-item').forEach(el => el.classList.remove('active'));
        event.currentTarget.classList.add('active');

        const content = document.getElementById('user-content-area');
        const user = State.users.find(u => u.id === State.currentUser.id);

        if (tab === 'overview') {
            const recentTx = State.transactions.filter(t => t.userId === user.id).reverse().slice(0, 5);
            content.innerHTML = this.getOverviewHtml(user, recentTx);
            return;
        }

        if (tab === 'deposit') {
            content.innerHTML = `
                <div class="card">
                    <h2>Deposit Funds</h2>
                    <form onsubmit="App.handleDeposit(event)">
                        <div class="form-group">
                            <label class="form-label">Amount ($)</label>
                            <input type="number" id="deposit-amount" min="1" class="form-input" required>
                        </div>
                        <button class="btn btn-primary">Deposit Now</button>
                    </form>
                </div>
            `;
        }

        if (tab === 'withdraw') {
             content.innerHTML = `
                <div class="card">
                    <h2>Withdraw Funds</h2>
                    <p>Available Balance: <strong>$${user.balance.toFixed(2)}</strong></p>
                    <br>
                    <form onsubmit="App.handleWithdraw(event)">
                        <div class="form-group">
                            <label class="form-label">Amount ($)</label>
                            <input type="number" id="withdraw-amount" min="1" max="${user.balance}" class="form-input" required>
                        </div>
                        <button class="btn btn-primary">Withdraw</button>
                    </form>
                </div>
            `;
        }

        if (tab === 'transfer') {
             content.innerHTML = `
                <div class="card">
                    <h2>Transfer Money</h2>
                    <form onsubmit="App.handleTransfer(event)">
                        <div class="form-group">
                            <label class="form-label">Recipient Account Number</label>
                            <input type="text" id="transfer-to" class="form-input" placeholder="e.g. LT123456" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Amount ($)</label>
                            <input type="number" id="transfer-amount" min="1" max="${user.balance}" class="form-input" required>
                        </div>
                        <button class="btn btn-primary">Transfer</button>
                    </form>
                </div>
            `;
        }

        if (tab === 'loan') {
            const myLoans = State.loans.filter(l => l.userId === user.id);
            content.innerHTML = `
                <div class="card">
                    <h2>Loan Application</h2>
                    <form onsubmit="App.handleLoan(event)">
                         <div class="form-group">
                            <label class="form-label">Loan Amount ($)</label>
                            <input type="number" id="loan-amount" min="100" class="form-input" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Reason</label>
                            <textarea id="loan-reason" class="form-input" rows="3" required></textarea>
                        </div>
                        <button class="btn btn-primary">Submit Application</button>
                    </form>
                </div>

                <div class="card">
                    <h2>My Loans</h2>
                    ${myLoans.length ? myLoans.map(l => `
                        <div class="transaction-item">
                            <div class="tx-info">
                                <div><strong>Loan #${l.id.substr(-4)}</strong> - ${l.status.toUpperCase()}</div>
                                <small>${l.reason}</small>
                            </div>
                            <div class="tx-amount">$${l.amount}</div>
                        </div>
                    `).join('') : '<p>No loan history.</p>'}
                </div>
            `;
        }
    },

    // --- ACTIONS ---

    handleDeposit(e) {
        e.preventDefault();
        const amount = parseFloat(document.getElementById('deposit-amount').value);
        this.processTransaction(State.currentUser.id, amount, 'deposit');
        this.showNotification('Deposit successful!', 'success');
        this.switchTab('overview');
    },

    handleWithdraw(e) {
        e.preventDefault();
        const amount = parseFloat(document.getElementById('withdraw-amount').value);
        const user = State.users.find(u => u.id === State.currentUser.id);
        
        if (user.balance < amount) {
            this.showNotification('Insufficient funds', 'error');
            return;
        }

        this.processTransaction(user.id, -amount, 'withdraw');
        this.showNotification('Withdrawal successful!', 'success');
        this.switchTab('overview');
    },

    handleTransfer(e) {
        e.preventDefault(); // Fixed syntax error here
        const recipientAcc = document.getElementById('transfer-to').value;
        const amount = parseFloat(document.getElementById('transfer-amount').value);
        const sender = State.users.find(u => u.id === State.currentUser.id);
        const recipient = State.users.find(u => u.accountNumber === recipientAcc);

        if (!recipient) {
            this.showNotification('Recipient account not found', 'error');
            return;
        }
        if (sender.balance < amount) {
            this.showNotification('Insufficient funds', 'error');
            return;
        }
        if (sender.id === recipient.id) {
            this.showNotification('Cannot transfer to yourself', 'error');
            return;
        }

        // Process Sender
        this.processTransaction(sender.id, -amount, `transfer_sent_to_${recipient.accountNumber}`);
        // Process Recipient
        this.processTransaction(recipient.id, amount, `transfer_received_from_${sender.accountNumber}`);

        this.showNotification('Transfer successful!', 'success');
        this.switchTab('overview');
    },

    handleLoan(e) {
        e.preventDefault();
        const amount = parseFloat(document.getElementById('loan-amount').value);
        const reason = document.getElementById('loan-reason').value;

        State.loans.push({
            id: Date.now().toString(),
            userId: State.currentUser.id,
            userName: State.currentUser.name,
            accountNumber: State.currentUser.accountNumber,
            amount,
            reason,
            status: 'pending',
            date: new Date().toISOString()
        });
        State.save();
        this.showNotification('Loan application submitted for review', 'success');
        this.switchTab('loan');
    },

    processTransaction(userId, amount, type) {
        const user = State.users.find(u => u.id === userId);
        user.balance += amount;
        
        State.transactions.push({
            id: Date.now().toString() + Math.random(),
            userId,
            amount,
            type,
            date: new Date().toISOString()
        });
        
        State.save();
    },

    // --- ADMIN VIEWS ---
    
    renderAdminDashboard(container) {
        const totalDeposits = State.users.reduce((acc, u) => acc + u.balance, 0);
        const pendingLoans = State.loans.filter(l => l.status === 'pending');

        container.innerHTML = `
            <div class="dashboard-grid">
                <aside class="dashboard-sidebar">
                    <div class="dashboard-menu-item active" onclick="App.switchTabAdmin('admin-overview')">
                        <i class="fa-solid fa-chart-line"></i> Dashboard
                    </div>
                    <div class="dashboard-menu-item" onclick="App.switchTabAdmin('admin-users')">
                        <i class="fa-solid fa-users"></i> Users
                    </div>
                    <div class="dashboard-menu-item" onclick="App.switchTabAdmin('admin-loans')">
                        <i class="fa-solid fa-gavel"></i> Loan Requests
                        ${pendingLoans.length ? `<span style="background:var(--danger); color:white; padding:2px 6px; border-radius:10px; font-size:12px; margin-left:auto">${pendingLoans.length}</span>` : ''}
                    </div>
                </aside>

                <div class="dashboard-content" id="admin-content-area">
                    ${this.getAdminOverviewHtml(totalDeposits, pendingLoans.length)}
                </div>
            </div>
        `;
    },

    getAdminOverviewHtml(totalDeposits, loanCount) {
        return `
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                <div class="card bg-light">
                    <h3>Total Assets Held</h3>
                    <div class="balance-amount" style="color:var(--primary)">$${totalDeposits.toFixed(2)}</div>
                </div>
                <div class="card bg-light">
                    <h3>Pending Loans</h3>
                    <div class="balance-amount" style="color:var(--warning)">${loanCount}</div>
                </div>
            </div>
        `;
    },

    switchTabAdmin(tab) {
        document.querySelectorAll('.dashboard-menu-item').forEach(el => el.classList.remove('active'));
        event.currentTarget.classList.add('active');

        const content = document.getElementById('admin-content-area');

        if (tab === 'admin-overview') {
            const totalDeposits = State.users.reduce((acc, u) => acc + u.balance, 0);
            const pendingLoans = State.loans.filter(l => l.status === 'pending');
            content.innerHTML = this.getAdminOverviewHtml(totalDeposits, pendingLoans.length);
        }

        if (tab === 'admin-users') {
             content.innerHTML = `
                <div class="card">
                    <h2>All Account Holders</h2>
                    <table style="width:100%; text-align:left; border-collapse: collapse;">
                        <thead>
                            <tr style="border-bottom: 2px solid #eee;">
                                <th style="padding:10px;">Account</th>
                                <th style="padding:10px;">Name</th>
                                <th style="padding:10px;">Balance</th>
                                <th style="padding:10px;">Joined</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${State.users.map(u => `
                                <tr style="border-bottom: 1px solid #eee;">
                                    <td style="padding:10px;">${u.accountNumber}</td>
                                    <td style="padding:10px;">${u.name}</td>
                                    <td style="padding:10px;">$${u.balance.toFixed(2)}</td>
                                    <td style="padding:10px;">${new Date(u.joined).toLocaleDateString()}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }

        if (tab === 'admin-loans') {
            const loans = State.loans;
             content.innerHTML = `
                <div class="card">
                    <h2>Loan Requests</h2>
                    ${loans.length === 0 ? '<p>No loan requests found.</p>' : ''}
                    ${loans.map(l => `
                        <div class="transaction-item" style="display:block; padding: 15px; background: ${l.status === 'pending' ? '#fffbeb' : 'white'}; border: 1px solid #eee; margin-bottom: 10px; border-radius: 8px;">
                            <div style="display:flex; justify-content:space-between; margin-bottom: 10px;">
                                <span><strong>${l.userName}</strong> (${l.accountNumber})</span>
                                <span class="badge" style="font-weight:bold; color: ${l.status==='approved'?'green':(l.status==='rejected'?'red':'orange')}">${l.status.toUpperCase()}</span>
                            </div>
                            <div style="margin-bottom: 10px;">Requesting: <strong>$${l.amount}</strong></div>
                            <div style="color:#666; font-size: 0.9em; margin-bottom: 15px;">Reason: ${l.reason}</div>
                            
                            ${l.status === 'pending' ? `
                                <div style="display:flex; gap: 10px;">
                                    <button class="btn btn-primary" onclick="App.processLoan('${l.id}', 'approved')">Approve</button>
                                    <button class="btn btn-danger" onclick="App.processLoan('${l.id}', 'rejected')">Reject</button>
                                </div>
                            ` : ''}
                        </div>
                    `).join('')}
                </div>
            `;
        }
    },

    processLoan(loanId, decision) {
        const loan = State.loans.find(l => l.id === loanId);
        if (loan) {
            loan.status = decision;
            if (decision === 'approved') {
                this.processTransaction(loan.userId, loan.amount, 'loan_approved');
            }
            State.save();
            this.showNotification(`Loan ${decision}`, decision === 'approved' ? 'success' : 'error');
            // Refresh view by simulating click or just re-rendering
            // Simulating re-render for simplicity:
            const tab = document.querySelector('div[onclick="App.switchTabAdmin(\'admin-loans\')"]');
            if(tab) tab.click();
        }
    },

    // --- UTILS ---
    
    capitalize(str) {
        return str.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    },

    showNotification(msg, type = 'info') {
        const container = document.getElementById('notification-container');
        const notif = document.createElement('div');
        notif.className = 'notification';
        notif.style.borderLeftColor = type === 'success' ? 'var(--success)' : (type === 'error' ? 'var(--danger)' : 'var(--primary)');
        notif.innerHTML = `
            <i class="fa-solid ${type === 'success' ? 'fa-check' : (type === 'error' ? 'fa-triangle-exclamation' : 'fa-info-circle')}"></i>
            <span>${msg}</span>
        `;
        container.appendChild(notif);
        setTimeout(() => notif.remove(), 3000);
    }
};

// Start App
document.addEventListener('DOMContentLoaded', () => App.init());
