const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const { connectDB, disconnectDB } = require('../config/db');
const { calculateEMI, generateAmortizationSchedule } = require('../utils/emiCalculator');
const User = require('../models/User');
const LoanType = require('../models/LoanType');
const LoanApplication = require('../models/LoanApplication');
const Loan = require('../models/Loan');
const EMISchedule = require('../models/EMISchedule');
const Payment = require('../models/Payment');

beforeAll(async () => {
  await connectDB();
});

afterAll(async () => {
  await disconnectDB();
});

describe('1. Reducing-Balance EMI Engine Tests', () => {
  test('calculates correct monthly EMI using reducing balance formula', () => {
    // Principal: 5,00,000, Rate: 12% p.a., Tenure: 36 months
    // Standard financial math: ~16,607.16
    const emi = calculateEMI(500000, 12, 36);
    expect(emi).toBeCloseTo(16607.16, 0);
  });

  test('generates full amortization schedule with zero final balance', () => {
    const { emiAmount, totalInterest, totalPayable, schedule } = generateAmortizationSchedule(
      100000,
      10,
      12,
      new Date('2026-01-01')
    );

    expect(schedule.length).toBe(12);
    expect(schedule[0].emiNumber).toBe(1);
    expect(schedule[11].remainingBalance).toBe(0);
    expect(totalPayable).toBeCloseTo(100000 + totalInterest, 1);
  });
});

describe('2. Authentication & Authorization API Tests', () => {
  let customerToken = '';
  let adminToken = '';

  test('POST /api/auth/register - registers new customer and creates customer profile', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Unit Test Customer',
        email: 'unittest.customer@example.com',
        phone: '+91 9999888877',
        password: 'Password@123',
        monthlyIncome: 60000,
        address: 'Test Street, Test City',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400001',
        panNumber: 'ABCDE1234F'
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('customer');
    customerToken = res.body.token;
  });

  test('POST /api/auth/login - allows login with valid credentials and rejects invalid', async () => {
    // Invalid
    const failRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'unittest.customer@example.com',
        password: 'WrongPassword'
      });
    expect(failRes.statusCode).toBe(401);

    // Valid
    const passRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'unittest.customer@example.com',
        password: 'Password@123'
      });
    expect(passRes.statusCode).toBe(200);
    expect(passRes.body.token).toBeDefined();
  });

  test('Role authorization - prevents customer from accessing admin routes', async () => {
    const res = await request(app)
      .get('/api/dashboard/admin')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(res.statusCode).toBe(403);
  });
});

describe('3. End-to-End Loan Workflow Integration Tests', () => {
  let customerToken = '';
  let adminToken = '';
  let officerToken = '';
  let financeToken = '';
  let testLoanTypeId = '';
  let testApplicationId = '';
  let testLoanId = '';
  let firstEmiId = '';

  beforeAll(async () => {
    // Login existing seeded roles
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'Admin@123'
    });
    adminToken = adminLogin.body.token;

    const officerLogin = await request(app).post('/api/auth/login').send({
      email: 'officer.sarah@example.com',
      password: 'Officer@123'
    });
    officerToken = officerLogin.body.token;

    const financeLogin = await request(app).post('/api/auth/login').send({
      email: 'finance.robert@example.com',
      password: 'Finance@123'
    });
    financeToken = financeLogin.body.token;

    const customerLogin = await request(app).post('/api/auth/login').send({
      email: 'customer.rajesh@example.com',
      password: 'Customer@123'
    });
    customerToken = customerLogin.body.token;

    // Get Personal Loan product ID
    const loanTypeRes = await request(app).get('/api/loan-types');
    testLoanTypeId = loanTypeRes.body.loanTypes[0]._id;
  });

  test('Customer submits loan application (POST /api/applications)', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        loanTypeId: testLoanTypeId,
        requestedAmount: 300000,
        tenureMonths: 24,
        purpose: 'Integration Test Capital Expansion',
        documents: [
          { name: 'Identity Proof', docType: 'identity', fileUrl: 'https://example.com/id.pdf' },
          { name: 'Income Proof', docType: 'income', fileUrl: 'https://example.com/income.pdf' }
        ]
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.application.applicationNumber).toMatch(/^LA-2026-/);
    testApplicationId = res.body.application._id;
  });

  test('Admin approves loan application (POST /api/applications/:id/approve)', async () => {
    const res = await request(app)
      .post(`/api/applications/${testApplicationId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        approvedAmount: 300000,
        interestRate: 11.5,
        tenureMonths: 24,
        remarks: 'Approved via automated test'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.application.status).toBe('approved');
    expect(res.body.loan).toBeDefined();
    expect(res.body.loan.loanNumber).toMatch(/^LN-2026-/);
    testLoanId = res.body.loan._id;
  });

  test('Finance Officer disburses loan (POST /api/loans/:id/disburse)', async () => {
    const res = await request(app)
      .post(`/api/loans/${testLoanId}/disburse`)
      .set('Authorization', `Bearer ${financeToken}`)
      .send({
        disbursementRef: 'TEST-DISB-999',
        disbursementDate: new Date()
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.loan.status).toBe('active');

    // Verify EMI schedule generated
    const scheduleRes = await request(app)
      .get(`/api/loans/${testLoanId}/emi-schedule`)
      .set('Authorization', `Bearer ${customerToken}`);

    expect(scheduleRes.statusCode).toBe(200);
    expect(scheduleRes.body.schedule.length).toBe(24);
    firstEmiId = scheduleRes.body.schedule[0]._id;
  });

  test('Customer makes simulated EMI payment (POST /api/payments/confirm)', async () => {
    const res = await request(app)
      .post('/api/payments/confirm')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        emiId: firstEmiId,
        paymentMethod: 'net_banking',
        status: 'successful'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.receiptNumber).toMatch(/^RCP-2026-/);
    expect(res.body.payment.status).toBe('successful');

    // Verify loan balance reduced
    const loanRes = await request(app)
      .get(`/api/loans/${testLoanId}`)
      .set('Authorization', `Bearer ${customerToken}`);

    expect(loanRes.body.loan.paidEmiCount).toBe(1);
    expect(loanRes.body.loan.totalPaid).toBeGreaterThan(0);
  });

  test('Dashboard metrics are populated from database', async () => {
    const adminDash = await request(app)
      .get('/api/dashboard/admin')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(adminDash.statusCode).toBe(200);
    expect(adminDash.body.stats.totalCustomers).toBeGreaterThan(0);
    expect(adminDash.body.stats.activeLoans).toBeGreaterThan(0);
    expect(adminDash.body.charts.monthlyTrends.length).toBe(6);

    const financeDash = await request(app)
      .get('/api/dashboard/finance')
      .set('Authorization', `Bearer ${financeToken}`);

    expect(financeDash.statusCode).toBe(200);
    expect(financeDash.body.stats.totalDisbursed).toBeGreaterThan(0);
  });

  test('Reports can be fetched and exported to CSV', async () => {
    const jsonRes = await request(app)
      .get('/api/reports/disbursements')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(jsonRes.statusCode).toBe(200);
    expect(jsonRes.body.data.length).toBeGreaterThan(0);

    const csvRes = await request(app)
      .get('/api/reports/disbursements?exportCsv=true')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(csvRes.statusCode).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
  });
});
