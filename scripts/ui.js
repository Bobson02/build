// UI Management Module with Enhanced Accessibility
import { 
    getTransactions, 
    getSettings, 
    getStatistics,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    updateSettings,
    setCurrentEditId,
    getCurrentEditId,
    clearCurrentEditId,
    importTransactions,
    exportTransactions,
    clearAllData
} from './state.js';
import { searchAndFilter, highlight, QUICK_SEARCH_PATTERNS, advancedSearch } from './search.js';
import { validateForm, setupFieldValidation } from './validators.js';

let isInitialized = false;
let currentView = 'table'; // 'table' or 'cards'
let searchTimeout = null;
let lastFocusedElement = null;

// Accessibility helpers
class AccessibilityManager {
    constructor() {
        this.liveRegions = {};
        this.initializeAriaLiveRegions();
    }

    initializeAriaLiveRegions() {
        // Create ARIA live regions if they don't exist
        this.createLiveRegion('status', 'polite');
        this.createLiveRegion('alert', 'assertive');
        this.createLiveRegion('search-results', 'polite');
    }

    createLiveRegion(id, politeness) {
        let region = document.getElementById(id + '-live');
        if (!region) {
            region = document.createElement('div');
            region.id = id + '-live';
            region.setAttribute('aria-live', politeness);
            region.setAttribute('aria-atomic', 'true');
            region.className = 'sr-only';
            document.body.appendChild(region);
        }
        this.liveRegions[id] = region;
    }

    announce(message, type = 'status') {
        if (this.liveRegions[type]) {
            this.liveRegions[type].textContent = message;
            
            // Clear message after announcement
            setTimeout(() => {
                this.liveRegions[type].textContent = '';
            }, 1000);
        }
    }

    announceSearchResults(count, query) {
        const message = count === 0 
            ? `No results found for "${query}"`
            : `${count} result${count === 1 ? '' : 's'} found for "${query}"`;
        this.announce(message, 'search-results');
    }

    manageFocus() {
        return {
            save: () => {
                lastFocusedElement = document.activeElement;
            },
            restore: () => {
                if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
                    lastFocusedElement.focus();
                    lastFocusedElement = null;
                }
            },
            trapInModal: (modalElement) => {
                const focusableElements = modalElement.querySelectorAll(
                    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
                );
                const firstElement = focusableElements[0];
                const lastElement = focusableElements[focusableElements.length - 1];

                modalElement.addEventListener('keydown', (e) => {
                    if (e.key === 'Tab') {
                        if (e.shiftKey) {
                            if (document.activeElement === firstElement) {
                                lastElement.focus();
                                e.preventDefault();
                            }
                        } else {
                            if (document.activeElement === lastElement) {
                                firstElement.focus();
                                e.preventDefault();
                            }
                        }
                    }
                });

                if (firstElement) firstElement.focus();
            }
        };
    }

    updateProgress(value, max, label) {
        const progressBars = document.querySelectorAll('[role="progressbar"]');
        progressBars.forEach(bar => {
            bar.setAttribute('aria-valuenow', value);
            bar.setAttribute('aria-valuemax', max);
            bar.setAttribute('aria-label', label);
            
            const percentage = max > 0 ? Math.round((value / max) * 100) : 0;
            bar.setAttribute('aria-valuetext', `${percentage}% of ${label}`);
        });
    }
}

const a11y = new AccessibilityManager();

// UI Update Functions with Enhanced Accessibility
export function updateDashboard() {
    try {
        const stats = getStatistics();
        const settings = getSettings();
        
        // Update stat cards with proper ARIA labels
        const updates = [
            { id: 'total-count', value: stats.totalCount, label: `Total transactions: ${stats.totalCount}` },
            { id: 'total-amount', value: formatCurrency(stats.totalAmount, settings.baseCurrency), label: `Total amount: ${formatCurrency(stats.totalAmount, settings.baseCurrency)}` },
            { id: 'top-category', value: stats.topCategory, label: `Top spending category: ${stats.topCategory}` },
            { id: 'last-7-days', value: formatCurrency(stats.last7DaysAmount, settings.baseCurrency), label: `Last 7 days spending: ${formatCurrency(stats.last7DaysAmount, settings.baseCurrency)}` }
        ];

        updates.forEach(({ id, value, label }) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
                element.setAttribute('aria-label', label);
                
                // Update parent stat card with proper semantics
                const statCard = element.closest('.stat-card');
                if (statCard) {
                    statCard.setAttribute('role', 'region');
                    statCard.setAttribute('aria-labelledby', statCard.querySelector('h3')?.id || '');
                }
            }
        });
        
        // Update budget section with accessibility
        updateBudgetDisplay(stats.budget, settings);
        
        // Update chart with accessibility
        updateChart(stats.weeklyTrend);
        
        // Announce dashboard update
        a11y.announce('Dashboard updated with latest financial data');
        
    } catch (error) {
        console.error('Error updating dashboard:', error);
        showMessage('Failed to update dashboard', 'error');
        a11y.announce('Error updating dashboard', 'alert');
    }
}

