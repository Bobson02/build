// Search and Filter Module
import { getTransactions, updateFilters, getFilters } from './state.js';

let isInitialized = false;

// Safe regex compiler
export function compileRegex(input, flags = 'gi') {
    try {
        if (!input || typeof input !== 'string') {
            return null;
        }
        
        // Clean and validate input
        const cleanInput = input.trim();
        if (cleanInput.length === 0) {
            return null;
        }
        
        // Prevent potentially dangerous patterns
        const dangerousPatterns = [
            /\(\?\=.*\?\=.*\?\=/, // Multiple lookaheads that could cause catastrophic backtracking
            /\*\+/, // Nested quantifiers
            /\+\*/, // Nested quantifiers
            /\{\d+,\d*\}\*/, // Quantifier followed by star
        ];
        
        for (const dangerous of dangerousPatterns) {
            if (dangerous.test(cleanInput)) {
                console.warn('Potentially dangerous regex pattern detected');
                return null;
            }
        }
        
        return new RegExp(cleanInput, flags);
    } catch (error) {
        console.warn('Invalid regex pattern:', error.message);
        return null;
    }
}

// Highlight matches in text
export function highlight(text, regex) {
    if (!text || !regex || typeof text !== 'string') {
        return text;
    }
    
    try {
        // Escape HTML to prevent XSS
        const escapeHtml = (str) => {
            const div = document.createElement('div');
            div.textContent = str;
            return div.innerHTML;
        };
        
        const escapedText = escapeHtml(text);
        
        // Apply highlighting
        return escapedText.replace(regex, (match) => {
            const escapedMatch = escapeHtml(match);
            return `<mark>${escapedMatch}</mark>`;
        });
    } catch (error) {
        console.error('Error highlighting text:', error);
        return text;
    }
}

// Search transactions
export function searchTransactions(searchQuery, caseSensitive = false) {
    try {
        const transactions = getTransactions();
        
        if (!searchQuery || searchQuery.trim().length === 0) {
            return transactions;
        }
        
        const flags = caseSensitive ? 'g' : 'gi';
        const regex = compileRegex(searchQuery, flags);
        
        if (!regex) {
            console.warn('Invalid search pattern, returning all transactions');
            return transactions;
        }
        
        return transactions.filter(transaction => {
            // Search in description, category, and amount (as string)
            const searchableText = [
                transaction.description,
                transaction.category,
                transaction.amount.toString(),
                transaction.date
            ].join(' ');
            
            return regex.test(searchableText);
        });
    } catch (error) {
        console.error('Error searching transactions:', error);
        return getTransactions();
    }
}

// Filter transactions by category
export function filterByCategory(category) {
    try {
        const transactions = getTransactions();
        
        if (!category || category === 'all') {
            return transactions;
        }
        
        return transactions.filter(transaction => 
            transaction.category.toLowerCase() === category.toLowerCase()
        );
    } catch (error) {
        console.error('Error filtering by category:', error);
        return getTransactions();
    }
}

// Sort transactions
export function sortTransactions(transactions, sortBy, direction = 'desc') {
    try {
        const sorted = [...transactions];
        
        sorted.sort((a, b) => {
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
                case 'createdAt':
                    comparison = new Date(a.createdAt) - new Date(b.createdAt);
                    break;
                default:
                    comparison = new Date(a.createdAt) - new Date(b.createdAt);
            }
            
            return direction === 'desc' ? -comparison : comparison;
        });
        
        return sorted;
    } catch (error) {
        console.error('Error sorting transactions:', error);
        return transactions;
    }
}

// Combined search and filter function
export function searchAndFilter(options = {}) {
    try {
        const {
            searchQuery = '',
            category = 'all',
            sortBy = 'date',
            sortDirection = 'desc',
            caseSensitive = false
        } = options;
        
        let results = getTransactions();
        
        // Apply category filter first
        if (category && category !== 'all') {
            results = filterByCategory(category);
        }
        
        // Apply search filter
        if (searchQuery && searchQuery.trim().length > 0) {
            const flags = caseSensitive ? 'g' : 'gi';
            const regex = compileRegex(searchQuery, flags);
            
            if (regex) {
                results = results.filter(transaction => {
                    const searchableText = [
                        transaction.description,
                        transaction.category,
                        transaction.amount.toString(),
                        transaction.date
                    ].join(' ');
                    
                    return regex.test(searchableText);
                });
            }
        }
        
        // Sort results
        results = sortTransactions(results, sortBy, sortDirection);
        
        // Update filters in state
        updateFilters({
            search: searchQuery,
            category: category,
            sortBy: sortBy,
            sortDirection: sortDirection
        });
        
        return {
            transactions: results,
            searchQuery: searchQuery,
            regex: searchQuery ? compileRegex(searchQuery, caseSensitive ? 'g' : 'gi') : null,
            totalResults: results.length,
            hasFilter: searchQuery.length > 0 || category !== 'all'
        };
    } catch (error) {
        console.error('Error in search and filter:', error);
        return {
            transactions: getTransactions(),
            searchQuery: '',
            regex: null,
            totalResults: 0,
            hasFilter: false,
            error: error.message
        };
    }
}

