# Enhanced Full-Stack Expense Tracker & Budgeting App Prompt

I want to scaffold a comprehensive expense tracker and budgeting full-stack application that provides a similar UI and experience to the Bluecoins.com mobile app.

## Technology Stack
- **Frontend**: Nextjs v15+ app router with strict typescript settings for web application, with PWA support for offline capabilities and mobile-like experience
- **Backend**: Nextjs API features for server-side logic and RESTful API endpoints
- **Database**: SQLite database
- **Authentication**: JWT (JSON Web Tokens) for secure user authentication
- **Data Synchronization**: Implement a conflict-free replicated data type (CRDT) approach for seamless synchronization between devices

## Core Features

### 1. User Authentication & Profile Management
- Secure registration and login
- Profile management with personal and financial preferences

### 2. Data Management & Synchronization
- Each user has their own SQLite database file but still can open session in web or mobile
- Conflict resolution mechanism for concurrent edits

### 3. Transaction Management
- Create, edit, delete expense, income, and transfer transactions
- Support for multiple currencies with automatic conversion
- Transaction search, filtering, and sorting capabilities

### 4. Account Management
- Create and manage multiple accounts (checking, savings, credit cards, cash, etc.)
- Track account balances and transaction history
- Account reconciliation features
- Support for account closures and archiving

### 5. Categorization System
- Create and manage hierarchical categories and subcategories
- Assign categories to transactions for better organization
- Default categories for common expenses and income types
- Category-based budgeting and tracking

### 6. Labeling System
- Create and assign custom labels/tags to transactions
- Filter and analyze transactions by labels
- Support for multiple labels per transaction

### 7. Budgeting & Planning
- Create budgets for categories and subcategories
- Set budget periods (daily, weekly, monthly, yearly)
- Track budget progress with visual indicators
- Saving goals and targets with progress tracking

### 8. Recurring Transactions
- Set up recurring transactions (bills, subscriptions, income)
- Flexible scheduling options (daily, weekly, monthly, yearly)
- Automatic transaction creation with reminders
- Edit or pause recurring transaction series

### 9. Reports & Analytics
- Interactive dashboard with key financial metrics
- Expense and income analysis by category, time period, etc.
- Cash flow analysis and forecasting
- Net worth tracking over time
- Spending trends and patterns

### 10. Additional Features
- Debt tracking and payoff planning
- Investment portfolio tracking
- Bill payment reminders
- Split transactions (for multiple categories or shared expenses)
- Travel mode with currency conversion
- Dark mode and customizable themes
- Multi-language support

## Technical Requirements
- Responsive design that works seamlessly on mobile devices and web browsers
- RESTful API design for clear separation between frontend and backend
- Comprehensive error handling and logging
- Performance optimization for large datasets
- Scalable architecture to handle growing user base and data volume

## Project Structure
- Monorepo approach for shared code and utilities
- Version control with Git and feature branch workflow

## Milestones
1. Initial setup and basic authentication
2. Core transaction management with local storage
3. Account and category management
4. Budgeting functionality
5. Data synchronization between devices
6. Reports and analytics
7. Advanced features (recurring transactions, labels, etc.)
8. UI/UX polish and optimization
9. Testing and quality assurance
10. Deployment and release