function updateBudgetDisplay(budget, settings) {
    try {
        const budgetFill = document.querySelector('.budget-fill');
        const budgetInfo = document.querySelector('.budget-info');
        
        if (!budgetFill || !settings.monthlyBudget) return;
        
        const percentage = Math.min((budget.spent / settings.monthlyBudget) * 100, 100);
        const remaining = Math.max(settings.monthlyBudget - budget.spent, 0);
        const isOverBudget = budget.spent > settings.monthlyBudget;
        
        // Update visual progress
        budgetFill.style.width = `${percentage}%`;
        budgetFill.classList.toggle('over-budget', isOverBudget);
        
        // Update ARIA attributes for accessibility
        const budgetBar = budgetFill.parentElement;
        if (budgetBar) {
            budgetBar.setAttribute('role', 'progressbar');
            budgetBar.setAttribute('aria-valuenow', budget.spent);
            budgetBar.setAttribute('aria-valuemax', settings.monthlyBudget);
            budgetBar.setAttribute('aria-valuemin', '0');
            
            const statusText = isOverBudget 
                ? `Over budget by ${formatCurrency(budget.spent - settings.monthlyBudget, settings.baseCurrency)}`
                : `${formatCurrency(remaining, settings.baseCurrency)} remaining of ${formatCurrency(settings.monthlyBudget, settings.baseCurrency)} budget`;
                
            budgetBar.setAttribute('aria-valuetext', statusText);
            budgetBar.setAttribute('aria-label', `Monthly budget progress: ${Math.round(percentage)}%`);
        }
        
        // Update info text
        if (budgetInfo) {
            budgetInfo.innerHTML = `
                <span>Spent: ${formatCurrency(budget.spent, settings.baseCurrency)}</span>
                <span>${isOverBudget ? 'Over by:' : 'Remaining:'} ${formatCurrency(Math.abs(remaining), settings.baseCurrency)}</span>
            `;
        }
        
        // Use accessibility manager to update progress
        a11y.updateProgress(budget.spent, settings.monthlyBudget, 'Monthly budget');
        
    } catch (error) {
        console.error('Error updating budget display:', error);
    }
}

function updateChart(weeklyTrend) {
    try {
        const chartContainer = document.querySelector('.simple-chart');
        if (!chartContainer) return;
        
        // Clear existing bars
        chartContainer.innerHTML = '';
        
        if (!weeklyTrend || weeklyTrend.length === 0) {
            chartContainer.innerHTML = '<p class="text-center">No data available</p>';
            chartContainer.setAttribute('aria-label', 'No spending data available for chart');
            return;
        }
        
        const maxAmount = Math.max(...weeklyTrend.map(day => day.amount));
        
        weeklyTrend.forEach((day, index) => {
            const bar = document.createElement('div');
            bar.className = 'chart-bar';
            
            const height = maxAmount > 0 ? (day.amount / maxAmount) * 100 : 0;
            bar.style.height = `${height}%`;
            
            // Add accessibility attributes
            bar.setAttribute('role', 'img');
            bar.setAttribute('aria-label', `${day.label}: ${formatCurrency(day.amount)}`);
            bar.setAttribute('tabindex', '0');
            
            // Add tooltip on hover/focus
            bar.title = `${day.label}: ${formatCurrency(day.amount)}`;
            
            chartContainer.appendChild(bar);
        });
        
        // Update chart container accessibility
        chartContainer.setAttribute('role', 'img');
        chartContainer.setAttribute('aria-label', `Weekly spending chart showing ${weeklyTrend.length} days of data`);
        
    } catch (error) {
        console.error('Error updating chart:', error);
    }
}

