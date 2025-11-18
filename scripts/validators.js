// Regex Validation Module
let isInitialized = false;

// Validation patterns and their descriptions
export const VALIDATION_PATTERNS = {
    // Description: No leading/trailing spaces, no consecutive spaces
    description: {
        pattern: /^\S(?:.*\S)?$/,
        message: 'No leading/trailing spaces allowed, and no consecutive spaces',
        test: (value) => {
            if (!value || typeof value !== 'string') return false;
            // Check for leading/trailing spaces
            if (value !== value.trim()) return false;
            // Check for consecutive spaces
            if (/\s{2,}/.test(value)) return false;
            return VALIDATION_PATTERNS.description.pattern.test(value);
        }
    },

    // Amount: Positive number with up to 2 decimal places
    amount: {
        pattern: /^(0|[1-9]\d*)(\.\d{1,2})?$/,
        message: 'Must be a positive number with up to 2 decimal places (e.g., 10.50)',
        test: (value) => {
            if (!value) return false;
            const str = value.toString();
            if (!VALIDATION_PATTERNS.amount.pattern.test(str)) return false;
            const num = parseFloat(str);
            return !isNaN(num) && num >= 0;
        }
    },

    // Date: YYYY-MM-DD format
    date: {
        pattern: /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
        message: 'Must be in YYYY-MM-DD format',
        test: (value) => {
            if (!value || typeof value !== 'string') return false;
            if (!VALIDATION_PATTERNS.date.pattern.test(value)) return false;
            // Additional check: valid date
            const date = new Date(value);
            return date.toISOString().split('T')[0] === value;
        }
    },

    // Category: Letters, spaces, and hyphens only
    category: {
        pattern: /^[A-Za-z]+(?:[ -][A-Za-z]+)*$/,
        message: 'Must contain only letters, spaces, and hyphens (e.g., "Food", "Text-Books")',
        test: (value) => {
            if (!value || typeof value !== 'string') return false;
            return VALIDATION_PATTERNS.category.pattern.test(value.trim());
        }
    }
};

// Advanced validation patterns for search and additional features
export const ADVANCED_PATTERNS = {
    // Duplicate words detection (back-reference)
    duplicateWords: {
        pattern: /\b(\w+)\s+\1\b/gi,
        description: 'Detects duplicate words (e.g., "the the")',
        example: 'coffee coffee'
    },

    // Decimal amounts (lookahead)
    decimalAmounts: {
        pattern: /\b\d+(?=\.\d{2}\b)/g,
        description: 'Finds amounts with exactly 2 decimal places',
        example: '12.50, 5.99'
    },

    // Currency detection
    currency: {
        pattern: /\$\d+(?:\.\d{2})?|\d+(?:\.\d{2})?\s*(?:USD|EUR|GBP)/gi,
        description: 'Detects currency amounts',
        example: '$12.50, 15.99 USD'
    },

    // Time patterns
    timePattern: {
        pattern: /\b\d{1,2}:\d{2}\b/g,
        description: 'Finds time patterns (HH:MM)',
        example: '9:30, 14:15'
    },

    // Email addresses
    email: {
        pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
        description: 'Finds email addresses',
        example: 'user@example.com'
    },

    // Beverage keywords (for finance tracker context)
    beverages: {
        pattern: /(coffee|tea|juice|soda|water|drink)/gi,
        description: 'Finds beverage-related keywords',
        example: 'coffee, tea'
    },

    // Food keywords
    food: {
        pattern: /(lunch|dinner|breakfast|snack|meal|food|restaurant|cafe)/gi,
        description: 'Finds food-related keywords',
        example: 'lunch, restaurant'
    },

    // Transport keywords
    transport: {
        pattern: /(bus|train|taxi|uber|lyft|metro|transport|fare|ticket)/gi,
        description: 'Finds transport-related keywords',
        example: 'bus fare, uber'
    }
};

// Validation result interface
class ValidationResult {
    constructor(isValid = false, message = '', pattern = null) {
        this.isValid = isValid;
        this.message = message;
        this.pattern = pattern;
    }
}

// Main validation functions
export function validateField(fieldName, value, customPattern = null) {
    try {
        if (customPattern) {
            return validateWithPattern(value, customPattern);
        }

        const validator = VALIDATION_PATTERNS[fieldName];
        if (!validator) {
            console.warn(`No validator found for field: ${fieldName}`);
            return new ValidationResult(true, '', null);
        }

        const isValid = validator.test(value);
        return new ValidationResult(
            isValid, 
            isValid ? '' : validator.message, 
            validator.pattern
        );
    } catch (error) {
        console.error(`Validation error for field ${fieldName}:`, error);
        return new ValidationResult(false, 'Validation error occurred', null);
    }
}

export function validateWithPattern(value, pattern, flags = 'g') {
    try {
        if (!value) {
            return new ValidationResult(false, 'Value is required', pattern);
        }

        let regex;
        if (pattern instanceof RegExp) {
            regex = pattern;
        } else if (typeof pattern === 'string') {
            regex = new RegExp(pattern, flags);
        } else {
            throw new Error('Pattern must be a RegExp or string');
        }

        const matches = regex.test(value);
        return new ValidationResult(
            matches, 
            matches ? 'Pattern matched' : 'Pattern did not match', 
            regex
        );
    } catch (error) {
        console.error('Pattern validation error:', error);
        return new ValidationResult(false, 'Invalid pattern: ' + error.message, null);
    }
}

