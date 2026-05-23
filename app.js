// Data Management
class BudgetApp {
    constructor() {
        this.transactions = [];
        this.budgets = [];
        this.currency = 'EUR';
        this.monthlyReminder = false;
        this.charts = {};
        this.init();
    }

    init() {
        this.loadData();
        this.setupEventListeners();
        this.setup3DBackground();
        this.updateUI();
        this.setCurrentDate();
    }

    loadData() {
        const savedTransactions = localStorage.getItem('familyBudget_transactions');
        const savedBudgets = localStorage.getItem('familyBudget_budgets');
        const savedCurrency = localStorage.getItem('familyBudget_currency');
        const savedReminder = localStorage.getItem('familyBudget_reminder');

        this.transactions = savedTransactions ? JSON.parse(savedTransactions) : this.getSampleData();
        this.budgets = savedBudgets ? JSON.parse(savedBudgets) : this.getDefaultBudgets();
        this.currency = savedCurrency || 'EUR';
        this.monthlyReminder = savedReminder === 'true';
    }

    getSampleData() {
        const today = new Date();
        const lastMonth = new Date(today);
        lastMonth.setMonth(lastMonth.getMonth() - 1);
        
        return [
            { id: Date.now() + 1, type: 'revenue', category: 'Salaire', description: 'Salaire mensuel', amount: 3500, date: today.toISOString().split('T')[0] },
            { id: Date.now() + 2, type: 'expense', category: 'Alimentation', description: 'Courses supermarché', amount: 450, date: today.toISOString().split('T')[0] },
            { id: Date.now() + 3, type: 'expense', category: 'Logement', description: 'Loyer', amount: 800, date: today.toISOString().split('T')[0] },
            { id: Date.now() + 4, type: 'expense', category: 'Factures', description: 'Électricité', amount: 120, date: lastMonth.toISOString().split('T')[0] },
        ];
    }

    getDefaultBudgets() {
        return [
            { category: 'Alimentation', amount: 600 },
            { category: 'Transport', amount: 300 },
            { category: 'Logement', amount: 900 },
            { category: 'Factures', amount: 250 },
            { category: 'Loisirs', amount: 200 }
        ];
    }