export function updateBudgetDisplay(budget, settings) {
    try {
        const budgetFill = document.querySelector('.budget-fill');
        const budgetRemaining = document.getElementById('budget-remaining');
        const budgetTotal = document.getElementById('budget-total');
        const budgetBar = document.querySelector('.budget-bar');
        
        if (budgetFill) {
            budgetFill.style.width = `${Math.min(100, budget.percentage)}%`;
            
            // Change color based on budget status
            if (budget.percentage > 90) {
                budgetFill.style.background = 'var(--danger-color)';
            } else if (budget.percentage > 75) {
                budgetFill.style.background = 'var(--warning-color)';
            } else {
                budgetFill.style.background = 'linear-gradient(90deg, var(--success-color), var(--accent-color))';
            }
        }
        
        if (budgetBar) {
            budgetBar.setAttribute('aria-valuenow', Math.round(budget.percentage));
        }
        
        if (budgetRemaining) {
            const remainingText = budget.isOverBudget 
                ? `$${Math.abs(budget.remaining).toFixed(2)} over budget`
                : `$${budget.remaining.toFixed(2)} remaining`;
            
            budgetRemaining.textContent = remainingText;
            budgetRemaining.className = budget.isOverBudget ? 'budget-over' : 'budget-under';
            
            // Announce budget status
            if (budget.isOverBudget) {
                const alertContainer = document.getElementById('alert-messages');
                if (alertContainer) {
                    alertContainer.textContent = `Budget exceeded by $${Math.abs(budget.remaining).toFixed(2)}`;
                }
            }
        }
        
        if (budgetTotal) {
            budgetTotal.textContent = `/ ${formatCurrency(budget.total, settings.baseCurrency)}`;
        }
        
    } catch (error) {
        console.error('Error updating budget display:', error);
    }
}

export function updateChart(weeklyTrend) {
    try {
        const chartContainer = document.getElementById('weekly-chart');
        if (!chartContainer) return;
        
        // Clear existing chart
        chartContainer.innerHTML = '';
        
        if (!weeklyTrend || weeklyTrend.length === 0) {
            chartContainer.innerHTML = '<p>No data available</p>';
            return;
        }
        
        const maxAmount = Math.max(...weeklyTrend.map(d => d.amount));
        
        weeklyTrend.forEach((day, index) => {
            const bar = document.createElement('div');
            bar.className = 'chart-bar';
            
            const height = maxAmount > 0 ? (day.amount / maxAmount) * 100 : 0;
            bar.style.height = `${height}%`;
            
            // Add tooltip
            bar.title = `${day.date}: $${day.amount.toFixed(2)}`;
            bar.setAttribute('aria-label', `Day ${index + 1}: ${formatCurrency(day.amount)}`);
            
            chartContainer.appendChild(bar);
        });
        
    } catch (error) {
        console.error('Error updating chart:', error);
    }
}

export function updateTransactionsList() {
    try {
        const searchQuery = document.getElementById('search-input')?.value || '';
        const caseSensitive = document.getElementById('case-sensitive')?.checked || false;
        const sortBy = document.getElementById('sort-by')?.value || 'date';
        const sortDirection = getSortDirection();
        
        const result = searchAndFilter({
            searchQuery,
            caseSensitive,
            sortBy,
            sortDirection
        });
        
        if (currentView === 'table') {
            updateTransactionsTable(result.transactions, result.regex);
        } else {
            updateTransactionsCards(result.transactions, result.regex);
        }
        
        // Update empty state
        const emptyState = document.getElementById('no-transactions');
        if (emptyState) {
            emptyState.style.display = result.transactions.length === 0 ? 'block' : 'none';
        }
        
        // Announce results to screen readers
        const statusContainer = document.getElementById('status-messages');
        if (statusContainer) {
            const message = result.hasFilter 
                ? `Found ${result.totalResults} matching transactions`
                : `Showing ${result.totalResults} transactions`;
            statusContainer.textContent = message;
        }
        
    } catch (error) {
        console.error('Error updating transactions list:', error);
        showMessage('Failed to update transactions list', 'error');
    }
}

export function updateTransactionsTable(transactions, searchRegex = null) {
    try {
        const tbody = document.getElementById('transactions-tbody');
        if (!tbody) return;
        
        tbody.innerHTML = '';
        
        transactions.forEach(transaction => {
            const row = document.createElement('tr');
            row.setAttribute('data-transaction-id', transaction.id);
            
            // Format content with highlighting if search is active
            const description = searchRegex 
                ? highlight(transaction.description, searchRegex)
                : escapeHtml(transaction.description);
            
            const category = searchRegex 
                ? highlight(transaction.category, searchRegex)
                : escapeHtml(transaction.category);
            
            const amount = formatCurrency(transaction.amount);
            const date = formatDate(transaction.date);
            
            row.innerHTML = `
                <td>${date}</td>
                <td>${description}</td>
                <td class="amount-cell">${amount}</td>
                <td>${category}</td>
                <td>
                    <button class="btn btn-sm btn-secondary" onclick="editTransaction('${transaction.id}')" 
                            aria-label="Edit transaction: ${escapeHtml(transaction.description)}">
                        Edit
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="confirmDeleteTransaction('${transaction.id}')"
                            aria-label="Delete transaction: ${escapeHtml(transaction.description)}">
                        Delete
                    </button>
                </td>
            `;
            
            tbody.appendChild(row);
        });
        
    } catch (error) {
        console.error('Error updating transactions table:', error);
    }
}

