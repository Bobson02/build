// Main application entry point - Enhanced with Learning Outcomes
import { initializeApp } from './state.js';
import { initializeUI } from './ui.js';
import { initializeSearch, advancedSearch, getSearchSuggestions, compileRegex } from './search.js';
import { initializeValidation, VALIDATION_PATTERNS, ADVANCED_PATTERNS, testAdvancedPattern } from './validators.js';
import { initializeStorage } from './storage.js';

// Global performance monitoring
const performanceMetrics = {
    startTime: Date.now(),
    moduleLoadTimes: {},
    searchPerformance: []
};

// Initialize the application with enhanced error handling and accessibility
document.addEventListener('DOMContentLoaded', async () => {
    console.log('DOM loaded, initializing Finance Tracker with advanced features...');
    
    // Show loading state
    showLoadingState(true);
    
    try {
        // Initialize modules in optimal order with performance tracking
        await initializeModulesWithTracking();
        
        // Set up enhanced global error handling
        setupAdvancedErrorHandling();
        
        // Initialize accessibility features
        initializeAccessibilityFeatures();
        
        // Initialize keyboard shortcuts
        initializeKeyboardShortcuts();
        
        // Initialize advanced demo features if on demo page
        if (window.location.pathname.includes('demo.html')) {
            initializeDemoFeatures();
        }
        
        // Announce successful initialization
        announceToScreenReader('Student Finance Tracker loaded successfully. Use Tab to navigate, Alt+S to search.');
        
        console.log('🎉 Student Finance Tracker initialized successfully');
        console.log('📊 Performance metrics:', performanceMetrics);
        
        // Hide loading state
        showLoadingState(false);
        
    } catch (error) {
        console.error('💥 Failed to initialize application:', error);
        showMessage('Failed to load the application. Please refresh the page.', 'error');
        showLoadingState(false);
    }
});

// Enhanced module initialization with performance tracking
async function initializeModulesWithTracking() {
    const modules = [
        { name: 'storage', fn: initializeStorage },
        { name: 'validation', fn: initializeValidation },
        { name: 'search', fn: initializeSearch },
        { name: 'app', fn: initializeApp },
        { name: 'ui', fn: initializeUI }
    ];
    
    for (const module of modules) {
        const startTime = performance.now();
        console.log(`🔄 Initializing ${module.name}...`);
        
        try {
            await module.fn();
            const loadTime = performance.now() - startTime;
            performanceMetrics.moduleLoadTimes[module.name] = loadTime;
            console.log(`✅ ${module.name} initialized in ${loadTime.toFixed(2)}ms`);
        } catch (error) {
            console.error(`❌ Failed to initialize ${module.name}:`, error);
            throw new Error(`Module ${module.name} failed to load: ${error.message}`);
        }
    }
}

// Advanced error handling with user-friendly messages
function setupAdvancedErrorHandling() {
    // Global error handler
    window.addEventListener('error', (event) => {
        console.error('🚨 Global error:', {
            message: event.message,
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno,
            error: event.error
        });
        
        const userMessage = getUserFriendlyErrorMessage(event.error);
        showMessage(userMessage, 'error');
        announceToScreenReader(`Error: ${userMessage}`, 'alert');
    });

    // Unhandled promise rejection handler
    window.addEventListener('unhandledrejection', (event) => {
        console.error('🚨 Unhandled promise rejection:', event.reason);
        
        const userMessage = getUserFriendlyErrorMessage(event.reason);
        showMessage(userMessage, 'error');
        announceToScreenReader(`Error: ${userMessage}`, 'alert');
        
        // Prevent default browser error handling
        event.preventDefault();
    });
}

// Convert technical errors to user-friendly messages
function getUserFriendlyErrorMessage(error) {
    if (!error) return 'An unexpected error occurred.';
    
    const errorMessage = error.message || error.toString();
    
    // Map technical errors to user-friendly messages
    const errorMappings = {
        'Failed to fetch': 'Network connection problem. Please check your internet connection.',
        'JSON.parse': 'Data format error. The file may be corrupted.',
        'localStorage': 'Storage error. Your browser storage may be full.',
        'Permission denied': 'Permission error. Please check your browser settings.',
        'Validation': 'Please check your input and try again.',
        'Network': 'Connection error. Please try again later.'
    };
    
    for (const [key, message] of Object.entries(errorMappings)) {
        if (errorMessage.toLowerCase().includes(key.toLowerCase())) {
            return message;
        }
    }
    
    return 'Something went wrong. Please try refreshing the page.';
}