    saveData() {
        localStorage.setItem('familyBudget_transactions', JSON.stringify(this.transactions));
        localStorage.setItem('familyBudget_budgets', JSON.stringify(this.budgets));
        localStorage.setItem('familyBudget_currency', this.currency);
        localStorage.setItem('familyBudget_reminder', this.monthlyReminder);
    }

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const tab = item.dataset.tab;
                this.switchTab(tab);
            });
        });

        // Modal
        const modal = document.getElementById('transactionModal');
        const categoryModal = document.getElementById('categoryModal');
        const openModalBtn = document.getElementById('openAddModal');
        const closeBtns = document.querySelectorAll('.close-modal, .btn-cancel');
        
        openModalBtn.addEventListener('click', () => this.openModal());
        closeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                modal.style.display = 'none';
                categoryModal.style.display = 'none';
            });
        });

        // Form submission
        document.getElementById('transactionForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTransaction();
        });

        document.getElementById('categoryForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addBudgetCategory();
        });

        // Type selector
        document.querySelectorAll('.type-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });

        // Filters
        document.getElementById('searchTransaction')?.addEventListener('input', () => this.renderTransactions());
        document.querySelectorAll('.filter-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                this.renderTransactions();
            });
        });

        document.getElementById('addCategoryBtn')?.addEventListener('click', () => {
            document.getElementById('categoryModal').style.display = 'flex';
        });

        document.getElementById('exportDataBtn')?.addEventListener('click', () => this.exportData());
        document.getElementById('resetDataBtn')?.addEventListener('click', () => this.resetData());
        document.getElementById('currencySelect')?.addEventListener('change', (e) => {
            this.currency = e.target.value;
            this.saveData();
            this.updateUI();
        });
        document.getElementById('monthlyReminder')?.addEventListener('change', (e) => {
            this.monthlyReminder = e.target.checked;
            this.saveData();
        });

        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.style.display = 'none';
            }
        });
    }

    switchTab(tabId) {
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        
        document.getElementById(tabId).classList.add('active');
        document.querySelector(`.nav-item[data-tab="${tabId}"]`).classList.add('active');
        
        if (tabId === 'dashboard') {
            this.updateCharts();
        } else if (tabId === 'analytics') {
            this.updateAnalytics();
        }
    }

    openModal(transaction = null) {
        const modal = document.getElementById('transactionModal');
        const form = document.getElementById('transactionForm');
        form.reset();
        
        if (transaction) {
            document.getElementById('modalTitle').textContent = 'Modifier la transaction';
            document.getElementById('description').value = transaction.description;
            document.getElementById('amount').value = transaction.amount;
            document.getElementById('category').value = transaction.category;
            document.getElementById('date').value = transaction.date;
            
            const typeBtn = document.querySelector(`.type-btn[data-type="${transaction.type}"]`);
            if (typeBtn) typeBtn.click();
            
            form.dataset.editId = transaction.id;
        } else {
            document.getElementById('modalTitle').textContent = 'Nouvelle transaction';
            delete form.dataset.editId;
            document.getElementById('date').valueAsDate = new Date();
        }
        
        modal.style.display = 'flex';
    }

    addTransaction() {
        const type = document.querySelector('.type-btn.active')?.dataset.type || 'expense';
        const category = document.getElementById('category').value;
        const description = document.getElementById('description').value;
        const amount = parseFloat(document.getElementById('amount').value);
        const date = document.getElementById('date').value;
        
        if (!category || !description || !amount || !date) {
            this.showToast('Veuillez remplir tous les champs', 'error');
            return;
        }
        
        const form = document.getElementById('transactionForm');
        const editId = form.dataset.editId;
        
        if (editId) {
            const index = this.transactions.findIndex(t => t.id == editId);
            if (index !== -1) {
                this.transactions[index] = { ...this.transactions[index], type, category, description, amount, date };
                this.showToast('Transaction modifiée avec succès');
            }
            delete form.dataset.editId;
        } else {
            const transaction = {
                id: Date.now(),
                type,
                category,
                description,
                amount,
                date
            };
            this.transactions.push(transaction);
            this.showToast('Transaction ajoutée avec succès');
        }
        
        this.saveData();
        this.updateUI();
        document.getElementById('transactionModal').style.display = 'none';
    }

    deleteTransaction(id) {
        if (confirm('Êtes-vous sûr de vouloir supprimer cette transaction ?')) {
            this.transactions = this.transactions.filter(t => t.id !== id);
            this.saveData();
            this.updateUI();
            this.showToast('Transaction supprimée');
        }
    }

    addBudgetCategory() {
        const category = document.getElementById('budgetCategory').value;
        const amount = parseFloat(document.getElementById('budgetAmount').value);
        
        if (!category || !amount) {
            this.showToast('Veuillez remplir tous les champs', 'error');
            return;
        }
        
        this.budgets.push({ category, amount });
        this.saveData();
        this.renderBudgets();
        document.getElementById('categoryModal').style.display = 'none';
        this.showToast('Catégorie de budget ajoutée');
    }

    updateUI() {
        this.updateStats();
        this.renderRecentTransactions();
        this.renderTransactions();
        this.renderBudgets();
        this.updateCharts();
        this.updateAnalytics();
        this.updateSettings();
    }

    updateStats() {
        const revenues = this.transactions.filter(t => t.type === 'revenue').reduce((sum, t) => sum + t.amount, 0);
        const expenses = this.transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
        const balance = revenues - expenses;
        
        document.getElementById('totalRevenue').textContent = `${this.formatCurrency(revenues)}`;
        document.getElementById('totalExpenses').textContent = `${this.formatCurrency(expenses)}`;
        document.getElementById('totalSavings').textContent = `${this.formatCurrency(balance)}`;
        document.getElementById('totalBalance').textContent = `${this.formatCurrency(balance)}`;
    }

    renderRecentTransactions() {
        const container = document.getElementById('recentTransactions');
        const recent = [...this.transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
        
        container.innerHTML = recent.map(t => `
            <div class="transaction-item">
                <div class="transaction-info">
                    <div class="transaction-category">${this.getCategoryIcon(t.category)}</div>
                    <div class="transaction-details">
                        <span class="transaction-description">${t.description}</span>
                        <span class="transaction-date">${this.formatDate(t.date)}</span>
                    </div>
                </div>
                <div class="transaction-amount ${t.type}">
                    ${t.type === 'revenue' ? '+' : '-'} ${this.formatCurrency(t.amount)}
                </div>
            </div>
        `).join('');
    }

    renderTransactions() {
        const container = document.getElementById('transactionsList');
        const search = document.getElementById('searchTransaction')?.value.toLowerCase() || '';
        const filter = document.querySelector('.filter-tab.active')?.dataset.filter || 'all';
        
        let filtered = this.transactions.filter(t => {
            const matchesSearch = t.description.toLowerCase().includes(search) || t.category.toLowerCase().includes(search);
            const matchesFilter = filter === 'all' || t.type === filter;
            return matchesSearch && matchesFilter;
        }).sort((a, b) => new Date(b.date) - new Date(a.date));
        
        container.innerHTML = filtered.map(t => `
            <tr>
                <td>${this.getCategoryIcon(t.category)} ${t.category}</td>
                <td>${t.description}</td>
                <td class="transaction-amount ${t.type}">${t.type === 'revenue' ? '+' : '-'} ${this.formatCurrency(t.amount)}</td>
                <td>${this.formatDate(t.date)}</td>
                <td>
                    <button class="delete-btn" onclick="app.deleteTransaction(${t.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    renderBudgets() {
        const container = document.getElementById('budgetGrid');
        if (!container) return;
        
        const expensesByCategory = {};
        this.transactions.filter(t => t.type === 'expense').forEach(t => {
            expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
        });
        
        container.innerHTML = this.budgets.map(b => {
            const spent = expensesByCategory[b.category] || 0;
            const percentage = Math.min((spent / b.amount) * 100, 100);
            const isOverBudget = spent > b.amount;
            
            return `
                <div class="budget-card">
                    <div class="budget-header">
                        <span class="budget-category">${this.getCategoryIcon(b.category)} ${b.category}</span>
                        <span class="budget-amount">Budget: ${this.formatCurrency(b.amount)}</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${percentage}%; background: ${isOverBudget ? 'var(--danger-color)' : 'var(--gradient-1)'}"></div>
                    </div>
                    <div class="progress-stats">
                        <span>Dépensé: ${this.formatCurrency(spent)}</span>
                        <span>Restant: ${this.formatCurrency(Math.max(b.amount - spent, 0))}</span>
                        <span>${percentage.toFixed(1)}%</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    updateCharts() {
        this.updateExpenseChart();
        this.updateTrendChart();
    }

    updateExpenseChart() {
        const ctx = document.getElementById('expenseChart')?.getContext('2d');
        if (!ctx) return;
        
        const expensesByCategory = {};
        this.transactions.filter(t => t.type === 'expense').forEach(t => {
            expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
        });
        
        const categories = Object.keys(expensesByCategory);
        const amounts = Object.values(expensesByCategory);
        
        if (this.charts.expenseChart) {
            this.charts.expenseChart.destroy();
        }
        
        this.charts.expenseChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: categories,
                datasets: [{
                    data: amounts,
                    backgroundColor: ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#f1f5f9' }
                    }
                }
            }
        });
    }

    updateTrendChart() {
        const ctx = document.getElementById('trendChart')?.getContext('2d');
        if (!ctx) return;
        
        const last6Months = [];
        for (let i = 5; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            last6Months.push(date.toISOString().slice(0, 7));
        }
        
        const revenues = last6Months.map(month => {
            return this.transactions.filter(t => t.type === 'revenue' && t.date.startsWith(month))
                .reduce((sum, t) => sum + t.amount, 0);
        });
        
        const expenses = last6Months.map(month => {
            return this.transactions.filter(t => t.type === 'expense' && t.date.startsWith(month))
                .reduce((sum, t) => sum + t.amount, 0);
        });
        
        if (this.charts.trendChart) {
            this.charts.trendChart.destroy();
        }
        
        this.charts.trendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: last6Months.map(m => m.slice(5)),
                datasets: [
                    {
                        label: 'Revenus',
                        data: revenues,
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'Dépenses',
                        data: expenses,
                        borderColor: '#ef4444',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        tension: 0.4,
                        fill: true
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        labels: { color: '#f1f5f9' }
                    }
                },
                scales: {
                    y: {
                        ticks: { color: '#f1f5f9' },
                        grid: { color: 'rgba(241, 245, 249, 0.1)' }
                    },
                    x: {
                        ticks: { color: '#f1f5f9' },
                        grid: { color: 'rgba(241, 245, 249, 0.1)' }
                    }
                }
            }
        });
    }

    updateAnalytics() {
        this.updateTopExpenses();
        this.updateAverages();
        this.updateForecast();
    }

    updateTopExpenses() {
        const container = document.getElementById('topExpensesList');
        if (!container) return;
        
        const expensesByCategory = {};
        this.transactions.filter(t => t.type === 'expense').forEach(t => {
            expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
        });
        
        const top5 = Object.entries(expensesByCategory)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);
        
        container.innerHTML = top5.map(([category, amount]) => `
            <div class="top-expense-item">
                <span>${this.getCategoryIcon(category)} ${category}</span>
                <strong>${this.formatCurrency(amount)}</strong>
            </div>
        `).join('');
    }

    updateAverages() {
        const revenues = this.transactions.filter(t => t.type === 'revenue');
        const expenses = this.transactions.filter(t => t.type === 'expense');
        
        const avgRevenue = revenues.length ? revenues.reduce((sum, t) => sum + t.amount, 0) / revenues.length : 0;
        const avgExpense = expenses.length ? expenses.reduce((sum, t) => sum + t.amount, 0) / expenses.length : 0;
        
        document.getElementById('avgRevenue').textContent = this.formatCurrency(avgRevenue);
        document.getElementById('avgExpense').textContent = this.formatCurrency(avgExpense);
    }

    updateForecast() {
        const ctx = document.getElementById('forecastChart')?.getContext('2d');
        if (!ctx) return;
        
        const last3Months = [];
        for (let i = 2; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            last3Months.push(date.toISOString().slice(0, 7));
        }
        
        const expenses = last3Months.map(month => {
            return this.transactions.filter(t => t.type === 'expense' && t.date.startsWith(month))
                .reduce((sum, t) => sum + t.amount, 0);
        });
        
        const avgExpense = expenses.reduce((a, b) => a + b, 0) / expenses.length;
        const forecast = [avgExpense, avgExpense, avgExpense];
        
        if (this.charts.forecastChart) {
            this.charts.forecastChart.destroy();
        }
        
        this.charts.forecastChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: [...last3Months.map(m => m.slice(5)), 'M+1', 'M+2', 'M+3'],
                datasets: [
                    {
                        label: 'Historique',
                        data: [...expenses, null, null, null],
                        backgroundColor: '#6366f1'
                    },
                    {
                        label: 'Prévision',
                        data: [null, null, null, ...forecast],
                        backgroundColor: '#f59e0b'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        labels: { color: '#f1f5f9' }
                    }
                },
                scales: {
                    y: {
                        ticks: { color: '#f1f5f9' },
                        grid: { color: 'rgba(241, 245, 249, 0.1)' }
                    },
                    x: {
                        ticks: { color: '#f1f5f9' },
                        grid: { color: 'rgba(241, 245, 249, 0.1)' }
                    }
                }
            }
        });
    }

    updateSettings() {
        const currencySelect = document.getElementById('currencySelect');
        const reminderCheck = document.getElementById('monthlyReminder');
        
        if (currencySelect) currencySelect.value = this.currency;
        if (reminderCheck) reminderCheck.checked = this.monthlyReminder;
    }

    exportData() {
        const data = {
            transactions: this.transactions,
            budgets: this.budgets,
            currency: this.currency,
            exportDate: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `familybudget_export_${new Date().toISOString().slice(0, 19)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        this.showToast('Données exportées avec succès');
    }

    resetData() {
        if (confirm('ATTENTION : Cette action supprimera toutes vos données. Êtes-vous sûr ?')) {
            this.transactions = [];
            this.budgets = this.getDefaultBudgets();
            this.saveData();
            this.updateUI();
            this.showToast('Toutes les données ont été réinitialisées');
        }
    }

    setup3DBackground() {
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('bgCanvas'), alpha: true });
        
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setClearColor(0x0f172a, 1);
        
        // Create floating particles
        const particlesGeometry = new THREE.BufferGeometry();
        const particlesCount = 2000;
        const posArray = new Float32Array(particlesCount * 3);
        
        for (let i = 0; i < particlesCount * 3; i += 3) {
            posArray[i] = (Math.random() - 0.5) * 200;
            posArray[i+1] = (Math.random() - 0.5) * 100;
            posArray[i+2] = (Math.random() - 0.5) * 100 - 50;
        }
        
        particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
        
        const particlesMaterial = new THREE.PointsMaterial({
            size: 0.2,
            color: 0x6366f1,
            transparent: true,
            opacity: 0.5
        });
        
        const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
        scene.add(particlesMesh);
        
        // Create rotating torus knots
        const geometry = new THREE.TorusKnotGeometry(10, 2, 100, 16);
        const material = new THREE.MeshBasicMaterial({ color: 0x6366f1, wireframe: true, transparent: true, opacity: 0.1 });
        const torusKnot = new THREE.Mesh(geometry, material);
        scene.add(torusKnot);
        
        camera.position.z = 30;
        
        function animate() {
            requestAnimationFrame(animate);
            
            torusKnot.rotation.x += 0.005;
            torusKnot.rotation.y += 0.01;
            particlesMesh.rotation.y += 0.001;
            particlesMesh.rotation.x += 0.0005;
            
            renderer.render(scene, camera);
        }
        
        animate();
        
        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    setCurrentDate() {
        const monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
        const now = new Date();
        const monthElement = document.getElementById('currentMonth');
        if (monthElement) {
            monthElement.textContent = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
        }
    }

    formatCurrency(amount) {
        const symbols = { EUR: '€', USD: '$', GBP: '£', XOF: 'AR' };
        const symbol = symbols[this.currency] || '€';
        
        if (this.currency === 'XOF') {
            return `${Math.round(amount)} ${symbol}`;
        }
        return `${amount.toFixed(2)} ${symbol}`;
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR');
    }

    getCategoryIcon(category) {
        const icons = {
            'Salaire': '💰', 'Freelance': '💼', 'Investissement': '📈', 'Cadeau': '🎁',
            'Alimentation': '🛒', 'Transport': '🚗', 'Logement': '🏠', 'Factures': '💡',
            'Santé': '🏥', 'Éducation': '📚', 'Loisirs': '🎮', 'Vêtements': '👕'
        };
        return icons[category] || '📝';
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.style.backgroundColor = type === 'error' ? '#ef4444' : '#10b981';
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
}

// Initialize app
const app = new BudgetApp();