export function updateTransactionsCards(transactions, searchRegex = null) {
    try {
        const container = document.getElementById('transactions-cards');
        if (!container) return;
        
        container.innerHTML = '';
        
        transactions.forEach(transaction => {
            const card = document.createElement('div');
            card.className = 'transaction-card';
            card.setAttribute('data-transaction-id', transaction.id);
            
            const description = searchRegex 
                ? highlight(transaction.description, searchRegex)
                : escapeHtml(transaction.description);
            
            const category = searchRegex 
                ? highlight(transaction.category, searchRegex)
                : escapeHtml(transaction.category);
            
            const amount = formatCurrency(transaction.amount);
            const date = formatDate(transaction.date);
            
            card.innerHTML = `
                <div class="card-header">
                    <div class="card-title">${description}</div>
                    <div class="card-amount">${amount}</div>
                </div>
                <div class="card-details">
                    <span class="card-category">${category}</span>
                    <span class="card-date">${date}</span>
                </div>
                <div class="card-actions">
                    <button class="btn btn-sm btn-secondary" onclick="editTransaction('${transaction.id}')"
                            aria-label="Edit transaction: ${escapeHtml(transaction.description)}">
                        Edit
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="confirmDeleteTransaction('${transaction.id}')"
                            aria-label="Delete transaction: ${escapeHtml(transaction.description)}">
                        Delete
                    </button>
                </div>
            `;
            
            container.appendChild(card);
        });
        
    } catch (error) {
        console.error('Error updating transactions cards:', error);
    }
}

export function updateSettings() {
    try {
        const settings = getSettings();
        
        // Update currency settings
        const baseCurrencyEl = document.getElementById('base-currency');
        if (baseCurrencyEl) {
            baseCurrencyEl.value = settings.baseCurrency;
        }
        
        // Update exchange rates
        const eurRateEl = document.getElementById('eur-rate');
        const gbpRateEl = document.getElementById('gbp-rate');
        
        if (eurRateEl) eurRateEl.value = settings.exchangeRates.EUR;
        if (gbpRateEl) gbpRateEl.value = settings.exchangeRates.GBP;
        
        // Update budget
        const monthlyBudgetEl = document.getElementById('monthly-budget');
        if (monthlyBudgetEl) {
            monthlyBudgetEl.value = settings.monthlyBudget;
        }
        
        // Update categories
        updateCategoriesList(settings.categories);
        updateCategorySelects(settings.categories);
        
        // Update currency symbols
        updateCurrencySymbols(settings.baseCurrency);
        
    } catch (error) {
        console.error('Error updating settings:', error);
    }
}

function updateCategoriesList(categories) {
    try {
        const container = document.getElementById('categories-list');
        if (!container) return;
        
        container.innerHTML = '';
        
        categories.forEach(category => {
            const tag = document.createElement('div');
            tag.className = 'category-tag';
            
            tag.innerHTML = `
                <span>${escapeHtml(category)}</span>
                <button class="category-remove" onclick="removeCategory('${escapeHtml(category)}')"
                        aria-label="Remove category: ${escapeHtml(category)}">
                    ×
                </button>
            `;
            
            container.appendChild(tag);
        });
        
    } catch (error) {
        console.error('Error updating categories list:', error);
    }
}

function updateCategorySelects(categories) {
    try {
        const selects = [
            document.getElementById('category'),
            document.getElementById('edit-category')
        ];
        
        selects.forEach(select => {
            if (!select) return;
            
            const currentValue = select.value;
            
            // Clear existing options except the first one
            while (select.children.length > 1) {
                select.removeChild(select.lastChild);
            }
            
            // Add category options
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category;
                option.textContent = category;
                select.appendChild(option);
            });
            
            // Restore selected value if it still exists
            if (categories.includes(currentValue)) {
                select.value = currentValue;
            }
        });
        
    } catch (error) {
        console.error('Error updating category selects:', error);
    }
}

function updateCurrencySymbols(baseCurrency) {
    try {
        const symbols = {
            USD: '$',
            EUR: '€',
            GBP: '£'
        };
        
        const symbol = symbols[baseCurrency] || '$';
        const currencyElements = document.querySelectorAll('.input-prefix, #currency-symbol');
        
        currencyElements.forEach(el => {
            el.textContent = symbol;
        });
        
    } catch (error) {
        console.error('Error updating currency symbols:', error);
    }
}