// Form validation
export function validateForm(formData) {
    const results = {};
    const errors = [];

    // Validate description
    if (formData.description !== undefined) {
        results.description = validateField('description', formData.description);
        if (!results.description.isValid) {
            errors.push(`Description: ${results.description.message}`);
        }
    }

    // Validate amount
    if (formData.amount !== undefined) {
        results.amount = validateField('amount', formData.amount);
        if (!results.amount.isValid) {
            errors.push(`Amount: ${results.amount.message}`);
        }
    }

    // Validate date
    if (formData.date !== undefined) {
        results.date = validateField('date', formData.date);
        if (!results.date.isValid) {
            errors.push(`Date: ${results.date.message}`);
        }
    }

    // Validate category
    if (formData.category !== undefined) {
        results.category = validateField('category', formData.category);
        if (!results.category.isValid) {
            errors.push(`Category: ${results.category.message}`);
        }
    }

    // Validate custom category if provided
    if (formData.customCategory && formData.customCategory.trim()) {
        results.customCategory = validateField('category', formData.customCategory);
        if (!results.customCategory.isValid) {
            errors.push(`Custom Category: ${results.customCategory.message}`);
        }
    }

    return {
        isValid: errors.length === 0,
        errors,
        results
    };
}

// Real-time validation for form inputs
export function setupFieldValidation(fieldElement, fieldName, errorElement) {
    if (!fieldElement || !errorElement) {
        console.warn('Field or error element not found for validation setup');
        return;
    }

    const validateAndDisplay = () => {
        const result = validateField(fieldName, fieldElement.value);
        
        const formGroup = fieldElement.closest('.form-group');
        if (formGroup) {
            if (result.isValid) {
                formGroup.classList.remove('error');
                errorElement.textContent = '';
                errorElement.setAttribute('aria-hidden', 'true');
            } else {
                formGroup.classList.add('error');
                errorElement.textContent = result.message;
                errorElement.setAttribute('aria-hidden', 'false');
            }
        }
        
        return result;
    };

    // Set up event listeners
    fieldElement.addEventListener('blur', validateAndDisplay);
    fieldElement.addEventListener('input', debounce(validateAndDisplay, 300));
    
    return validateAndDisplay;
}

// Advanced pattern testing
export function testAdvancedPattern(text, patternName) {
    try {
        const pattern = ADVANCED_PATTERNS[patternName];
        if (!pattern) {
            throw new Error(`Pattern ${patternName} not found`);
        }

        const matches = text.match(pattern.pattern) || [];
        return {
            matches,
            count: matches.length,
            pattern: pattern.pattern,
            description: pattern.description
        };
    } catch (error) {
        console.error('Advanced pattern test error:', error);
        return {
            matches: [],
            count: 0,
            pattern: null,
            description: '',
            error: error.message
        };
    }
}

// Get validation examples for help text
export function getValidationExamples() {
    return {
        description: {
            valid: ['Lunch at cafeteria', 'Coffee with friends', 'Bus fare'],
            invalid: [' Leading space', 'Trailing space ', 'Double  spaces']
        },
        amount: {
            valid: ['10.50', '125', '0.99', '1500.00'],
            invalid: ['-5', '10.555', 'abc', '']
        },
        date: {
            valid: ['2025-01-15', '2025-12-31', '2025-02-29'],
            invalid: ['2025-13-01', '2025-01-32', '01/15/2025', 'Jan 15, 2025']
        },
        category: {
            valid: ['Food', 'Text-Books', 'Entertainment', 'Public Transport'],
            invalid: ['Food123', 'Food!', 'Food & Drinks', '']
        }
    };
}

// Utility function: Debounce
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func.apply(this, args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Initialize validation module
export function initializeValidation() {
    if (isInitialized) {
        return;
    }

    try {
        console.log('Initializing validation module...');

        // Test all patterns to ensure they're valid
        for (const [name, pattern] of Object.entries(VALIDATION_PATTERNS)) {
            try {
                // Test pattern compilation
                if (pattern.pattern instanceof RegExp) {
                    pattern.pattern.test('test');
                }
            } catch (error) {
                console.error(`Invalid pattern for ${name}:`, error);
            }
        }

        // Test advanced patterns
        for (const [name, pattern] of Object.entries(ADVANCED_PATTERNS)) {
            try {
                if (pattern.pattern instanceof RegExp) {
                    pattern.pattern.test('test');
                }
            } catch (error) {
                console.error(`Invalid advanced pattern for ${name}:`, error);
            }
        }

        isInitialized = true;
        console.log('Validation module initialized successfully');
        console.log('Available patterns:', Object.keys(VALIDATION_PATTERNS));
        console.log('Available advanced patterns:', Object.keys(ADVANCED_PATTERNS));

    } catch (error) {
        console.error('Failed to initialize validation module:', error);
        throw error;
    }
}

// Export validation class for testing
export { ValidationResult };
