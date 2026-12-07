# Apex Lending (LoanManagement) — REST API Reference

Base URL: `http://localhost:5000/api`

Protected routes require a Bearer JWT in the `Authorization` header:

```http
Authorization: Bearer <token>
```

## Roles

Defined in `server/models/User.js`:

- `admin`
- `officer`
- `finance`
- `customer`

## Health Check

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Returns `{ status: 'online', timestamp, service, uptime }` |

## Authentication (`/api/auth`)

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new customer (or staff account when invoked by `admin`) |
| `POST` | `/api/auth/login` | Public | Authenticate with email/password and return JWT |
| `GET` | `/api/auth/me` | Protected | Get authenticated user and customer profile |
| `PUT` | `/api/auth/profile` | Protected | Update `name`, `phone`, `avatar`, or `password` |
| `POST` | `/api/auth/forgot-password` | Public | Generate password reset token |
| `POST` | `/api/auth/reset-password` | Public | Reset password using `resetToken` |

## Customers & KYC (`/api/customers`)

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/api/customers/profile` | Protected | Get customer profile (`userId` query allowed for staff) |
| `PUT` | `/api/customers/profile` | Protected | Update customer personal/employment/financial/KYC fields |
| `POST` | `/api/customers/documents` | Protected | Upload/replace a KYC document |
| `GET` | `/api/customers` | `admin`, `officer`, `finance` | List paginated customers with loan stats |
| `GET` | `/api/customers/:id` | `admin`, `officer`, `finance` | Get customer details, applications, and loans |
| `PUT` | `/api/customers/:id/documents/:docId` | `admin`, `officer` | Verify or reject a customer KYC document |

## Loan Products (`/api/loan-types`)

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/api/loan-types` | Public / Staff | List active loan products (all products for staff) |
| `GET` | `/api/loan-types/:id` | Public / Protected | Get single loan product |
| `POST` | `/api/loan-types` | `admin` | Create a loan product |
| `PUT` | `/api/loan-types/:id` | `admin` | Update a loan product |
| `DELETE` | `/api/loan-types/:id` | `admin` | Toggle active status of a loan product |

## Loan Applications (`/api/applications`)

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/applications` | Protected | Submit a loan application |
| `GET` | `/api/applications` | Protected | List applications (customer-scoped for `customer`) |
| `GET` | `/api/applications/:id` | Protected | Get application details, profile, and existing loans |
| `POST` | `/api/applications/:id/assign` | `admin` | Assign application to an officer |
| `POST` | `/api/applications/:id/notes` | `admin`, `officer` | Add underwriting verification note |
| `PUT` | `/api/applications/:id/documents/:docId` | `admin`, `officer` | Verify/reject application document |
| `POST` | `/api/applications/:id/request-documents` | `admin`, `officer` | Request additional documents |
| `POST` | `/api/applications/:id/approve` | `admin`, `officer` | Approve application and create `Loan` record |
| `POST` | `/api/applications/:id/reject` | `admin`, `officer` | Reject application with reason |

## Loans & EMI Schedules (`/api/loans`)

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/api/loans` | Protected | List loans with status/type/search filters |
| `GET` | `/api/loans/:id` | Protected | Get loan details, profile, and EMI schedule |
| `POST` | `/api/loans/:id/disburse` | `admin`, `finance` | Disburse loan and generate reducing-balance `EMISchedule` |
| `GET` | `/api/loans/:id/emi-schedule` | Protected | Get installment schedule for a loan |
| `GET` | `/api/loans/:id/closure-summary` | Protected | Get No Dues Certificate (NOC) closure summary |
| `POST` | `/api/loans/check-overdue` | `admin`, `finance` | Run overdue installment & penalty calculation |

## Payments (`/api/payments`)

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/payments/initiate` | Protected | Initiate simulated gateway session for an EMI |
| `POST` | `/api/payments/confirm` | Protected | Confirm payment, reconcile balances, and close loan if paid |
| `GET` | `/api/payments/my-history` | Protected | List caller's payment history |
| `GET` | `/api/payments` | `admin`, `finance` | List paginated payment ledger |
| `GET` | `/api/payments/:id` | Protected | Get single payment receipt |

## Support Tickets, Notifications, Reports, Dashboards, Audit, Settings

- **Support Tickets (`/api/tickets`)**: `POST /`, `GET /`, `GET /:id`, `POST /:id/reply`, `PUT /:id/status` (`admin`, `officer`)
- **Notifications (`/api/notifications`)**: `GET /`, `PUT /read-all`, `PUT /:id/read`
- **Reports (`/api/reports/:reportType`)**: `customers`, `applications`, `disbursements`, `collections`, `outstanding`, `overdue`, `defaulters`, `revenue` (`admin`, `finance`, `officer`; supports `exportCsv=true`)
- **Dashboards (`/api/dashboard`)**: `GET /admin` (`admin`), `GET /customer` (`customer`), `GET /officer` (`officer`, `admin`), `GET /finance` (`finance`, `admin`)
- **Audit Logs (`/api/audit`)**: `GET /` (`admin`)
- **Settings (`/api/settings`)**: `GET /`, `PUT /` (`admin`)