// Form handling
export function setupForms() {
    try {
        // Transaction form
        const transactionForm = document.getElementById('transaction-form');
        if (transactionForm) {
            transactionForm.addEventListener('submit', handleTransactionSubmit);
            
            // Set up field validation
            setupFieldValidation(
                document.getElementById('description'), 
                'description', 
                document.getElementById('description-error')
            );
            
            setupFieldValidation(
                document.getElementById('amount'), 
                'amount', 
                document.getElementById('amount-error')
            );
            
            setupFieldValidation(
                document.getElementById('date'), 
                'date', 
                document.getElementById('date-error')
            );
            
            setupFieldValidation(
                document.getElementById('custom-category'), 
                'category', 
                document.getElementById('custom-category-error')
            );
            
            // Set default date to today
            const dateInput = document.getElementById('date');
            if (dateInput && !dateInput.value) {
                dateInput.value = new Date().toISOString().split('T')[0];
            }
        }
        
        // Edit form
        const editForm = document.getElementById('edit-form');
        if (editForm) {
            editForm.addEventListener('submit', handleEditSubmit);
        }
        
        // Settings form handlers
        setupSettingsHandlers();
        
        console.log('Forms setup completed');
        
    } catch (error) {
        console.error('Error setting up forms:', error);
    }
}

function handleTransactionSubmit(event) {
    event.preventDefault();
    
    try {
        const formData = new FormData(event.target);
        const data = {
            description: formData.get('description')?.trim(),
            amount: formData.get('amount')?.trim(),
            category: formData.get('category')?.trim(),
            date: formData.get('date')?.trim(),
            customCategory: formData.get('customCategory')?.trim()
        };
        
        // Use custom category if provided
        if (data.customCategory) {
            data.category = data.customCategory;
        }
        
        // Validate form
        const validation = validateForm(data);
        if (!validation.isValid) {
            showValidationErrors(validation.errors);
            return;
        }
        
        // Check if editing or adding
        const editId = getCurrentEditId();
        
        if (editId) {
            // Update existing transaction
            updateTransaction(editId, data);
            clearCurrentEditId();
            showMessage('Transaction updated successfully', 'success');
            
            // Reset form
            event.target.reset();
            document.getElementById('form-submit-text').textContent = 'Add Transaction';
            document.getElementById('cancel-edit').style.display = 'none';
        } else {
            // Add new transaction
            addTransaction(data);
            showMessage('Transaction added successfully', 'success');
            
            // Reset form but keep the date
            const currentDate = data.date;
            event.target.reset();
            document.getElementById('date').value = currentDate;
        }
        
        // Update UI
        updateTransactionsList();
        updateDashboard();
        
    } catch (error) {
        console.error('Error handling transaction submit:', error);
        showMessage('Failed to save transaction: ' + error.message, 'error');
    }
}

function handleEditSubmit(event) {
    event.preventDefault();
    
    try {
        const formData = new FormData(event.target);
        const data = {
            description: formData.get('description')?.trim(),
            amount: formData.get('amount')?.trim(),
            category: formData.get('category')?.trim(),
            date: formData.get('date')?.trim()
        };
        
        // Validate form
        const validation = validateForm(data);
        if (!validation.isValid) {
            showValidationErrors(validation.errors, 'edit');
            return;
        }
        
        const editId = getCurrentEditId();
        if (!editId) {
            throw new Error('No transaction ID for editing');
        }
        
        updateTransaction(editId, data);
        closeEditModal();
        
        showMessage('Transaction updated successfully', 'success');
        
        // Update UI
        updateTransactionsList();
        updateDashboard();
        
    } catch (error) {
        console.error('Error handling edit submit:', error);
        showMessage('Failed to update transaction: ' + error.message, 'error');
    }
}

function setupSettingsHandlers() {
    // Settings form elements
    const baseCurrency = document.getElementById('base-currency');
    const eurRate = document.getElementById('eur-rate');
    const gbpRate = document.getElementById('gbp-rate');
    const monthlyBudget = document.getElementById('monthly-budget');
    
    // Update settings on change
    [baseCurrency, eurRate, gbpRate, monthlyBudget].forEach(element => {
        if (element) {
            element.addEventListener('change', handleSettingsChange);
        }
    });
    
    // Category management
    const addCategoryBtn = document.getElementById('add-category');
    const newCategoryInput = document.getElementById('new-category');
    
    if (addCategoryBtn) {
        addCategoryBtn.addEventListener('click', addCategory);
    }
    
    if (newCategoryInput) {
        newCategoryInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                addCategory();
            }
        });
    }
    
    // Data management
    const exportBtn = document.getElementById('export-data');
    const importBtn = document.getElementById('import-data');
    const clearBtn = document.getElementById('clear-data');
    const importFile = document.getElementById('import-file');
    
    if (exportBtn) exportBtn.addEventListener('click', handleExportData);
    if (importBtn) importBtn.addEventListener('click', () => importFile?.click());
    if (clearBtn) clearBtn.addEventListener('click', handleClearData);
    if (importFile) importFile.addEventListener('change', handleImportData);
}

