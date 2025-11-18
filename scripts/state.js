// Application State Management
import { load, save, loadSettings, saveSettings, importData, exportData, clear } from './storage.js';

// Application state
const state = {
    transactions: [],
    settings: {},
    currentEditId: null,
    isLoading: false,
    filters: {
        search: '',
        category: '',
        sortBy: 'date',
        sortDirection: 'desc'
    }
};

// State getters
export const getState = () => ({ ...state });
export const getTransactions = () => [...state.transactions];
export const getSettings = () => ({ ...state.settings });
export const getCurrentEditId = () => state.currentEditId;
export const getFilters = () => ({ ...state.filters });

// Generate unique ID for transactions
function generateId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2);
    return `txn_${timestamp}_${random}`;
}

// Transaction management
export function addTransaction(transactionData) {
    try {
        const now = new Date().toISOString();
        const newTransaction = {
            id: generateId(),
            ...transactionData,
            amount: parseFloat(transactionData.amount),
            createdAt: now,
            updatedAt: now
        };

        // Validate transaction
        if (!validateTransactionData(newTransaction)) {
            throw new Error('Invalid transaction data');
        }

        // Add to state
        state.transactions.push(newTransaction);
        
        // Sort transactions by date (newest first)
        sortTransactions();
        
        // Save to storage
        if (!save(state.transactions)) {
            throw new Error('Failed to save transaction');
        }

        console.log('Transaction added:', newTransaction);
        return newTransaction;
    } catch (error) {
        console.error('Error adding transaction:', error);
        throw error;
    }
}

export function updateTransaction(id, updates) {
    try {
        const index = state.transactions.findIndex(t => t.id === id);
        if (index === -1) {
            throw new Error('Transaction not found');
        }

        const updatedTransaction = {
            ...state.transactions[index],
            ...updates,
            amount: typeof updates.amount === 'string' ? parseFloat(updates.amount) : updates.amount,
            updatedAt: new Date().toISOString()
        };

        // Validate updated transaction
        if (!validateTransactionData(updatedTransaction)) {
            throw new Error('Invalid transaction data');
        }

        // Update state
        state.transactions[index] = updatedTransaction;
        
        // Sort transactions
        sortTransactions();
        
        // Save to storage
        if (!save(state.transactions)) {
            throw new Error('Failed to save transaction');
        }

        console.log('Transaction updated:', updatedTransaction);
        return updatedTransaction;
    } catch (error) {
        console.error('Error updating transaction:', error);
        throw error;
    }
}

export function deleteTransaction(id) {
    try {
        const index = state.transactions.findIndex(t => t.id === id);
        if (index === -1) {
            throw new Error('Transaction not found');
        }

        const deletedTransaction = state.transactions[index];
        state.transactions.splice(index, 1);
        
        // Save to storage
        if (!save(state.transactions)) {
            throw new Error('Failed to save changes');
        }

        console.log('Transaction deleted:', deletedTransaction);
        return deletedTransaction;
    } catch (error) {
        console.error('Error deleting transaction:', error);
        throw error;
    }
}

export function getTransaction(id) {
    return state.transactions.find(t => t.id === id) || null;
}

// Settings management
export function updateSettings(newSettings) {
    try {
        state.settings = { ...state.settings, ...newSettings };
        
        if (!saveSettings(state.settings)) {
            throw new Error('Failed to save settings');
        }

        console.log('Settings updated:', state.settings);
        return state.settings;
    } catch (error) {
        console.error('Error updating settings:', error);
        throw error;
    }
}

// Filter and sort management
export function updateFilters(newFilters) {
    state.filters = { ...state.filters, ...newFilters };
    console.log('Filters updated:', state.filters);
}

export function sortTransactions() {
    const { sortBy, sortDirection } = state.filters;
    
    state.transactions.sort((a, b) => {
        let comparison = 0;
        
        switch (sortBy) {
            case 'date':
                comparison = new Date(a.date) - new Date(b.date);
                break;
            case 'description':
                comparison = a.description.localeCompare(b.description);
                break;
            case 'amount':
                comparison = a.amount - b.amount;
                break;
            case 'category':
                comparison = a.category.localeCompare(b.category);
                break;
            default:
                comparison = new Date(a.createdAt) - new Date(b.createdAt);
        }
        
        return sortDirection === 'desc' ? -comparison : comparison;
    });
}

// Edit state management
export function setCurrentEditId(id) {
    state.currentEditId = id;
    console.log('Edit ID set:', id);
}

export function clearCurrentEditId() {
    state.currentEditId = null;
    console.log('Edit ID cleared');
}

// Loading state
export function setLoading(isLoading) {
    state.isLoading = isLoading;
    console.log('Loading state:', isLoading);
}

