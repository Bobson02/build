// Local Storage Management Module
const STORAGE_KEY = 'finance-tracker-data';
const SETTINGS_KEY = 'finance-tracker-settings';
const VERSION = '1.0.0';

let isInitialized = false;

// Default settings
const DEFAULT_SETTINGS = {
    baseCurrency: 'USD',
    exchangeRates: {
        EUR: 1.0850,
        GBP: 1.2650
    },
    monthlyBudget: 1000,
    categories: ['Food', 'Books', 'Transport', 'Entertainment', 'Fees', 'Other'],
    version: VERSION
};

// Storage interface
export const storage = {
    // Load data from localStorage
    load() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            if (!data) {
                return [];
            }
            
            const parsed = JSON.parse(data);
            
            // Validate data structure
            if (!Array.isArray(parsed)) {
                console.warn('Invalid data format, returning empty array');
                return [];
            }
            
            // Validate each transaction
            return parsed.filter(item => this.validateTransaction(item));
        } catch (error) {
            console.error('Error loading data from localStorage:', error);
            return [];
        }
    },

    // Save data to localStorage
    save(data) {
        try {
            if (!Array.isArray(data)) {
                throw new Error('Data must be an array');
            }
            
            // Validate all transactions before saving
            const validData = data.filter(item => this.validateTransaction(item));
            
            if (validData.length !== data.length) {
                console.warn(`Filtered out ${data.length - validData.length} invalid transactions`);
            }
            
            localStorage.setItem(STORAGE_KEY, JSON.stringify(validData));
            return true;
        } catch (error) {
            console.error('Error saving data to localStorage:', error);
            return false;
        }
    },

    // Load settings
    loadSettings() {
        try {
            const settings = localStorage.getItem(SETTINGS_KEY);
            if (!settings) {
                return { ...DEFAULT_SETTINGS };
            }
            
            const parsed = JSON.parse(settings);
            
            // Merge with defaults to handle missing properties
            return {
                ...DEFAULT_SETTINGS,
                ...parsed
            };
        } catch (error) {
            console.error('Error loading settings:', error);
            return { ...DEFAULT_SETTINGS };
        }
    },

    // Save settings
    saveSettings(settings) {
        try {
            const settingsToSave = {
                ...DEFAULT_SETTINGS,
                ...settings,
                version: VERSION
            };
            
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(settingsToSave));
            return true;
        } catch (error) {
            console.error('Error saving settings:', error);
            return false;
        }
    },

    // Validate transaction structure
    validateTransaction(transaction) {
        if (!transaction || typeof transaction !== 'object') {
            return false;
        }
        
        const required = ['id', 'description', 'amount', 'category', 'date', 'createdAt', 'updatedAt'];
        
        for (const field of required) {
            if (!(field in transaction)) {
                console.warn(`Transaction missing required field: ${field}`, transaction);
                return false;
            }
        }
        
        // Validate data types
        if (typeof transaction.id !== 'string' || transaction.id.length === 0) {
            return false;
        }
        
        if (typeof transaction.description !== 'string' || transaction.description.length === 0) {
            return false;
        }
        
        if (typeof transaction.amount !== 'number' || transaction.amount < 0) {
            return false;
        }
        
        if (typeof transaction.category !== 'string' || transaction.category.length === 0) {
            return false;
        }
        
        // Validate date formats
        if (!this.isValidDate(transaction.date) || 
            !this.isValidDate(transaction.createdAt) || 
            !this.isValidDate(transaction.updatedAt)) {
            return false;
        }
        
        return true;
    },

    // Validate date string
    isValidDate(dateString) {
        if (typeof dateString !== 'string') {
            return false;
        }
        
        const date = new Date(dateString);
        return date instanceof Date && !isNaN(date.getTime());
    },

    // Export data as JSON
    exportData() {
        try {
            const data = this.load();
            const settings = this.loadSettings();
            
            const exportObject = {
                version: VERSION,
                exportDate: new Date().toISOString(),
                transactions: data,
                settings: settings
            };
            
            return JSON.stringify(exportObject, null, 2);
        } catch (error) {
            console.error('Error exporting data:', error);
            return null;
        }
    },

    // Import data from JSON
    importData(jsonString) {
        try {
            const parsed = JSON.parse(jsonString);
            
            // Validate import structure
            if (!parsed.transactions || !Array.isArray(parsed.transactions)) {
                throw new Error('Invalid import format: missing transactions array');
            }
            
            // Validate transactions
            const validTransactions = parsed.transactions.filter(t => this.validateTransaction(t));
            
            if (validTransactions.length === 0) {
                throw new Error('No valid transactions found in import data');
            }
            
            // Import transactions
            const success = this.save(validTransactions);
            
            if (!success) {
                throw new Error('Failed to save imported transactions');
            }
            
            // Import settings if available
            if (parsed.settings && typeof parsed.settings === 'object') {
                this.saveSettings(parsed.settings);
            }
            
            return {
                success: true,
                imported: validTransactions.length,
                skipped: parsed.transactions.length - validTransactions.length
            };
        } catch (error) {
            console.error('Error importing data:', error);
            return {
                success: false,
                error: error.message
            };
        }
    },

    // Clear all data
    clear() {
        try {
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem(SETTINGS_KEY);
            return true;
        } catch (error) {
            console.error('Error clearing data:', error);
            return false;
        }
    },

    // Get storage size information
    getStorageInfo() {
        try {
            const data = localStorage.getItem(STORAGE_KEY) || '';
            const settings = localStorage.getItem(SETTINGS_KEY) || '';
            
            return {
                dataSize: new Blob([data]).size,
                settingsSize: new Blob([settings]).size,
                totalSize: new Blob([data + settings]).size,
                transactionCount: this.load().length
            };
        } catch (error) {
            console.error('Error getting storage info:', error);
            return {
                dataSize: 0,
                settingsSize: 0,
                totalSize: 0,
                transactionCount: 0
            };
        }
    }
};

// Initialize storage
export function initializeStorage() {
    if (isInitialized) {
        return;
    }
    
    try {
        // Test localStorage availability
        if (!window.localStorage) {
            throw new Error('localStorage not available');
        }
        
        // Test localStorage functionality
        const testKey = '__storage_test__';
        localStorage.setItem(testKey, 'test');
        localStorage.removeItem(testKey);
        
        // Initialize default settings if not present
        const settings = storage.loadSettings();
        storage.saveSettings(settings);
        
        isInitialized = true;
        console.log('Storage module initialized successfully');
        
        // Log storage info
        const info = storage.getStorageInfo();
        console.log('Storage info:', info);
        
    } catch (error) {
        console.error('Failed to initialize storage:', error);
        throw new Error('Storage initialization failed: ' + error.message);
    }
}

// Export storage functions
export const {
    load,
    save,
    loadSettings,
    saveSettings,
    validateTransaction,
    exportData,
    importData,
    clear,
    getStorageInfo
} = storage;