function handleSettingsChange(event) {
    try {
        const settings = getSettings();
        const { id, value, type } = event.target;
        
        switch (id) {
            case 'base-currency':
                updateSettings({ baseCurrency: value });
                updateCurrencySymbols(value);
                break;
                
            case 'eur-rate':
                updateSettings({
                    exchangeRates: { ...settings.exchangeRates, EUR: parseFloat(value) || 1 }
                });
                break;
                
            case 'gbp-rate':
                updateSettings({
                    exchangeRates: { ...settings.exchangeRates, GBP: parseFloat(value) || 1 }
                });
                break;
                
            case 'monthly-budget':
                updateSettings({ monthlyBudget: parseFloat(value) || 0 });
                updateDashboard(); // Refresh budget display
                break;
        }
        
        showMessage('Settings updated', 'success');
        
    } catch (error) {
        console.error('Error handling settings change:', error);
        showMessage('Failed to update settings', 'error');
    }
}

// Navigation and UI controls
export function setupNavigation() {
    try {
        // Navigation links
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.getAttribute('data-section');
                if (section) {
                    window.showSection(section);
                }
            });
        });
        
        // Mobile menu toggle
        const menuToggle = document.querySelector('.menu-toggle');
        const navMenu = document.querySelector('.nav-menu');
        
        if (menuToggle && navMenu) {
            menuToggle.addEventListener('click', () => {
                const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
                menuToggle.setAttribute('aria-expanded', !isExpanded);
                menuToggle.classList.toggle('active');
                navMenu.classList.toggle('active');
            });
        }
        
        // Enhanced search controls with accessibility
        const searchInput = document.getElementById('search-input');
        const caseSensitive = document.getElementById('case-sensitive');
        const useRegex = document.getElementById('use-regex');
        const advancedSearch = document.getElementById('advanced-search');
        
        if (searchInput) {
            setupEnhancedSearch(searchInput, {
                caseSensitive,
                useRegex,
                advancedSearch
            });
        }
        
        // Sort controls
        const sortBy = document.getElementById('sort-by');
        const sortDirection = document.getElementById('sort-direction');
        
        if (sortBy) {
            sortBy.addEventListener('change', updateTransactionsList);
        }
        
        if (sortDirection) {
            sortDirection.addEventListener('click', () => {
                const icon = sortDirection.querySelector('.sort-icon');
                if (icon) {
                    icon.textContent = icon.textContent === '↑' ? '↓' : '↑';
                }
                updateTransactionsList();
            });
        }
        
        // View toggle
        const toggleView = document.getElementById('toggle-view');
        if (toggleView) {
            toggleView.addEventListener('click', () => {
                currentView = currentView === 'table' ? 'cards' : 'table';
                const icon = toggleView.querySelector('.view-icon');
                if (icon) {
                    icon.textContent = currentView === 'table' ? '📱' : '📊';
                }
                
                // Show/hide appropriate view
                const table = document.getElementById('transactions-table');
                const cards = document.getElementById('transactions-cards');
                
                if (table && cards) {
                    if (currentView === 'table') {
                        table.style.display = 'table';
                        cards.style.display = 'none';
                    } else {
                        table.style.display = 'none';
                        cards.style.display = 'block';
                    }
                }
                
                updateTransactionsList();
            });
        }
        
        // Modal controls
        setupModalControls();
        
        console.log('Navigation setup completed');
        
    } catch (error) {
        console.error('Error setting up navigation:', error);
    }
}

function setupModalControls() {
    const modal = document.getElementById('edit-modal');
    const closeBtn = document.querySelector('.modal-close');
    const cancelBtn = document.querySelector('.modal-cancel');
    
    [closeBtn, cancelBtn].forEach(btn => {
        if (btn) {
            btn.addEventListener('click', closeEditModal);
        }
    });
    
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeEditModal();
            }
        });
    }
    
    // Escape key handling
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (modal && !modal.getAttribute('aria-hidden')) {
                closeEditModal();
            }
        }
    });
}