// Statistics calculations
export function getStatistics() {
    const transactions = state.transactions;
    const now = new Date();
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    // Basic stats
    const totalCount = transactions.length;
    const totalAmount = transactions.reduce((sum, t) => sum + t.amount, 0);
    
    // Category statistics
    const categoryTotals = {};
    transactions.forEach(t => {
        categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    });
    
    const topCategory = Object.keys(categoryTotals).reduce((a, b) => 
        categoryTotals[a] > categoryTotals[b] ? a : b, 'None');
    
    // Time-based statistics
    const last7DaysAmount = transactions
        .filter(t => new Date(t.date) >= last7Days)
        .reduce((sum, t) => sum + t.amount, 0);
    
    const currentMonthAmount = transactions
        .filter(t => new Date(t.date) >= currentMonth)
        .reduce((sum, t) => sum + t.amount, 0);
    
    // Weekly trend (last 7 days)
    const weeklyTrend = [];
    for (let i = 6; i >= 0; i--) {
        const day = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate());
        const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
        
        const dayAmount = transactions
            .filter(t => {
                const transactionDate = new Date(t.date);
                return transactionDate >= dayStart && transactionDate < dayEnd;
            })
            .reduce((sum, t) => sum + t.amount, 0);
        
        weeklyTrend.push({
            date: dayStart.toISOString().split('T')[0],
            amount: dayAmount
        });
    }
    
    // Budget calculation
    const budget = state.settings.monthlyBudget || 0;
    const budgetUsed = currentMonthAmount;
    const budgetRemaining = Math.max(0, budget - budgetUsed);
    const budgetPercentage = budget > 0 ? Math.min(100, (budgetUsed / budget) * 100) : 0;
    
    return {
        totalCount,
        totalAmount,
        topCategory,
        last7DaysAmount,
        currentMonthAmount,
        weeklyTrend,
        categoryTotals,
        budget: {
            total: budget,
            used: budgetUsed,
            remaining: budgetRemaining,
            percentage: budgetPercentage,
            isOverBudget: budgetUsed > budget
        }
    };
}

// Data validation
function validateTransactionData(transaction) {
    if (!transaction || typeof transaction !== 'object') {
        return false;
    }
    
    // Required fields
    const requiredFields = ['description', 'amount', 'category', 'date'];
    for (const field of requiredFields) {
        if (!(field in transaction) || transaction[field] === null || transaction[field] === undefined) {
            console.error(`Missing required field: ${field}`);
            return false;
        }
    }
    
    // Type validation
    if (typeof transaction.description !== 'string' || transaction.description.trim().length === 0) {
        console.error('Invalid description');
        return false;
    }
    
    if (typeof transaction.amount !== 'number' || isNaN(transaction.amount) || transaction.amount < 0) {
        console.error('Invalid amount');
        return false;
    }
    
    if (typeof transaction.category !== 'string' || transaction.category.trim().length === 0) {
        console.error('Invalid category');
        return false;
    }
    
    // Date validation
    if (typeof transaction.date !== 'string' || isNaN(Date.parse(transaction.date))) {
        console.error('Invalid date');
        return false;
    }
    
    return true;
}

// Initialize application state
export function initializeApp() {
    try {
        console.log('Initializing application state...');
        
        // Load settings
        state.settings = loadSettings();
        console.log('Settings loaded:', state.settings);
        
        // Load transactions
        state.transactions = load();
        console.log(`Loaded ${state.transactions.length} transactions`);
        
        // Sort transactions
        sortTransactions();
        
        console.log('Application state initialized successfully');
        
        // Return state for testing
        return state;
    } catch (error) {
        console.error('Failed to initialize application state:', error);
        throw error;
    }
}

// Import/Export functionality
export function importTransactions(jsonData) {
    try {
        const result = importData(jsonData);
        
        if (result.success) {
            // Reload state
            state.transactions = load();
            state.settings = loadSettings();
            sortTransactions();
        }
        
        return result;
    } catch (error) {
        console.error('Error importing transactions:', error);
        throw error;
    }
}

export function exportTransactions() {
    try {
        return exportData();
    } catch (error) {
        console.error('Error exporting transactions:', error);
        throw error;
    }
}

export function clearAllData() {
    try {
        if (!clear()) {
            throw new Error('Failed to clear storage');
        }
        
        // Reset state
        state.transactions = [];
        state.settings = loadSettings();
        state.currentEditId = null;
        state.filters = {
            search: '',
            category: '',
            sortBy: 'date',
            sortDirection: 'desc'
        };
        
        console.log('All data cleared');
        return true;
    } catch (error) {
        console.error('Error clearing all data:', error);
        throw error;
    }
}
