const dotenv = require('dotenv');
dotenv.config();

const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const CustomerProfile = require('../models/CustomerProfile');
const LoanType = require('../models/LoanType');
const LoanApplication = require('../models/LoanApplication');
const Loan = require('../models/Loan');
const EMISchedule = require('../models/EMISchedule');
const Payment = require('../models/Payment');
const SupportTicket = require('../models/SupportTicket');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const SystemSetting = require('../models/SystemSetting');
const { generateAmortizationSchedule } = require('../utils/emiCalculator');

const seedDatabase = async () => {
  try {
    console.log('[Seed] Connecting to database...');
    await connectDB();

    console.log('[Seed] Clearing existing collections...');
    await User.deleteMany({});
    await CustomerProfile.deleteMany({});
    await LoanType.deleteMany({});
    await LoanApplication.deleteMany({});
    await Loan.deleteMany({});
    await EMISchedule.deleteMany({});
    await Payment.deleteMany({});
    await SupportTicket.deleteMany({});
    await Notification.deleteMany({});
    await AuditLog.deleteMany({});
    await SystemSetting.deleteMany({});

    console.log('[Seed] Initializing System Settings...');
    await SystemSetting.create({
      companyName: 'Apex Global Finance & Lending Corp',
      tagline: 'Enterprise Digital Lending Platform',
      currency: 'INR',
      currencySymbol: '₹',
      defaultInterestRate: 11.5,
      defaultPenaltyRate: 2.0,
      defaultProcessingFeeRate: 1.5,
      emiReminderDays: 5,
      emailNotifications: true,
      contactEmail: 'support@apexfinance.com',
      contactPhone: '+91 1800 123 4567',
      address: 'Financial District, Cyber Tower 4, Hyderabad, India'
    });

    console.log('[Seed] Creating Staff Users (Admin, Loan Officers, Finance)...');
    // Admin
    const admin = await User.create({
      name: 'Alexander Sterling',
      email: 'admin@example.com',
      phone: '+91 9876543210',
      password: 'Admin@123',
      role: 'admin',
      department: 'Executive Board',
      employeeId: 'ADM-001',
      status: 'active'
    });

    // Loan Officers
    const officer1 = await User.create({
      name: 'Sarah Jenkins',
      email: 'officer.sarah@example.com',
      phone: '+91 9876543211',
      password: 'Officer@123',
      role: 'officer',
      department: 'Retail Underwriting',
      employeeId: 'OFF-101',
      status: 'active'
    });

    const officer2 = await User.create({
      name: 'David Thorne',
      email: 'officer.david@example.com',
      phone: '+91 9876543212',
      password: 'Officer@123',
      role: 'officer',
      department: 'Commercial Credit',
      employeeId: 'OFF-102',
      status: 'active'
    });

    // Finance Officer
    const finance = await User.create({
      name: 'Robert Hayes',
      email: 'finance.robert@example.com',
      phone: '+91 9876543213',
      password: 'Finance@123',
      role: 'finance',
      department: 'Disbursement & Treasury',
      employeeId: 'FIN-201',
      status: 'active'
    });

    console.log('[Seed] Creating 5 Standard Loan Products...');
    const personalLoan = await LoanType.create({
      name: 'Personal Loan',
      code: 'PERSONAL',
      description: 'Collateral-free personal financing for emergencies, lifestyle, or medical needs.',
      minAmount: 50000,
      maxAmount: 1500000,
      interestRate: 12.0,
      interestType: 'reducing',
      minTenure: 12,
      maxTenure: 60,
      processingFeeRate: 1.5,
      latePaymentPenaltyRate: 2.0,
      requiredDocuments: ['Aadhaar Card', 'PAN Card', 'Last 3 Months Salary Slips', '6 Months Bank Statement'],
      eligibilityCriteria: ['Age 21-58 years', 'Minimum monthly income ₹25,000', 'Minimum CIBIL 700'],
      isActive: true
    });

    const homeLoan = await LoanType.create({
      name: 'Home Loan',
      code: 'HOME',
      description: 'Long-term mortgage financing for purchasing, constructing, or renovating residential properties.',
      minAmount: 500000,
      maxAmount: 10000000,
      interestRate: 8.5,
      interestType: 'reducing',
      minTenure: 24,
      maxTenure: 240,
      processingFeeRate: 0.75,
      latePaymentPenaltyRate: 2.0,
      requiredDocuments: ['Property Sale Deed', 'Builder NOC', 'Income Tax Returns (2 Yrs)', 'Salary Slips'],
      eligibilityCriteria: ['Age 23-65 years', 'Co-applicant recommended', 'Minimum CIBIL 720'],
      isActive: true
    });

    const vehicleLoan = await LoanType.create({
      name: 'Vehicle Loan',
      code: 'VEHICLE',
      description: 'Attractive financing options for new and pre-owned automobiles and commercial vehicles.',
      minAmount: 100000,
      maxAmount: 3000000,
      interestRate: 9.5,
      interestType: 'reducing',
      minTenure: 12,
      maxTenure: 84,
      processingFeeRate: 1.0,
      latePaymentPenaltyRate: 2.0,
      requiredDocuments: ['Vehicle Proforma Invoice', 'Driving License', 'Bank Statement', 'Aadhaar Card'],
      eligibilityCriteria: ['Age 21-60 years', 'Minimum monthly income ₹30,000'],
      isActive: true
    });

    const educationLoan = await LoanType.create({
      name: 'Education Loan',
      code: 'EDUCATION',
      description: 'Funding higher education in premier institutions across India and globally.',
      minAmount: 100000,
      maxAmount: 5000000,
      interestRate: 8.0,
      interestType: 'reducing',
      minTenure: 12,
      maxTenure: 120,
      processingFeeRate: 0.5,
      latePaymentPenaltyRate: 1.5,
      requiredDocuments: ['University Admission Letter', 'Fee Structure', 'Co-borrower Income Proof'],
      eligibilityCriteria: ['Secured admission in approved college/university', 'Guarantor required'],
      isActive: true
    });

    const businessLoan = await LoanType.create({
      name: 'Business Loan',
      code: 'BUSINESS',
      description: 'Working capital and term loans designed for MSMEs, traders, and fast-growing enterprises.',
      minAmount: 200000,
      maxAmount: 5000000,
      interestRate: 14.0,
      interestType: 'reducing',
      minTenure: 12,
      maxTenure: 60,
      processingFeeRate: 2.0,
      latePaymentPenaltyRate: 2.5,
      requiredDocuments: ['Business Registration / GST', '2 Years Audited Financials', '1 Year Current Account Statement'],
      eligibilityCriteria: ['Business operational for at least 2 years', 'Annual turnover > ₹15,00,000'],
      isActive: true
    });

    console.log('[Seed] Creating 10+ Customers with Detailed Profiles...');
    const customerSeedData = [
      {
        name: 'Rajesh Sharma',
        email: 'customer.rajesh@example.com',
        phone: '+91 9811223344',
        personal: { dob: '1988-04-12', gender: 'male', city: 'Mumbai', state: 'Maharashtra', pincode: '400001', address: '42 Marine Drive' },
        employment: { employmentType: 'salaried', companyName: 'Tata Consultancy Services', monthlyIncome: 95000, workExperienceYears: 8 },
        financial: { creditScore: 780, bankName: 'HDFC Bank', accountNumber: '50100234567890', ifscCode: 'HDFC0000123' },
        pan: 'ABCPS1234F',
        aadhaar: 'XXXX-XXXX-9012'
      },
      {
        name: 'Priya Patel',
        email: 'customer.priya@example.com',
        phone: '+91 9822334455',
        personal: { dob: '1992-09-24', gender: 'female', city: 'Bengaluru', state: 'Karnataka', pincode: '560001', address: '88 Indiranagar 100ft Rd' },
        employment: { employmentType: 'salaried', companyName: 'Infosys Tech', monthlyIncome: 120000, workExperienceYears: 6 },
        financial: { creditScore: 795, bankName: 'ICICI Bank', accountNumber: '002301567890', ifscCode: 'ICIC0000023' },
        pan: 'PRYPP5678K',
        aadhaar: 'XXXX-XXXX-4532'
      },
      {
        name: 'Vikram Malhotra',
        email: 'customer.vikram@example.com',
        phone: '+91 9833445566',
        personal: { dob: '1984-11-15', gender: 'male', city: 'Delhi', state: 'Delhi NCR', pincode: '110001', address: '15 Connaught Place' },
        employment: { employmentType: 'business_owner', companyName: 'Malhotra Logistics Ltd', monthlyIncome: 180000, workExperienceYears: 12 },
        financial: { creditScore: 740, bankName: 'State Bank of India', accountNumber: '30456789123', ifscCode: 'SBIN0000691' },
        pan: 'MALVM9876R',
        aadhaar: 'XXXX-XXXX-7865'
      },
      {
        name: 'Ananya Deshmukh',
        email: 'customer.ananya@example.com',
        phone: '+91 9844556677',
        personal: { dob: '1995-02-18', gender: 'female', city: 'Pune', state: 'Maharashtra', pincode: '411004', address: '12 Shivaji Nagar' },
        employment: { employmentType: 'salaried', companyName: 'Cognizant Solutions', monthlyIncome: 65000, workExperienceYears: 4 },
        financial: { creditScore: 710, bankName: 'Axis Bank', accountNumber: '916020045678901', ifscCode: 'UTIB0000142' },
        pan: 'DESAD4321P',
        aadhaar: 'XXXX-XXXX-3341'
      },
      {
        name: 'Arjun Verma',
        email: 'customer.arjun@example.com',
        phone: '+91 9855667788',
        personal: { dob: '1990-07-30', gender: 'male', city: 'Hyderabad', state: 'Telangana', pincode: '500081', address: '77 Hitec City' },
        employment: { employmentType: 'salaried', companyName: 'Microsoft R&D', monthlyIncome: 210000, workExperienceYears: 9 },
        financial: { creditScore: 820, bankName: 'Citibank N.A.', accountNumber: '5432167890', ifscCode: 'CITI0000003' },
        pan: 'VRMAR7788M',
        aadhaar: 'XXXX-XXXX-1122'
      },
      {
        name: 'Sunita Nair',
        email: 'customer.sunita@example.com',
        phone: '+91 9866778899',
        personal: { dob: '1987-12-05', gender: 'female', city: 'Kochi', state: 'Kerala', pincode: '682001', address: '23 Marine Walk' },
        employment: { employmentType: 'self_employed', companyName: 'Nair Healthcare Consultancy', monthlyIncome: 90000, workExperienceYears: 7 },
        financial: { creditScore: 680, bankName: 'Federal Bank', accountNumber: '12340200987654', ifscCode: 'FDRL0001234' },
        pan: 'NAIRS6543N',
        aadhaar: 'XXXX-XXXX-9900'
      },
      {
        name: 'Karan Mehra',
        email: 'customer.karan@example.com',
        phone: '+91 9877889900',
        personal: { dob: '1993-06-14', gender: 'male', city: 'Chandigarh', state: 'Punjab', pincode: '160017', address: 'Sector 17 Market' },
        employment: { employmentType: 'salaried', companyName: 'Airtel Enterprise', monthlyIncome: 75000, workExperienceYears: 5 },
        financial: { creditScore: 735, bankName: 'Kotak Mahindra Bank', accountNumber: '7811234567', ifscCode: 'KKBK0000281' },
        pan: 'MEHKM3322B',
        aadhaar: 'XXXX-XXXX-8822'
      },
      {
        name: 'Neha Gupta',
        email: 'customer.neha@example.com',
        phone: '+91 9888990011',
        personal: { dob: '1996-10-08', gender: 'female', city: 'Jaipur', state: 'Rajasthan', pincode: '302001', address: '5 Civil Lines' },
        employment: { employmentType: 'salaried', companyName: 'Genpact India', monthlyIncome: 55000, workExperienceYears: 3 },
        financial: { creditScore: 690, bankName: 'Bank of Baroda', accountNumber: '24320100098765', ifscCode: 'BARB0JAIPUR' },
        pan: 'GUPNG8899Z',
        aadhaar: 'XXXX-XXXX-5544'
      },
      {
        name: 'Deepak Sen',
        email: 'customer.deepak@example.com',
        phone: '+91 9899001122',
        personal: { dob: '1982-03-22', gender: 'male', city: 'Kolkata', state: 'West Bengal', pincode: '700001', address: '18 Park Street' },
        employment: { employmentType: 'business_owner', companyName: 'Sen Electronics Mart', monthlyIncome: 140000, workExperienceYears: 14 },
        financial: { creditScore: 760, bankName: 'Punjab National Bank', accountNumber: '0876002100045678', ifscCode: 'PUNB0087600' },
        pan: 'SENDA1122E',
        aadhaar: 'XXXX-XXXX-4411'
      },
      {
        name: 'Ritu Kapoor',
        email: 'customer.ritu@example.com',
        phone: '+91 9800112233',
        personal: { dob: '1991-08-19', gender: 'female', city: 'Ahmedabad', state: 'Gujarat', pincode: '380009', address: '64 CG Road' },
        employment: { employmentType: 'salaried', companyName: 'Adani Group', monthlyIncome: 110000, workExperienceYears: 7 },
        financial: { creditScore: 805, bankName: 'HDFC Bank', accountNumber: '50100987654321', ifscCode: 'HDFC0000456' },
        pan: 'KAPRK5544Q',
        aadhaar: 'XXXX-XXXX-6677'
      }
    ];

    const customerUsers = [];
    for (const c of customerSeedData) {
      const u = await User.create({
        name: c.name,
        email: c.email,
        phone: c.phone,
        password: 'Customer@123',
        role: 'customer',
        status: 'active'
      });

      await CustomerProfile.create({
        user: u._id,
        personalInfo: c.personal,
        employmentInfo: c.employment,
        financialInfo: c.financial,
        panNumber: c.pan,
        aadhaarNumber: c.aadhaar,
        documents: [
          {
            name: 'PAN Card Copy',
            docType: 'pan',
            fileUrl: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=600&q=80',
            fileName: 'pan_card.jpg',
            status: 'verified',
            verifiedBy: officer1._id,
            verificationDate: new Date()
          },
          {
            name: 'Aadhaar Identity Proof',
            docType: 'identity',
            fileUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80',
            fileName: 'aadhaar_card.pdf',
            status: 'verified',
            verifiedBy: officer1._id,
            verificationDate: new Date()
          },
          {
            name: 'Latest Salary Slip',
            docType: 'income',
            fileUrl: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=600&q=80',
            fileName: 'salary_slip_recent.pdf',
            status: 'verified',
            verifiedBy: officer1._id,
            verificationDate: new Date()
          }
        ],
        kycStatus: 'verified'
      });

      customerUsers.push(u);
    }

    console.log('[Seed] Creating Loan Applications & Real Active Loans...');

    // 1. Rajesh Sharma: Active Personal Loan with 4 paid installments, next due
    const rajeshApp = await LoanApplication.create({
      applicationNumber: 'LA-2026-000001',
      customer: customerUsers[0]._id,
      loanType: personalLoan._id,
      requestedAmount: 500000,
      tenureMonths: 36,
      purpose: 'Home Renovation and Furniture',
      financialSnapshot: customerSeedData[0].financial,
      employmentSnapshot: customerSeedData[0].employment,
      status: 'approved',
      assignedOfficer: officer1._id,
      documents: [
        { name: 'Income Proof', docType: 'income', status: 'verified', fileUrl: 'https://example.com/doc1' },
        { name: 'Bank Statement', docType: 'bank_statement', status: 'verified', fileUrl: 'https://example.com/doc2' }
      ],
      approvalDetails: {
        approvedAmount: 500000,
        interestRate: 12.0,
        tenureMonths: 36,
        processingFee: 7500,
        decisionBy: admin._id,
        decisionDate: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000),
        remarks: 'Approved based on excellent CIBIL score.'
      }
    });

    const rajeshStartDate = new Date(Date.now() - 120 * 24 * 60 * 60 * 1000); // 4 months ago
    const rajeshAmort = generateAmortizationSchedule(500000, 12.0, 36, rajeshStartDate);

    const rajeshLoan = await Loan.create({
      loanNumber: 'LN-2026-000001',
      customer: customerUsers[0]._id,
      application: rajeshApp._id,
      loanType: personalLoan._id,
      approvedAmount: 500000,
      interestRate: 12.0,
      tenureMonths: 36,
      processingFee: 7500,
      netDisbursementAmount: 492500,
      disbursementDate: rajeshStartDate,
      disbursementRef: 'DISB-2026-TCS-001',
      disbursedBy: finance._id,
      startDate: rajeshStartDate,
      endDate: new Date(rajeshStartDate.getTime() + 36 * 30 * 24 * 60 * 60 * 1000),
      emiAmount: rajeshAmort.emiAmount,
      totalInterest: rajeshAmort.totalInterest,
      totalPayable: rajeshAmort.totalPayable,
      outstandingPrincipal: 500000,
      outstandingInterest: rajeshAmort.totalInterest,
      totalOutstanding: rajeshAmort.totalPayable,
      totalPaid: 0,
      emiCount: 36,
      paidEmiCount: 0,
      overdueEmiCount: 0,
      status: 'active'
    });

    // Create installments for Rajesh (4 paid, 1 due, rest upcoming)
    let totalRajeshPaid = 0;
    let rajeshOutP = 500000;
    let rajeshOutI = rajeshAmort.totalInterest;

    for (let i = 0; i < rajeshAmort.schedule.length; i++) {
      const inst = rajeshAmort.schedule[i];
      let emiStatus = 'upcoming';
      let paidAmt = 0;
      let payDate = null;
      let paymentRef = null;

      if (i < 4) {
        emiStatus = 'paid';
        paidAmt = inst.emiAmount;
        payDate = new Date(inst.dueDate);
        totalRajeshPaid += paidAmt;
        rajeshOutP -= inst.principalComponent;
        rajeshOutI -= inst.interestComponent;

        // Payment record
        const p = await Payment.create({
          transactionId: `TXN-2026-000${100 + i}`,
          receiptNumber: `RCP-2026-000${100 + i}`,
          loan: rajeshLoan._id,
          emiSchedule: null, // set below
          customer: customerUsers[0]._id,
          amount: inst.emiAmount,
          lateFee: 0,
          totalPaid: inst.emiAmount,
          paymentMethod: i % 2 === 0 ? 'net_banking' : 'upi',
          status: 'successful',
          paymentDate: payDate,
          gatewayReference: `GW-HDFC-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
          notes: `Regular monthly EMI #${inst.emiNumber}`
        });
        paymentRef = p._id;
      } else if (i === 4) {
        emiStatus = 'due';
      }

      const emiDoc = await EMISchedule.create({
        loan: rajeshLoan._id,
        customer: customerUsers[0]._id,
        emiNumber: inst.emiNumber,
        dueDate: inst.dueDate,
        emiAmount: inst.emiAmount,
        principalComponent: inst.principalComponent,
        interestComponent: inst.interestComponent,
        remainingBalance: inst.remainingBalance,
        paidAmount: paidAmt,
        penaltyAmount: 0,
        paymentDate: payDate,
        status: emiStatus,
        paymentRef
      });

      if (paymentRef) {
        await Payment.findByIdAndUpdate(paymentRef, { emiSchedule: emiDoc._id });
      }
    }

    rajeshLoan.paidEmiCount = 4;
    rajeshLoan.totalPaid = Math.round(totalRajeshPaid * 100) / 100;
    rajeshLoan.outstandingPrincipal = Math.round(rajeshOutP * 100) / 100;
    rajeshLoan.outstandingInterest = Math.round(rajeshOutI * 100) / 100;
    rajeshLoan.totalOutstanding = Math.round((rajeshLoan.totalPayable - rajeshLoan.totalPaid) * 100) / 100;
    await rajeshLoan.save();

    // 2. Priya Patel: Active Home Loan (₹45,00,000 @ 8.5% for 120 mo)
    const priyaApp = await LoanApplication.create({
      applicationNumber: 'LA-2026-000002',
      customer: customerUsers[1]._id,
      loanType: homeLoan._id,
      requestedAmount: 4500000,
      tenureMonths: 120,
      purpose: 'Apartment Purchase at Whitefield',
      financialSnapshot: customerSeedData[1].financial,
      employmentSnapshot: customerSeedData[1].employment,
      status: 'approved',
      assignedOfficer: officer2._id
    });

    const priyaStartDate = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    const priyaAmort = generateAmortizationSchedule(4500000, 8.5, 120, priyaStartDate);

    const priyaLoan = await Loan.create({
      loanNumber: 'LN-2026-000002',
      customer: customerUsers[1]._id,
      application: priyaApp._id,
      loanType: homeLoan._id,
      approvedAmount: 4500000,
      interestRate: 8.5,
      tenureMonths: 120,
      processingFee: 33750,
      netDisbursementAmount: 4466250,
      disbursementDate: priyaStartDate,
      disbursementRef: 'DISB-2026-ICICI-002',
      disbursedBy: finance._id,
      startDate: priyaStartDate,
      endDate: new Date(priyaStartDate.getTime() + 120 * 30 * 24 * 60 * 60 * 1000),
      emiAmount: priyaAmort.emiAmount,
      totalInterest: priyaAmort.totalInterest,
      totalPayable: priyaAmort.totalPayable,
      outstandingPrincipal: 4500000,
      outstandingInterest: priyaAmort.totalInterest,
      totalOutstanding: priyaAmort.totalPayable,
      totalPaid: 0,
      emiCount: 120,
      paidEmiCount: 0,
      overdueEmiCount: 0,
      status: 'active'
    });

    // Seed Priya installments (2 paid, 1 due, rest upcoming)
    let priyaPaid = 0;
    for (let i = 0; i < priyaAmort.schedule.length; i++) {
      const inst = priyaAmort.schedule[i];
      let emiStatus = 'upcoming';
      let paidAmt = 0;
      let payDate = null;
      let paymentRef = null;

      if (i < 2) {
        emiStatus = 'paid';
        paidAmt = inst.emiAmount;
        payDate = new Date(inst.dueDate);
        priyaPaid += paidAmt;

        const p = await Payment.create({
          transactionId: `TXN-2026-000${200 + i}`,
          receiptNumber: `RCP-2026-000${200 + i}`,
          loan: priyaLoan._id,
          customer: customerUsers[1]._id,
          amount: inst.emiAmount,
          lateFee: 0,
          totalPaid: inst.emiAmount,
          paymentMethod: 'net_banking',
          status: 'successful',
          paymentDate: payDate
        });
        paymentRef = p._id;
      } else if (i === 2) {
        emiStatus = 'due';
      }

      const emiDoc = await EMISchedule.create({
        loan: priyaLoan._id,
        customer: customerUsers[1]._id,
        emiNumber: inst.emiNumber,
        dueDate: inst.dueDate,
        emiAmount: inst.emiAmount,
        principalComponent: inst.principalComponent,
        interestComponent: inst.interestComponent,
        remainingBalance: inst.remainingBalance,
        paidAmount: paidAmt,
        penaltyAmount: 0,
        paymentDate: payDate,
        status: emiStatus,
        paymentRef
      });
      if (paymentRef) await Payment.findByIdAndUpdate(paymentRef, { emiSchedule: emiDoc._id });
    }

    priyaLoan.paidEmiCount = 2;
    priyaLoan.totalPaid = priyaPaid;
    priyaLoan.totalOutstanding = priyaLoan.totalPayable - priyaPaid;
    await priyaLoan.save();

    // 3. Vikram Malhotra: Overdue Business Loan with Penalty (₹15,00,000)
    const vikramApp = await LoanApplication.create({
      applicationNumber: 'LA-2026-000003',
      customer: customerUsers[2]._id,
      loanType: businessLoan._id,
      requestedAmount: 1500000,
      tenureMonths: 36,
      purpose: 'Fleet Expansion & Warehouse Depots',
      financialSnapshot: customerSeedData[2].financial,
      employmentSnapshot: customerSeedData[2].employment,
      status: 'approved',
      assignedOfficer: officer2._id
    });

    const vikramStartDate = new Date(Date.now() - 95 * 24 * 60 * 60 * 1000);
    const vikramAmort = generateAmortizationSchedule(1500000, 14.0, 36, vikramStartDate);

    const vikramLoan = await Loan.create({
      loanNumber: 'LN-2026-000003',
      customer: customerUsers[2]._id,
      application: vikramApp._id,
      loanType: businessLoan._id,
      approvedAmount: 1500000,
      interestRate: 14.0,
      tenureMonths: 36,
      processingFee: 30000,
      netDisbursementAmount: 1470000,
      disbursementDate: vikramStartDate,
      disbursementRef: 'DISB-2026-SBI-003',
      disbursedBy: finance._id,
      startDate: vikramStartDate,
      endDate: new Date(vikramStartDate.getTime() + 36 * 30 * 24 * 60 * 60 * 1000),
      emiAmount: vikramAmort.emiAmount,
      totalInterest: vikramAmort.totalInterest,
      totalPayable: vikramAmort.totalPayable,
      outstandingPrincipal: 1500000,
      outstandingInterest: vikramAmort.totalInterest,
      totalOutstanding: vikramAmort.totalPayable,
      totalPaid: 0,
      emiCount: 36,
      paidEmiCount: 1,
      overdueEmiCount: 2,
      status: 'overdue'
    });

    for (let i = 0; i < vikramAmort.schedule.length; i++) {
      const inst = vikramAmort.schedule[i];
      let emiStatus = 'upcoming';
      let paidAmt = 0;
      let penalty = 0;
      let daysOverdue = 0;
      let paymentRef = null;

      if (i === 0) {
        emiStatus = 'paid';
        paidAmt = inst.emiAmount;
        const p = await Payment.create({
          transactionId: `TXN-2026-000300`,
          receiptNumber: `RCP-2026-000300`,
          loan: vikramLoan._id,
          customer: customerUsers[2]._id,
          amount: inst.emiAmount,
          lateFee: 0,
          totalPaid: inst.emiAmount,
          paymentMethod: 'bank_transfer',
          status: 'successful'
        });
        paymentRef = p._id;
      } else if (i === 1) {
        emiStatus = 'overdue';
        daysOverdue = 35;
        penalty = Math.round((inst.emiAmount * 0.02 * (35 / 30)) * 100) / 100;
      } else if (i === 2) {
        emiStatus = 'overdue';
        daysOverdue = 5;
        penalty = Math.round((inst.emiAmount * 0.02 * (5 / 30)) * 100) / 100;
      }

      const emiDoc = await EMISchedule.create({
        loan: vikramLoan._id,
        customer: customerUsers[2]._id,
        emiNumber: inst.emiNumber,
        dueDate: inst.dueDate,
        emiAmount: inst.emiAmount,
        principalComponent: inst.principalComponent,
        interestComponent: inst.interestComponent,
        remainingBalance: inst.remainingBalance,
        paidAmount: paidAmt,
        penaltyAmount: penalty,
        daysOverdue,
        status: emiStatus,
        paymentRef
      });
      if (paymentRef) await Payment.findByIdAndUpdate(paymentRef, { emiSchedule: emiDoc._id });
    }

    vikramLoan.totalPaid = vikramAmort.schedule[0].emiAmount;
    vikramLoan.totalOutstanding = vikramLoan.totalPayable - vikramLoan.totalPaid;
    await vikramLoan.save();

    // 4. Ananya Deshmukh: Pending Disbursement Loan (₹3,50,000 Education Loan)
    const ananyaApp = await LoanApplication.create({
      applicationNumber: 'LA-2026-000004',
      customer: customerUsers[3]._id,
      loanType: educationLoan._id,
      requestedAmount: 350000,
      tenureMonths: 24,
      purpose: 'Data Science & AI Executive Certification',
      financialSnapshot: customerSeedData[3].financial,
      employmentSnapshot: customerSeedData[3].employment,
      status: 'approved',
      assignedOfficer: officer1._id,
      approvalDetails: {
        approvedAmount: 350000,
        interestRate: 8.0,
        tenureMonths: 24,
        processingFee: 1750,
        decisionBy: officer1._id,
        decisionDate: new Date(),
        remarks: 'Approved under executive education scheme.'
      }
    });

    await Loan.create({
      loanNumber: 'LN-2026-000004',
      customer: customerUsers[3]._id,
      application: ananyaApp._id,
      loanType: educationLoan._id,
      approvedAmount: 350000,
      interestRate: 8.0,
      tenureMonths: 24,
      processingFee: 1750,
      netDisbursementAmount: 348250,
      emiAmount: 15842.12,
      totalInterest: 30210.88,
      totalPayable: 380210.88,
      outstandingPrincipal: 350000,
      outstandingInterest: 30210.88,
      totalOutstanding: 380210.88,
      emiCount: 24,
      status: 'approved' // Ready for disbursement by Finance!
    });

    // 5. Arjun Verma: Fully Closed Loan (Personal Loan ₹2,00,000)
    const arjunApp = await LoanApplication.create({
      applicationNumber: 'LA-2026-000005',
      customer: customerUsers[4]._id,
      loanType: personalLoan._id,
      requestedAmount: 200000,
      tenureMonths: 6,
      purpose: 'Travel and Medical Expense',
      status: 'approved',
      assignedOfficer: officer1._id
    });

    const arjunStart = new Date(Date.now() - 210 * 24 * 60 * 60 * 1000);
    const arjunAmort = generateAmortizationSchedule(200000, 12.0, 6, arjunStart);

    const arjunLoan = await Loan.create({
      loanNumber: 'LN-2026-000005',
      customer: customerUsers[4]._id,
      application: arjunApp._id,
      loanType: personalLoan._id,
      approvedAmount: 200000,
      interestRate: 12.0,
      tenureMonths: 6,
      processingFee: 3000,
      netDisbursementAmount: 197000,
      disbursementDate: arjunStart,
      disbursementRef: 'DISB-2026-CITI-005',
      disbursedBy: finance._id,
      startDate: arjunStart,
      endDate: new Date(arjunStart.getTime() + 180 * 24 * 60 * 60 * 1000),
      emiAmount: arjunAmort.emiAmount,
      totalInterest: arjunAmort.totalInterest,
      totalPayable: arjunAmort.totalPayable,
      outstandingPrincipal: 0,
      outstandingInterest: 0,
      totalOutstanding: 0,
      totalPaid: arjunAmort.totalPayable,
      emiCount: 6,
      paidEmiCount: 6,
      overdueEmiCount: 0,
      status: 'closed',
      closedDate: new Date(arjunStart.getTime() + 180 * 24 * 60 * 60 * 1000),
      closureRemarks: 'All 6 EMIs received on time. Account officially closed.'
    });

    for (const inst of arjunAmort.schedule) {
      await EMISchedule.create({
        loan: arjunLoan._id,
        customer: customerUsers[4]._id,
        emiNumber: inst.emiNumber,
        dueDate: inst.dueDate,
        emiAmount: inst.emiAmount,
        principalComponent: inst.principalComponent,
        interestComponent: inst.interestComponent,
        remainingBalance: 0,
        paidAmount: inst.emiAmount,
        paymentDate: inst.dueDate,
        status: 'paid'
      });
    }

    // 6. Other Applications in various pipeline states
    // Sunita Nair: Submitted (Pending Assignment)
    await LoanApplication.create({
      applicationNumber: 'LA-2026-000006',
      customer: customerUsers[5]._id,
      loanType: vehicleLoan._id,
      requestedAmount: 850000,
      tenureMonths: 48,
      purpose: 'Electric SUV Purchase (Tata Nexon EV)',
      status: 'submitted',
      financialSnapshot: customerSeedData[5].financial,
      employmentSnapshot: customerSeedData[5].employment
    });

    // Karan Mehra: Under Review with Officer notes
    await LoanApplication.create({
      applicationNumber: 'LA-2026-000007',
      customer: customerUsers[6]._id,
      loanType: personalLoan._id,
      requestedAmount: 400000,
      tenureMonths: 24,
      purpose: 'Wedding Expenses',
      status: 'under_review',
      assignedOfficer: officer1._id,
      verificationNotes: [
        { note: 'Applicant employment verified with HR. Salary slip authenticated.', officer: officer1._id }
      ]
    });

    // Neha Gupta: Documents Required
    await LoanApplication.create({
      applicationNumber: 'LA-2026-000008',
      customer: customerUsers[7]._id,
      loanType: educationLoan._id,
      requestedAmount: 1200000,
      tenureMonths: 60,
      purpose: 'Masters Degree in Canada',
      status: 'documents_required',
      assignedOfficer: officer2._id,
      requestedDocumentsDetails: 'Please provide certified university acceptance letter and co-borrower bank statement.'
    });

    // Deepak Sen: Rejected
    await LoanApplication.create({
      applicationNumber: 'LA-2026-000009',
      customer: customerUsers[8]._id,
      loanType: businessLoan._id,
      requestedAmount: 3000000,
      tenureMonths: 48,
      purpose: 'Commercial Space Acquisition',
      status: 'rejected',
      assignedOfficer: officer2._id,
      rejectionReason: 'Debt-to-Income ratio exceeds threshold of 55%.'
    });

    // Ritu Kapoor: Under Verification Pending
    await LoanApplication.create({
      applicationNumber: 'LA-2026-000010',
      customer: customerUsers[9]._id,
      loanType: vehicleLoan._id,
      requestedAmount: 1400000,
      tenureMonths: 60,
      purpose: 'Sedan Purchase (Honda City Hybrid)',
      status: 'verification_pending',
      assignedOfficer: officer1._id
    });

    console.log('[Seed] Creating Support Tickets...');
    await SupportTicket.create({
      ticketNumber: 'TKT-2026-000001',
      customer: customerUsers[0]._id,
      subject: 'EMI Auto-Debit Inquiry for Next Installment',
      category: 'emi',
      priority: 'medium',
      status: 'in_progress',
      assignedTo: officer1._id,
      messages: [
        {
          sender: customerUsers[0]._id,
          senderRole: 'customer',
          senderName: customerUsers[0].name,
          message: 'Can I change my preferred auto-debit date from 5th to 10th of every month?'
        },
        {
          sender: officer1._id,
          senderRole: 'officer',
          senderName: officer1.name,
          message: 'Hello Rajesh, EMI cycle adjustments can be executed subject to NACH mandate re-submission. We have initiated the request.'
        }
      ]
    });

    await SupportTicket.create({
      ticketNumber: 'TKT-2026-000002',
      customer: customerUsers[2]._id,
      subject: 'Waiver Request for Late Fee Penalty',
      category: 'payment',
      priority: 'high',
      status: 'open',
      messages: [
        {
          sender: customerUsers[2]._id,
          senderRole: 'customer',
          senderName: customerUsers[2].name,
          message: 'Our corporate banking portal was undergoing maintenance for 3 days. Kindly consider waiving the late fee.'
        }
      ]
    });

    console.log('[Seed] Creating Notifications...');
    // Notifications for Admin
    await Notification.create({
      recipient: admin._id,
      type: 'new_application',
      title: 'New Application Received',
      message: 'Sunita Nair submitted a Vehicle Loan application for ₹8,50,000.',
      link: '/applications'
    });

    await Notification.create({
      recipient: admin._id,
      type: 'emi_overdue',
      title: 'Overdue Alert: Vikram Malhotra',
      message: 'Business Loan LN-2026-000003 is overdue by 35 days.',
      link: '/loans'
    });

    // Notifications for Rajesh (Customer)
    await Notification.create({
      recipient: customerUsers[0]._id,
      type: 'loan_disbursed',
      title: 'Loan Disbursed Successfully',
      message: 'Personal loan LN-2026-000001 has been disbursed to your HDFC bank account.',
      link: `/loans/${rajeshLoan._id}`
    });

    await Notification.create({
      recipient: customerUsers[0]._id,
      type: 'payment_successful',
      title: 'EMI Repayment Confirmed',
      message: 'Installment #4 payment received. Receipt RCP-2026-000103 generated.',
      link: `/loans/${rajeshLoan._id}`
    });

    console.log('[Seed] Recording Audit Logs...');
    const auditActions = [
      { action: 'SYSTEM_BOOTSTRAP', entity: 'System', desc: 'Initial system initialization and credit rules configured' },
      { action: 'LOAN_APPLICATION_SUBMITTED', entity: 'LoanApplication', entityId: 'LA-2026-000001', desc: 'Rajesh Sharma submitted Personal Loan application' },
      { action: 'LOAN_APPLICATION_APPROVED', entity: 'LoanApplication', entityId: 'LA-2026-000001', desc: 'Approved by Alexander Sterling (Admin)' },
      { action: 'LOAN_DISBURSED', entity: 'Loan', entityId: 'LN-2026-000001', desc: 'Disbursed ₹4,92,500 by Robert Hayes (Finance)' },
      { action: 'PAYMENT_RECEIVED', entity: 'Payment', entityId: 'TXN-2026-000103', desc: 'Rajesh Sharma paid EMI #4 of ₹16,607.16' },
      { action: 'OVERDUE_PENALTY_APPLIED', entity: 'EMISchedule', entityId: 'LN-2026-000003', desc: 'Late penalty of ₹1,024 applied to Vikram Malhotra installment #2' }
    ];

    for (const a of auditActions) {
      await AuditLog.create({
        user: admin._id,
        userName: admin.name,
        role: admin.role,
        action: a.action,
        entity: a.entity,
        entityId: a.entityId || 'SYS-01',
        description: a.desc,
        timestamp: new Date(Date.now() - Math.floor(Math.random() * 864000000))
      });
    }

    console.log('--------------------------------------------------');
    console.log('✅ DATABASE SEEDING COMPLETED SUCCESSFULLY!');
    console.log('Demo Accounts:');
    console.log(' - Admin: admin@example.com / Admin@123');
    console.log(' - Loan Officer 1: officer.sarah@example.com / Officer@123');
    console.log(' - Loan Officer 2: officer.david@example.com / Officer@123');
    console.log(' - Finance Officer: finance.robert@example.com / Finance@123');
    console.log(' - Customer: customer.rajesh@example.com / Customer@123');
    console.log('--------------------------------------------------');

    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error('Seeding fatal error:', error);
    process.exit(1);
  }
};

seedDatabase();
