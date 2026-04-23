# Gestionnaire de Transactions - Moderator Dashboard

A modern, professional financial management dashboard built with React, TypeScript, and Tailwind CSS for managing banking transactions, users, and accounts.

## Features

- **User Directory**: Searchable table of all users with CIN, email, and phone number
- **Account Oversight**: View all bank accounts with RIB and balance information
- **Transaction Monitor**: Comprehensive transaction management with update and delete capabilities
- **Dashboard**: Real-time statistics and system activity overview
- **Secure Authentication**: JWT-based authentication using CIN and password
- **Professional UI**: Elegant pastel color palette with modern design

## Tech Stack

- **Frontend**: React 18, TypeScript
- **Routing**: React Router 7
- **State Management**: TanStack Query (React Query)
- **UI Components**: Shadcn/UI with Radix UI primitives
- **Styling**: Tailwind CSS v4
- **Icons**: Lucide React
- **HTTP Client**: Axios
- **Notifications**: Sonner

## Project Structure

```
src/
├── api/              # API service layer
│   ├── client.ts     # Axios instance with JWT interceptor
│   ├── auth.ts       # Authentication API
│   ├── users.ts      # Users API
│   ├── accounts.ts   # Accounts API
│   └── transactions.ts # Transactions API
├── components/       # Reusable components
│   ├── ui/          # Shadcn UI components
│   ├── ProtectedRoute.tsx
│   └── DashboardLayout.tsx
├── hooks/           # Custom React hooks
│   └── useAuth.ts   # Authentication hook
├── pages/           # Page components
│   ├── LoginPage.tsx
│   ├── DashboardPage.tsx
│   ├── UsersPage.tsx
│   ├── AccountsPage.tsx
│   ├── TransactionsPage.tsx
│   └── ProfilePage.tsx
├── lib/            # Utility functions
│   └── utils.ts    # cn() for Tailwind
└── app/            # App configuration
    ├── App.tsx     # Main app component
    └── routes.ts   # Router configuration
```

## Setup

1. **Install dependencies**:
   ```bash
   pnpm install
   ```

2. **Configure environment**:
   Create a `.env` file and set your Django backend URL:
   ```
   VITE_API_URL=http://localhost:8000
   ```

3. **Start the development server**:
   The Vite dev server is already running in this environment.

## Backend Integration

The application expects a Django REST Framework backend with the following endpoints:

### Authentication
- `POST /auth/login/` - Login with CIN and password
- `POST /auth/register/` - Register new user
- `POST /auth/logout/` - Logout
- `GET /auth/me/` - Get current user
- `POST /auth/token/refresh/` - Refresh JWT token

### Users
- `GET /api/users/` - List all users
- `GET /api/users/{id}/` - Get user by ID

### Accounts
- `GET /api/accounts/` - List all accounts
- `GET /api/accounts/{id}/` - Get account by ID
- `POST /api/accounts/find-by-phone/` - Find account by phone number

### Transactions
- `GET /api/transactions/` - List all transactions
- `GET /api/transactions/{id}/` - Get transaction by ID
- `PATCH /api/transactions/{id}/` - Update transaction
- `DELETE /api/transactions/{id}/` - Delete transaction

## Key Features Explained

### Authentication Flow
- Uses CIN (not username) for login
- JWT tokens stored in localStorage
- Automatic token refresh on 401 responses
- Protected routes redirect to login when unauthenticated

### Data Models

**User**:
- `cin`: National ID (used as username)
- `email`: Email address
- `first_name`: Contains phone number
- `is_staff`, `is_superuser`: Role flags

**Account**:
- `account_id`: UUID
- `rib`: Bank account identifier
- `balance`: Decimal balance
- `user_id`: Owner's ID

**Transaction**:
- `transaction_id`: UUID
- `source_account_id`, `destination_account_id`: Account references
- `transaction_type`: DEBIT | CREDIT | TRANSFER
- `amount`: Decimal amount
- `description`: Transaction details
- `status`: PENDING | COMPLETED | FAILED

### Color Palette

The dashboard uses a professional pastel color scheme:
- Primary: Soft purple (#a78bfa, #c4b5fd)
- Success: Soft green (#86efac, #bbf7d0)
- Warning: Soft yellow (#fde047, #fef08a)
- Error: Soft red (#fca5a5, #f87171)
- Info: Soft blue (#93c5fd, #bfdbfe)
- Background: Gradient from lavender to white (#f5f3ff to #faf8ff)

## Development Notes

- Phone numbers are stored in the `first_name` field of Django User model
- Login requires `cin` field, not `username`
- All monetary values are in DT (Tunisian Dinar)
- The backend uses a hybrid storage: Django Auth (SQL) + Cassandra (financial data)

## Usage

1. **Login**: Use your CIN and password to access the dashboard
2. **Dashboard**: View system-wide statistics and recent activity
3. **Users**: Search and browse all registered users
4. **Accounts**: Monitor all bank accounts and balances
5. **Transactions**: Audit, edit, and delete transactions as needed
6. **Profile**: View your account information and role

## Security

- JWT token-based authentication
- Automatic token refresh
- Protected routes with authentication checks
- Request interceptors add tokens to all API calls
- Logout clears all tokens and session data