// Enhanced search functionality with accessibility
function setupEnhancedSearch(searchInput, options = {}) {
    const { caseSensitive, useRegex, advancedSearch } = options;
    let searchSuggestions = [];
    let currentSuggestionIndex = -1;

    // Create search suggestions container
    const suggestionsContainer = createSearchSuggestions(searchInput);
    
    // Enhanced input handler with debouncing
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        const query = e.target.value;
        
        // Update search suggestions
        if (query.length >= 2) {
            updateSearchSuggestions(query, suggestionsContainer);
        } else {
            hideSearchSuggestions(suggestionsContainer);
        }
        
        // Debounced search
        searchTimeout = setTimeout(() => {
            performEnhancedSearch(query);
        }, 300);
    });

    // Keyboard navigation for search
    searchInput.addEventListener('keydown', (e) => {
        handleSearchKeyboard(e, suggestionsContainer);
    });

    // Search options change handlers
    [caseSensitive, useRegex, advancedSearch].forEach(option => {
        if (option) {
            option.addEventListener('change', () => {
                const query = searchInput.value;
                if (query) {
                    performEnhancedSearch(query);
                }
            });
        }
    });

    // Focus management
    searchInput.addEventListener('focus', (e) => {
        a11y.manageFocus().save();
        if (e.target.value.length >= 2) {
            updateSearchSuggestions(e.target.value, suggestionsContainer);
        }
    });

    searchInput.addEventListener('blur', (e) => {
        // Delay hiding suggestions to allow click events
        setTimeout(() => {
            hideSearchSuggestions(suggestionsContainer);
        }, 200);
    });
}

function createSearchSuggestions(searchInput) {
    let container = document.getElementById('search-suggestions');
    
    if (!container) {
        container = document.createElement('div');
        container.id = 'search-suggestions';
        container.className = 'search-suggestions';
        container.setAttribute('role', 'listbox');
        container.setAttribute('aria-label', 'Search suggestions');
        
        searchInput.parentNode.appendChild(container);
        
        // Add ARIA relationship
        searchInput.setAttribute('aria-expanded', 'false');
        searchInput.setAttribute('aria-autocomplete', 'list');
        searchInput.setAttribute('aria-owns', 'search-suggestions');
    }
    
    return container;
}

function updateSearchSuggestions(query, container) {
    try {
        // Get suggestions from search module
        const suggestions = getSearchSuggestions(query);
        
        container.innerHTML = '';
        
        if (suggestions.length === 0) {
            hideSearchSuggestions(container);
            return;
        }
        
        suggestions.forEach((suggestion, index) => {
            const item = document.createElement('div');
            item.className = 'search-suggestion-item';
            item.setAttribute('role', 'option');
            item.setAttribute('aria-selected', 'false');
            item.setAttribute('data-index', index);
            
            item.innerHTML = `
                <span class="suggestion-text">${escapeHtml(suggestion.text)}</span>
                <span class="suggestion-type">${suggestion.type}</span>
                <span class="suggestion-desc">${escapeHtml(suggestion.description)}</span>
            `;
            
            item.addEventListener('click', () => {
                applySuggestion(suggestion);
            });
            
            container.appendChild(item);
        });
        
        showSearchSuggestions(container);
        
    } catch (error) {
        console.error('Error updating search suggestions:', error);
        hideSearchSuggestions(container);
    }
}

function showSearchSuggestions(container) {
    container.style.display = 'block';
    container.querySelector('input').setAttribute('aria-expanded', 'true');
}

function hideSearchSuggestions(container) {
    container.style.display = 'none';
    const input = document.getElementById('search-input');
    if (input) {
        input.setAttribute('aria-expanded', 'false');
    }
    currentSuggestionIndex = -1;
}

function handleSearchKeyboard(event, container) {
    const suggestions = container.querySelectorAll('.search-suggestion-item');
    
    switch (event.key) {
        case 'ArrowDown':
            event.preventDefault();
            currentSuggestionIndex = Math.min(currentSuggestionIndex + 1, suggestions.length - 1);
            updateSuggestionSelection(suggestions);
            break;
            
        case 'ArrowUp':
            event.preventDefault();
            currentSuggestionIndex = Math.max(currentSuggestionIndex - 1, -1);
            updateSuggestionSelection(suggestions);
            break;
            
        case 'Enter':
            if (currentSuggestionIndex >= 0 && suggestions[currentSuggestionIndex]) {
                event.preventDefault();
                suggestions[currentSuggestionIndex].click();
            }
            break;
            
        case 'Escape':
            event.preventDefault();
            hideSearchSuggestions(container);
            break;
            
        case 'Tab':
            hideSearchSuggestions(container);
            break;
    }
}