// Predefined search patterns for quick access
export const QUICK_SEARCH_PATTERNS = {
    // Financial patterns
    largeAmounts: {
        pattern: '([1-9]\\d{2,})(\\.\\d{2})?',
        description: 'Amounts over $100',
        example: '250.50, 1500'
    },
    
    smallAmounts: {
        pattern: '^([1-9]|[1-9]\\d)(\\.\\d{2})?$',
        description: 'Amounts under $100',
        example: '5.50, 25.99'
    },
    
    roundAmounts: {
        pattern: '\\b\\d+\\.00\\b',
        description: 'Round dollar amounts',
        example: '10.00, 50.00'
    },
    
    centsPresent: {
        pattern: '\\.\\d{2}\\b',
        description: 'Amounts with cents',
        example: '12.50, 5.99'
    },
    
    // Category patterns
    foodRelated: {
        pattern: '(lunch|dinner|breakfast|coffee|tea|food|restaurant|cafe)',
        description: 'Food and dining expenses',
        example: 'lunch, coffee'
    },
    
    transportRelated: {
        pattern: '(bus|train|taxi|uber|metro|transport|fare)',
        description: 'Transportation expenses',
        example: 'bus fare, uber'
    },
    
    bookRelated: {
        pattern: '(book|textbook|novel|study|library)',
        description: 'Book and study materials',
        example: 'textbook, study guide'
    },
    
    entertainmentRelated: {
        pattern: '(movie|cinema|game|concert|party|entertainment)',
        description: 'Entertainment expenses',
        example: 'movie, concert'
    },
    
    // Date patterns
    weekends: {
        pattern: '2025-(\\d{2})-(0[167]|1[34]|2[01]|2[78])', // Approximate weekend dates
        description: 'Weekend dates (rough estimate)',
        example: 'Saturday/Sunday dates'
    },
    
    currentMonth: {
        pattern: `2025-${String(new Date().getMonth() + 1).padStart(2, '0')}`,
        description: 'Current month transactions',
        example: '2025-11 (November)'
    },
    
    // Advanced patterns with lookaheads and back-references
    duplicateWords: {
        pattern: '\\b(\\w+)\\s+\\1\\b',
        description: 'Duplicate words (back-reference)',
        example: 'coffee coffee'
    },
    
    positiveAmountsLookahead: {
        pattern: '\\b(?=\\d+\\.\\d{2}\\b)\\d+\\.\\d{2}',
        description: 'Amounts with exactly 2 decimal places (positive lookahead)',
        example: '12.50, 25.99'
    },
    
    notZeroAmounts: {
        pattern: '(?!0+\\.00)\\b\\d+\\.\\d{2}\\b',
        description: 'Non-zero amounts (negative lookahead)',
        example: '12.50 (not 0.00)'
    },
    
    futureOrPastDates: {
        pattern: '(?:202[6-9]|20[3-9]\\d)|(?:201[0-9]|202[0-4])',
        description: 'Future or past years (alternation)',
        example: '2026, 2020'
    },
    
    expensiveCategories: {
        pattern: '(?=.*(book|textbook))(?=.*(\\$|\\d{3,}))',
        description: 'Expensive books (multiple positive lookaheads)',
        example: 'textbook costing over $100'
    },
    
    timePatterns: {
        pattern: '\\b\\d{1,2}:\\d{2}\\b',
        description: 'Time patterns in description',
        example: '9:30, 14:15'
    },
    
    abbreviations: {
        pattern: '\\b[A-Z]{2,}\\b',
        description: 'Abbreviations (2+ uppercase letters)',
        example: 'ATM, NYC'
    },

    // Fuzzy matching patterns
    coffeeVariants: {
        pattern: 'c[ao]ff?ee?|latte|espresso|cappuccino',
        description: 'Coffee and variants (fuzzy matching)',
        example: 'coffee, coffe, caffe'
    },

    foodPhonetic: {
        pattern: 'f[ou]+d|meal[sz]?|eat(ing)?|lunch',
        description: 'Food-related phonetic matches',
        example: 'food, foud, meals'
    }
};