// Initialize accessibility features
function initializeAccessibilityFeatures() {
    // Add high contrast mode toggle
    const highContrastToggle = document.createElement('button');
    highContrastToggle.innerHTML = '🌓 High Contrast';
    highContrastToggle.className = 'btn btn-secondary';
    highContrastToggle.setAttribute('aria-label', 'Toggle high contrast mode');
    highContrastToggle.style.cssText = 'position: fixed; top: 10px; right: 10px; z-index: 1001;';
    
    highContrastToggle.addEventListener('click', () => {
        document.body.classList.toggle('high-contrast');
        const isHighContrast = document.body.classList.contains('high-contrast');
        announceToScreenReader(`High contrast mode ${isHighContrast ? 'enabled' : 'disabled'}`);
    });
    
    document.body.appendChild(highContrastToggle);
    
    // Add focus visible polyfill for older browsers
    if (!CSS.supports('selector(:focus-visible)')) {
        document.addEventListener('keydown', () => {
            document.body.classList.add('keyboard-navigation');
        });
        document.addEventListener('mousedown', () => {
            document.body.classList.remove('keyboard-navigation');
        });
    }
}

// Keyboard shortcuts for accessibility
function initializeKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Alt + S: Focus search
        if (e.altKey && e.key === 's') {
            e.preventDefault();
            const searchInput = document.getElementById('search-input');
            if (searchInput) {
                searchInput.focus();
                announceToScreenReader('Search focused');
            }
        }
        
        // Alt + D: Go to dashboard
        if (e.altKey && e.key === 'd') {
            e.preventDefault();
            showSection('dashboard');
            announceToScreenReader('Dashboard section opened');
        }
        
        // Alt + T: Go to transactions
        if (e.altKey && e.key === 't') {
            e.preventDefault();
            showSection('transactions');
            announceToScreenReader('Transactions section opened');
        }
        
        // Alt + A: Go to add transaction
        if (e.altKey && e.key === 'a') {
            e.preventDefault();
            showSection('add');
            announceToScreenReader('Add transaction section opened');
        }
        
        // Escape: Close modals
        if (e.key === 'Escape') {
            const openModal = document.querySelector('.modal.active');
            if (openModal) {
                closeModal(openModal);
                announceToScreenReader('Modal closed');
            }
        }
    });
}

// Global utility functions
window.showMessage = function(message, type = 'info') {
    const container = type === 'error' || type === 'warning' 
        ? document.getElementById('alert-messages')
        : document.getElementById('status-messages');
    
    if (container) {
        container.textContent = message;
        
        // Clear message after 5 seconds for info messages
        if (type === 'info' || type === 'success') {
            setTimeout(() => {
                container.textContent = '';
            }, 5000);
        }
    }
    
    // Also log to console
    console.log(`[${type.toUpperCase()}] ${message}`);
};

window.showSection = function(sectionName) {
    try {
        // Hide all sections
        const sections = document.querySelectorAll('.content-section');
        sections.forEach(section => {
            section.classList.remove('active');
        });

        // Show target section
        const targetSection = document.getElementById(`${sectionName}-section`);
        if (targetSection) {
            targetSection.classList.add('active');
            
            // Update navigation
            const navLinks = document.querySelectorAll('.nav-link');
            navLinks.forEach(link => {
                link.classList.remove('active');
                if (link.getAttribute('data-section') === sectionName) {
                    link.classList.add('active');
                }
            });

            // Close mobile menu if open
            const navMenu = document.querySelector('.nav-menu');
            const menuToggle = document.querySelector('.menu-toggle');
            if (navMenu && menuToggle) {
                navMenu.classList.remove('active');
                menuToggle.classList.remove('active');
                menuToggle.setAttribute('aria-expanded', 'false');
            }

            // Announce navigation change
            showMessage(`Navigated to ${sectionName.charAt(0).toUpperCase() + sectionName.slice(1)}`, 'info');
            
            // Focus management
            const sectionTitle = targetSection.querySelector('h2');
            if (sectionTitle) {
                sectionTitle.focus();
            }
        } else {
            throw new Error(`Section ${sectionName} not found`);
        }
    } catch (error) {
        console.error('Error showing section:', error);
        showMessage(`Failed to navigate to ${sectionName}`, 'error');
    }
};