function updateSuggestionSelection(suggestions) {
    suggestions.forEach((item, index) => {
        const isSelected = index === currentSuggestionIndex;
        item.setAttribute('aria-selected', isSelected);
        item.classList.toggle('selected', isSelected);
        
        if (isSelected) {
            item.scrollIntoView({ block: 'nearest' });
        }
    });
}

function applySuggestion(suggestion) {
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.value = suggestion.text;
        
        // Apply suggestion type-specific options
        switch (suggestion.type) {
            case 'pattern':
                const useRegex = document.getElementById('use-regex');
                if (useRegex) useRegex.checked = true;
                break;
            case 'advanced':
                const advancedSearch = document.getElementById('advanced-search');
                if (advancedSearch) advancedSearch.checked = true;
                break;
        }
        
        performEnhancedSearch(suggestion.text);
        hideSearchSuggestions(searchInput.parentNode.querySelector('.search-suggestions'));
    }
}

function performEnhancedSearch(query) {
    try {
        const caseSensitive = document.getElementById('case-sensitive')?.checked || false;
        const useRegex = document.getElementById('use-regex')?.checked || false;
        const useAdvanced = document.getElementById('advanced-search')?.checked || false;
        
        let results;
        
        if (useAdvanced) {
            // Use advanced search from search.js
            results = window.advancedSearch ? window.advancedSearch(query, {
                fuzzyMatching: true,
                semanticSearch: true,
                patternMatching: true,
                maxResults: 100
            }) : null;
            
            if (results) {
                updateTransactionsDisplay(results.results, query, 'advanced');
                a11y.announceSearchResults(results.totalFound, query);
                return;
            }
        }
        
        // Fallback to regular search
        const searchOptions = {
            caseSensitive,
            useRegex,
            searchFields: ['description', 'category'],
            highlightMatches: true,
            sortResults: true
        };
        
        results = searchAndFilter({
            searchQuery: query,
            caseSensitive
        });
        
        updateTransactionsDisplay(results.transactions, query, 'standard');
        a11y.announceSearchResults(results.totalResults, query);
        
    } catch (error) {
        console.error('Enhanced search error:', error);
        a11y.announce('Search error occurred', 'alert');
        
        // Fallback to basic display
        updateTransactionsList();
    }
}

function updateTransactionsDisplay(transactions, query, searchType) {
    try {
        // Update the transactions list with search results
        if (currentView === 'table') {
            updateTransactionsTable(transactions, query ? compileRegex(query) : null);
        } else {
            updateTransactionsCards(transactions, query ? compileRegex(query) : null);
        }
        
        // Update result count in UI
        const resultCount = document.getElementById('result-count');
        if (resultCount) {
            const message = query 
                ? `${transactions.length} result${transactions.length === 1 ? '' : 's'} for "${query}"`
                : `${transactions.length} transaction${transactions.length === 1 ? '' : 's'}`;
            resultCount.textContent = message;
            resultCount.setAttribute('aria-live', 'polite');
        }
        
        // Update search status
        const searchStatus = document.getElementById('search-status');
        if (searchStatus) {
            const statusText = searchType === 'advanced' 
                ? `Advanced search: ${transactions.length} results`
                : `Search: ${transactions.length} results`;
            searchStatus.textContent = statusText;
        }
        
    } catch (error) {
        console.error('Error updating transactions display:', error);
        showMessage('Error displaying search results', 'error');
    }
}

// Helper function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Make search functions available globally for fallback
if (typeof window !== 'undefined') {
    window.performEnhancedSearch = performEnhancedSearch;
    window.getSearchSuggestions = getSearchSuggestions;
}

// Initialize UI
export function initializeUI() {
    if (isInitialized) {
        return;
    }
    
    try {
        console.log('Initializing UI...');
        
        setupNavigation();
        setupForms();
        
        // Initial data load
        updateDashboard();
        updateTransactionsList();
        updateSettings();
        
        // Set up responsive view detection
        const mediaQuery = window.matchMedia('(max-width: 767px)');
        const handleViewChange = (e) => {
            if (e.matches) {
                // Mobile view - show cards
                currentView = 'cards';
                document.getElementById('transactions-table').style.display = 'none';
                document.getElementById('transactions-cards').style.display = 'block';
            } else {
                // Desktop view - show table
                currentView = 'table';
                document.getElementById('transactions-table').style.display = 'table';
                document.getElementById('transactions-cards').style.display = 'none';
            }
        };
        
        mediaQuery.addListener(handleViewChange);
        handleViewChange(mediaQuery); // Initial check
        
        isInitialized = true;
        console.log('UI initialized successfully');
        
    } catch (error) {
        console.error('Failed to initialize UI:', error);
        throw error;
    }
}
