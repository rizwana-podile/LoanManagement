# Apex Lending — Production-Style End-to-End Loan Management System (LMS)

A complete, production-grade, enterprise Loan Management System (LMS) built from scratch with modern full-stack architecture, real MongoDB persistence, reducing-balance EMI calculation engine, simulated payment gateway, automated overdue & late-penalty tracking, institutional reports, and four distinct role-based dashboards.

---

## 🏛️ System Overview & Complete Life-Cycle Workflow

```
Customer Registers / Signs In
       ↓
Completes Profile & KYC Verification
       ↓
Selects Loan Product & Uses Live EMI Simulator
       ↓
Attaches Statutory Documents & Submits Application
       ↓
Automated Real-Time In-App Alert Dispatched to Admin & Loan Officers
       ↓
Loan Officer Review Workbench (KYC Verification, Underwriting Notes)
       ↓
Underwriting Approval (Sanction Terms Defined)
       ↓
Loan Account Record Generated (LN-2026-XXXXXX)
       ↓
Finance Officer Disburses Net Capital (UTR Transaction Ref)
       ↓
Automatic Reducing-Balance EMI Amortization Schedule Generated
       ↓
Customer Makes EMI Repayments via Simulated Gateway (UPI, NetBanking, Cards)
       ↓
Ledger Reconciled: Outstanding Principal & Interest Deducted
       ↓
Official Bank Repayment Receipt (RCP-2026-XXXXXX) Generated & Printable
       ↓
Automated Overdue Check: Applies Late Penalty for Delinquent Accounts
       ↓
Full Loan Amortization Completion → Automatic Status "Closed"
       ↓
Official No Dues Certificate (NOC) Issued to Borrower
```

---

## 💻 Tech Stack & Architecture

- **Backend**:
  - Node.js & Express.js REST API
  - MongoDB & Mongoose ODM (embedded fallback with zero external dependencies)
  - JSON Web Tokens (JWT) & bcryptjs password hashing
  - Reducing-balance amortization math engine
  - Automated cron/service for overdue detection and pro-rated penalty computation
  - Database-backed notification engine and audit logger
- **Frontend**:
  - React 18 & Vite
  - React Router DOM v6
  - Tailwind CSS (Fintech design system)
  - Recharts (Responsive interactive area, bar, and donut charts)
  - Lucide React icons
  - Context API (`AuthContext`, `NotificationContext`)
  - Axios with JWT bearer interceptors
- **Testing**:
  - Jest & Supertest automated API test suite

---

## 🔑 Pre-Configured Demo Credentials

The database comes populated with realistic banking data. Use the built-in **1-click Role Quick-Switcher** in the top navigation bar or log in with:

| Role | Email | Password | Primary Capabilities |
|---|---|---|---|
| **Administrator** | `admin@example.com` | `Admin@123` | Executive KPI dashboard, loan products, reports, audit logs, underwriting |
| **Loan Officer** | `officer.sarah@example.com` | `Officer@123` | Underwriting workbench, verification notes, KYC reviews, approvals/declines |
| **Finance Officer** | `finance.robert@example.com` | `Finance@123` | Treasury dashboard, capital disbursement queue, collection ledger, reconciliations |
| **Customer** | `customer.rajesh@example.com` | `Customer@123` | Active loan hero, next EMI payment, schedule view, receipt printer, support tickets |

---

## 📐 Financial Engine & Reducing-Balance Math

The application implements the standard banking reducing-balance amortization formula:

$$\text{EMI} = P \times r \times \frac{(1+r)^n}{(1+r)^n - 1}$$

Where:
- $P$ = Approved loan principal
- $r$ = Monthly interest rate = $\frac{\text{Annual Interest Rate}}{12 \times 100}$
- $n$ = Repayment tenure in months

Each monthly installment dynamically calculates:
- $\text{Interest Component} = \text{Remaining Balance} \times r$
- $\text{Principal Component} = \text{EMI} - \text{Interest Component}$
- $\text{New Remaining Balance} = \text{Remaining Balance} - \text{Principal Component}$

---

## 🚀 Getting Started

### 1. Installation
```bash
# In project root
cd server && npm install
cd ../client && npm install
```

### 2. Seed Database with Realistic Records
```bash
cd server
npm run seed
```

### 3. Run Automated Tests
```bash
cd server
npm test
```

### 4. Run Development Servers
Open two terminals:

**Terminal 1 (Backend API on port 5000):**
```bash
cd server
npm run dev
```

**Terminal 2 (Frontend Client on port 5173):**
```bash
cd client
npm run dev
```

Visit **`http://localhost:5173`** in your browser.

---

## 📊 The 4 Specialized Role Dashboards

1. **Admin Dashboard**: 12 operational KPIs, real-time Recharts analytics (monthly trends, portfolio by product, application pipeline), recent underwriting stream, and date range filters (Today, 7 Days, 30 Days, Year, All Time).
2. **Customer Dashboard**: Active loan hero banner with repayment progress bar, countdown to next EMI, 1-click repayment gateway modal, upcoming installments calendar, and payment history.
3. **Loan Officer Dashboard**: Assigned credit files, pending verification task list, review workbench shortcuts, and pipeline distribution charts.
4. **Finance Dashboard**: Capital disbursement queue with instant NEFT/UTR execution, 7-day collections run-rate chart, overdue delinquency monitoring, and financial statement export.

---

## 🛡️ Regulatory Compliance & Security Features
- Password hashing with salt rounds
- Role-based authorization middleware (`protect`, `authorize`)
- Audit trail logging operator, role, action, entity, and timestamp
- Official printable Payment Receipts with digital verification stamps
- Formal No Dues Certificate (NOC) issuance upon 100% amortization
- CSV export for all 8 institutional reports

---

## Docker & Testing

```bash
JWT_SECRET=your_secure_secret docker compose up -d --build
```

Run server unit tests:
```bash
cd server
npx jest --runInBand tests/unit
```