// Enhanced utility functions for advanced features
function announceToScreenReader(message, type = 'status') {
    const liveRegion = document.getElementById(`${type}-live`);
    if (liveRegion) {
        liveRegion.textContent = message;
        setTimeout(() => {
            liveRegion.textContent = '';
        }, 1000);
    }
}

// Loading state management
function showLoadingState(show) {
    let loader = document.getElementById('app-loader');
    
    if (show && !loader) {
        loader = document.createElement('div');
        loader.id = 'app-loader';
        loader.innerHTML = `
            <div class="loading-overlay" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh;">
                <div class="spinner-dots" style="margin-bottom: 1rem;">
                    <div></div>
                    <div></div>
                    <div></div>
                    <div></div>
                </div>
                <p style="color: var(--primary-color); font-size: 1.2rem;">Loading Finance Tracker...</p>
            </div>
        `;
        loader.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(255, 255, 255, 0.95);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 9999;
        `;
        document.body.appendChild(loader);
    } else if (!show && loader) {
        loader.remove();
    }
}

// Demo features initialization
function initializeDemoFeatures() {
    console.log('🎭 Initializing demo features...');
    
    // Make advanced functions globally available for demo
    if (typeof advancedSearch !== 'undefined') {
        window.advancedSearch = advancedSearch;
    }
    if (typeof getSearchSuggestions !== 'undefined') {
        window.getSearchSuggestions = getSearchSuggestions;
    }
    if (typeof compileRegex !== 'undefined') {
        window.compileRegex = compileRegex;
    }
    if (typeof testAdvancedPattern !== 'undefined') {
        window.testAdvancedPattern = testAdvancedPattern;
    }
    if (typeof VALIDATION_PATTERNS !== 'undefined') {
        window.VALIDATION_PATTERNS = VALIDATION_PATTERNS;
    }
    if (typeof ADVANCED_PATTERNS !== 'undefined') {
        window.ADVANCED_PATTERNS = ADVANCED_PATTERNS;
    }
    
    console.log('✨ Demo features loaded');
}

// Performance monitoring
window.getPerformanceMetrics = function() {
    return {
        ...performanceMetrics,
        totalLoadTime: Date.now() - performanceMetrics.startTime,
        memoryUsage: navigator.memory ? {
            used: navigator.memory.usedJSHeapSize,
            total: navigator.memory.totalJSHeapSize,
            limit: navigator.memory.jsHeapSizeLimit
        } : 'Not available'
    };
};

// Export enhanced functions for use in other modules
window.announceToScreenReader = announceToScreenReader;
window.showLoadingState = showLoadingState;
window.getUserFriendlyErrorMessage = getUserFriendlyErrorMessage;

// Development helpers (only in dev mode)
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.protocol === 'file:') {
    window.debugApp = function() {
        console.log('🔍 Debug Information:');
        console.log('Performance Metrics:', window.getPerformanceMetrics ? window.getPerformanceMetrics() : 'Not available');
        console.log('Local Storage Keys:', Object.keys(localStorage));
        console.log('Available Functions:', Object.keys(window).filter(key => typeof window[key] === 'function'));
        
        // Test regex patterns
        if (typeof VALIDATION_PATTERNS !== 'undefined') {
            console.log('Validation Patterns:', Object.keys(VALIDATION_PATTERNS));
        }
        if (typeof ADVANCED_PATTERNS !== 'undefined') {
            console.log('Advanced Patterns:', Object.keys(ADVANCED_PATTERNS));
        }
    };
    
    console.log('🛠️ Development mode active. Use debugApp() for debug info.');
}