// Search suggestions based on transaction data
export function getSearchSuggestions(query = '') {
    try {
        const transactions = getTransactions();
        const suggestions = [];
        
        if (query.length < 2) {
            // Provide default suggestions
            return [
                { type: 'pattern', text: '/coffee/i', description: 'Find coffee-related expenses' },
                { type: 'pattern', text: '\\d{3,}', description: 'Find large amounts (3+ digits)' },
                { type: 'pattern', text: '\\.\\d{2}$', description: 'Find amounts with cents' },
                { type: 'category', text: 'Food', description: 'Show Food category' },
                { type: 'category', text: 'Transport', description: 'Show Transport category' }
            ];
        }
        
        // Get unique descriptions, categories, and amounts
        const descriptions = [...new Set(transactions.map(t => t.description.toLowerCase()))];
        const categories = [...new Set(transactions.map(t => t.category))];
        
        // Suggest matching descriptions
        descriptions
            .filter(desc => desc.includes(query.toLowerCase()))
            .slice(0, 3)
            .forEach(desc => {
                suggestions.push({
                    type: 'description',
                    text: desc,
                    description: 'Search description'
                });
            });
        
        // Suggest matching categories
        categories
            .filter(cat => cat.toLowerCase().includes(query.toLowerCase()))
            .slice(0, 3)
            .forEach(cat => {
                suggestions.push({
                    type: 'category',
                    text: cat,
                    description: 'Filter by category'
                });
            });
        
        // Suggest relevant patterns
        Object.entries(QUICK_SEARCH_PATTERNS)
            .filter(([name, pattern]) => 
                name.toLowerCase().includes(query.toLowerCase()) ||
                pattern.description.toLowerCase().includes(query.toLowerCase())
            )
            .slice(0, 2)
            .forEach(([name, pattern]) => {
                suggestions.push({
                    type: 'pattern',
                    text: pattern.pattern,
                    description: pattern.description
                });
            });
        
        return suggestions.slice(0, 8); // Limit to 8 suggestions
    } catch (error) {
        console.error('Error generating search suggestions:', error);
        return [];
    }
}

// Advanced search with fuzzy matching and semantic analysis
export function advancedSearch(query, options = {}) {
    try {
        const defaultOptions = {
            fuzzyMatching: true,
            semanticSearch: true,
            patternMatching: true,
            maxResults: 50,
            threshold: 0.6,
            ...options
        };

        const transactions = getTransactions();
        let results = [];

        // Fuzzy matching using Levenshtein distance
        if (defaultOptions.fuzzyMatching) {
            results = results.concat(performFuzzySearch(transactions, query, defaultOptions.threshold));
        }

        // Pattern-based search
        if (defaultOptions.patternMatching) {
            results = results.concat(performPatternSearch(transactions, query));
        }

        // Semantic search based on category relationships
        if (defaultOptions.semanticSearch) {
            results = results.concat(performSemanticSearch(transactions, query));
        }

        // Remove duplicates and sort by relevance
        const uniqueResults = removeDuplicates(results);
        const sortedResults = sortByRelevance(uniqueResults, query);

        return {
            results: sortedResults.slice(0, defaultOptions.maxResults),
            totalFound: uniqueResults.length,
            searchType: 'advanced',
            fuzzyMatches: defaultOptions.fuzzyMatching,
            semanticMatches: defaultOptions.semanticSearch,
            query: query
        };

    } catch (error) {
        console.error('Advanced search error:', error);
        return {
            results: [],
            totalFound: 0,
            searchType: 'advanced',
            error: error.message
        };
    }
}

// Fuzzy matching using Levenshtein distance
function performFuzzySearch(transactions, query, threshold = 0.6) {
    const results = [];
    const queryLower = query.toLowerCase();

    transactions.forEach(transaction => {
        // Check description fuzzy match
        const descSimilarity = calculateSimilarity(queryLower, transaction.description.toLowerCase());
        const categorySimilarity = calculateSimilarity(queryLower, transaction.category.toLowerCase());

        if (descSimilarity >= threshold || categorySimilarity >= threshold) {
            results.push({
                ...transaction,
                relevanceScore: Math.max(descSimilarity, categorySimilarity),
                matchType: 'fuzzy'
            });
        }
    });

    return results;
}

// Pattern-based search with advanced regex
function performPatternSearch(transactions, query) {
    const results = [];

    // Try each predefined pattern
    for (const [patternName, patternData] of Object.entries(QUICK_SEARCH_PATTERNS)) {
        try {
            const regex = compileRegex(patternData.pattern, 'gi');
            if (regex && regex.test(query)) {
                // Query matches pattern description, search transactions with this pattern
                transactions.forEach(transaction => {
                    const searchText = `${transaction.description} ${transaction.category} ${transaction.amount}`;
                    if (regex.test(searchText)) {
                        results.push({
                            ...transaction,
                            relevanceScore: 0.8,
                            matchType: 'pattern',
                            patternName: patternName
                        });
                    }
                });
            }
        } catch (error) {
            console.warn(`Pattern ${patternName} failed:`, error);
        }
    }

    return results;
}

