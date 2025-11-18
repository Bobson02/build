# 🏆 Student Finance Tracker - Learning Outcomes Demonstration

A comprehensive web application showcasing advanced web development concepts and accessibility best practices.

## 🌐 **Live Demo**
🔗 **[View Live Application](https://yourusername.github.io/student-finance-tracker/)**

> **Note**: Replace `yourusername` with your actual GitHub username after deployment

## 📚 Learning Outcomes Achieved

### 🔍 **1. Regex: Advanced Pattern Validation & Search**

#### ✨ **Advanced Patterns Implemented:**
- **Positive Lookahead**: `(?=\d+\.\d{2}\b)` - Matches amounts with exactly 2 decimal places
- **Negative Lookahead**: `(?!0+\.00)` - Excludes zero amounts 
- **Back-references**: `\b(\w+)\s+\1\b` - Detects duplicate words like "coffee coffee"
- **Multiple Lookaheads**: `(?=.*(book))(?=.*(\$|\d{3,}))` - Expensive books pattern
- **Complex Alternation**: `(202[6-9]|20[3-9]\d)|201[0-9]` - Future/past year detection

## ✨ Features

### Core Functionality
- ✅ **Transaction Management**: Add, edit, delete financial transactions
- ✅ **Advanced Search**: Regex-powered search with pattern highlighting
- ✅ **Budget Tracking**: Set monthly budgets with visual indicators and alerts
- ✅ **Statistics Dashboard**: Real-time financial insights and trends
- ✅ **Multi-Currency Support**: USD, EUR, GBP with custom exchange rates
- ✅ **Data Persistence**: Local storage with import/export capabilities
- ✅ **Responsive Design**: Mobile-first approach with adaptive layouts

### Advanced Features
- ✅ **Regex Validation**: Input validation with custom patterns
- ✅ **Pattern Highlighting**: Visual search result highlighting
- ✅ **Accessibility**: WCAG 2.1 AA compliant with screen reader support
- ✅ **Keyboard Navigation**: Full keyboard accessibility
- ✅ **Error Handling**: Comprehensive error management and user feedback
- ✅ **Offline Ready**: Works without internet connection

## 🛠 Tech Stack

- **Frontend**: Vanilla HTML5, CSS3, JavaScript (ES6+)
- **Architecture**: Modular ES6 modules
- **Styling**: Custom CSS with CSS Grid and Flexbox
- **Storage**: LocalStorage with JSON serialization
- **Testing**: Custom test suite with regex demonstrations
- **Accessibility**: ARIA labels, semantic HTML, screen reader support

## 🚀 Getting Started

### Prerequisites
- Modern web browser (Chrome 80+, Firefox 75+, Safari 13+, Edge 80+)
- No additional dependencies required

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/student-finance-tracker.git
   cd student-finance-tracker
   ```

2. **Open in browser**
   ```bash
   # Using Python (if available)
   python -m http.server 8000
   
   # Using Node.js (if available)
   npx serve .
   
   # Or simply open index.html in your browser
   ```

3. **Load sample data** (optional)
   - Go to Settings → Data Management → Import Data
   - Select the `seed.json` file to load sample transactions

## 📖 Usage

### Adding Transactions
1. Navigate to "Add New" section
2. Fill in transaction details:
   - **Description**: Clear description (no leading/trailing spaces)
   - **Amount**: Positive number with up to 2 decimal places
   - **Category**: Select existing or create custom category
   - **Date**: Select transaction date
3. Click "Add Transaction"

### Searching Transactions
1. Go to "Transactions" section
2. Use the search box with regex patterns:
   - Simple search: `coffee` (finds all transactions with "coffee")
   - Amount search: `\\.\\d{2}$` (finds amounts with cents)
   - Category filter: `Food|Transport` (finds Food OR Transport)
3. Toggle case sensitivity as needed

### Managing Budget
1. Go to Settings → Budget Settings
2. Set your monthly budget amount
3. Monitor budget usage on Dashboard
4. Receive alerts when over budget

### Import/Export Data
- **Export**: Settings → Data Management → Export Data
- **Import**: Settings → Data Management → Import Data (select JSON file)

## 🔍 Regex Catalog

### Validation Patterns

| Pattern | Description | Example |
|---------|-------------|---------|
| `^\\S(?:.*\\S)?$` | Description validation (no leading/trailing spaces) | "Lunch at cafeteria" ✅ |
| `^(0\\|[1-9]\\d*)(\\.\\d{1,2})?$` | Amount validation (positive with 2 decimals max) | "12.50" ✅, "-5" ❌ |
| `^\\d{4}-(0[1-9]\\|1[0-2])-(0[1-9]\\|[12]\\d\\|3[01])$` | Date validation (YYYY-MM-DD) | "2025-01-15" ✅ |
| `^[A-Za-z]+(?:[ -][A-Za-z]+)*$` | Category validation (letters, spaces, hyphens) | "Text-Books" ✅ |

### Search Patterns

| Pattern | Description | Example Matches |
|---------|-------------|----------------|
| `\\.\\d{2}\\b` | Amounts with cents | "12.50", "5.99" |
| `\\b(\\w+)\\s+\\1\\b` | Duplicate words (back-reference) | "coffee coffee" |
| `(coffee\\|tea\\|juice)` | Beverage keywords | "coffee", "tea", "juice" |
| `\\b\\d{1,2}:\\d{2}\\b` | Time patterns | "9:30", "14:15" |
| `([1-9]\\d{2,})(\\.\\d{2})?` | Large amounts (>$100) | "250.50", "1500" |

### Advanced Patterns

| Pattern | Description | Use Case |
|---------|-------------|----------|
| `(?=.*coffee)(?=.*\\d+\\.\\d{2})` | Lookahead: coffee AND decimal amount | Complex filtering |
| `\\$?\\d+(?:\\.\\d{2})?(?=\\s*USD)` | Lookahead: amounts followed by USD | Currency detection |
| `\\b(?!free\\b)\\w+` | Negative lookahead: words not "free" | Exclude free items |

## ♿ Accessibility

### WCAG 2.1 AA Compliance
- ✅ **Color Contrast**: 4.5:1 ratio for normal text, 3:1 for large text
- ✅ **Keyboard Navigation**: All functionality accessible via keyboard
- ✅ **Screen Readers**: Proper ARIA labels and live regions
- ✅ **Focus Management**: Visible focus indicators and logical order
- ✅ **Semantic HTML**: Proper heading hierarchy and landmarks

### Screen Reader Support
- Status messages announced via `aria-live` regions
- Form validation errors announced immediately
- Navigation changes announced
- Budget alerts use assertive announcements

### Visual Accessibility
- High contrast mode support
- Reduced motion preferences respected
- Scalable text up to 200% zoom
- Color is never the only indicator

## ⌨️ Keyboard Navigation

| Key | Action |
|-----|--------|
| `Tab` | Navigate through interactive elements |
| `Shift + Tab` | Navigate backwards |
| `Enter` / `Space` | Activate buttons and links |
| `Escape` | Close modals and cancel operations |
| `Arrow Keys` | Navigate within form controls |

### Focus Order
1. Skip link (when focused)
2. Navigation menu
3. Main content sections
4. Forms and controls
5. Action buttons

## 📁 Project Structure

```
student-finance-tracker/
├── index.html                 # Main application page
├── tests.html                 # Test suite and regex demos
├── seed.json                  # Sample transaction data
├── README.md                  # Project documentation
├── styles/
│   ├── main.css              # Core styles and components
│   └── responsive.css        # Responsive design and media queries
└── scripts/
    ├── app.js                # Main application entry point
    ├── state.js              # Application state management
    ├── storage.js            # LocalStorage interface
    ├── validators.js         # Regex validation patterns
    ├── search.js             # Search and filtering logic
    └── ui.js                 # UI management and DOM updates
```

## 🧪 Testing

### Running Tests
1. Open `tests.html` in your browser
2. Click "Run All Tests" to execute the complete test suite
3. View detailed results for each test category:
   - Validation pattern tests
   - Advanced regex tests
   - Form validation tests
   - Search functionality tests

### Test Categories

#### Validation Tests
- Description validation (spacing, format)
- Amount validation (numeric, decimals)
- Date validation (format, validity)
- Category validation (characters, structure)

#### Advanced Pattern Tests
- Duplicate word detection
- Decimal amount extraction
- Keyword matching
- Time pattern recognition

#### Search Tests
- Basic text search
- Regex pattern search
- Case sensitivity handling
- Pattern highlighting

### Interactive Regex Tester
- Real-time pattern testing
- Preset pattern library
- Match highlighting
- Error handling demonstrations

## 🎯 Assignment Compliance

### Learning Outcomes Met
- ✅ **Regex**: Advanced patterns with back-references and lookaheads
- ✅ **HTML/CSS**: Semantic structure, responsive Flexbox layouts, animations
- ✅ **JavaScript**: DOM manipulation, ES6 modules, error handling
- ✅ **Data**: localStorage persistence, JSON import/export with validation
- ✅ **Accessibility**: Full a11y compliance with ARIA and keyboard support

### Core Features Implemented
- ✅ **5 Sections**: Dashboard, Transactions, Add New, Settings, About
- ✅ **Data Model**: Complete transaction structure with timestamps
- ✅ **4+ Validation Rules**: All patterns implemented with advanced features
- ✅ **Search & Sorting**: Regex search with highlighting and multiple sort options
- ✅ **Statistics**: Dashboard with charts and budget tracking
- ✅ **Multi-Currency**: 3 currencies with manual exchange rates

### Advanced Features
- ✅ **Responsive Design**: Mobile-first with 3+ breakpoints
- ✅ **Accessibility**: WCAG 2.1 AA compliant
- ✅ **Error Handling**: Comprehensive validation and user feedback
- ✅ **Performance**: Optimized rendering and efficient storage

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👤 Author

**Your Name**
- 📧 Email: [your.email@example.com](mailto:your.email@example.com)
- 🐙 GitHub: [@yourusername](https://github.com/yourusername)
- 🌐 Portfolio: [yourportfolio.com](https://yourportfolio.com)

## 🙏 Acknowledgments

- Assignment requirements provided by [Institution Name]
- Accessibility guidelines from WCAG 2.1
- Regex patterns inspired by real-world financial applications
- Modern web development best practices

---

**Built with ❤️ for accessible and inclusive web development**