// Semantic search based on category relationships
function performSemanticSearch(transactions, query) {
    const results = [];
    const semanticGroups = {
        food: ['food', 'lunch', 'dinner', 'breakfast', 'coffee', 'tea', 'restaurant', 'cafe', 'snack', 'meal'],
        transport: ['bus', 'train', 'taxi', 'uber', 'metro', 'transport', 'fare', 'ride', 'travel'],
        books: ['book', 'textbook', 'novel', 'study', 'library', 'reading', 'literature'],
        entertainment: ['movie', 'cinema', 'game', 'concert', 'party', 'fun', 'entertainment', 'music'],
        utilities: ['electric', 'water', 'internet', 'phone', 'bill', 'utility'],
        health: ['doctor', 'medicine', 'pharmacy', 'health', 'medical', 'hospital'],
        shopping: ['clothes', 'shopping', 'store', 'purchase', 'buy', 'mall']
    };

    const queryLower = query.toLowerCase();

    // Find semantic group for query
    let queryGroup = null;
    for (const [group, keywords] of Object.entries(semanticGroups)) {
        if (keywords.some(keyword => queryLower.includes(keyword) || keyword.includes(queryLower))) {
            queryGroup = group;
            break;
        }
    }

    if (queryGroup) {
        const groupKeywords = semanticGroups[queryGroup];
        
        transactions.forEach(transaction => {
            const transactionText = `${transaction.description} ${transaction.category}`.toLowerCase();
            const semanticMatch = groupKeywords.some(keyword => 
                transactionText.includes(keyword)
            );

            if (semanticMatch) {
                results.push({
                    ...transaction,
                    relevanceScore: 0.7,
                    matchType: 'semantic',
                    semanticGroup: queryGroup
                });
            }
        });
    }

    return results;
}

// Calculate string similarity using Levenshtein distance
function calculateSimilarity(str1, str2) {
    const matrix = Array(str2.length + 1).fill().map(() => Array(str1.length + 1).fill(0));

    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;

    for (let j = 1; j <= str2.length; j++) {
        for (let i = 1; i <= str1.length; i++) {
            const substitutionCost = str1[i - 1] === str2[j - 1] ? 0 : 1;
            matrix[j][i] = Math.min(
                matrix[j - 1][i] + 1,      // deletion
                matrix[j][i - 1] + 1,      // insertion
                matrix[j - 1][i - 1] + substitutionCost  // substitution
            );
        }
    }

    const maxLength = Math.max(str1.length, str2.length);
    return (maxLength - matrix[str2.length][str1.length]) / maxLength;
}

// Remove duplicate transactions from results
function removeDuplicates(results) {
    const seen = new Set();
    return results.filter(transaction => {
        if (seen.has(transaction.id)) {
            return false;
        }
        seen.add(transaction.id);
        return true;
    });
}

// Sort results by relevance score
function sortByRelevance(results, query) {
    return results.sort((a, b) => {
        // Primary sort by relevance score
        if (b.relevanceScore !== a.relevanceScore) {
            return b.relevanceScore - a.relevanceScore;
        }

        // Secondary sort by match type preference
        const typeOrder = { exact: 3, fuzzy: 2, semantic: 1, pattern: 0 };
        const aTypeScore = typeOrder[a.matchType] || 0;
        const bTypeScore = typeOrder[b.matchType] || 0;
        
        if (bTypeScore !== aTypeScore) {
            return bTypeScore - aTypeScore;
        }

        // Tertiary sort by date (newest first)
        return new Date(b.createdAt) - new Date(a.createdAt);
    });
}

// Initialize search module
export function initializeSearch() {
    if (isInitialized) {
        return;
    }
    
    try {
        console.log('Initializing search module...');
        
        // Test regex compilation with sample patterns
        const testPatterns = [
            'test',
            '\\d+',
            '[a-z]+',
            '(food|drink)',
            '\\b\\w+\\b'
        ];
        
        for (const pattern of testPatterns) {
            const regex = compileRegex(pattern);
            if (!regex) {
                console.warn(`Failed to compile test pattern: ${pattern}`);
            }
        }
        
        // Test highlighting function
        const highlightTest = highlight('test text', compileRegex('test'));
        if (!highlightTest.includes('<mark>')) {
            console.warn('Highlighting function may not be working correctly');
        }
        
        isInitialized = true;
        console.log('Search module initialized successfully');
        console.log('Available quick search patterns:', Object.keys(QUICK_SEARCH_PATTERNS).length);
        
    } catch (error) {
        console.error('Failed to initialize search module:', error);
        throw error;
    }
}
