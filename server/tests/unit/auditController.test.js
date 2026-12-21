const AuditLog = require('../../models/AuditLog');
const SystemSetting = require('../../models/SystemSetting');
const { getAuditLogs, updateSettings } = require('../../controllers/auditController');

const makeRes = () => ({ statusCode: 200, body: null, status(c){this.statusCode=c;return this;}, json(d){this.body=d;return this;} });

describe('auditController guards (Jest)', () => {
  test('escapes regex metacharacters and clamps pagination', async () => {
    let capturedFilter;
    let capturedSkip;
    let capturedLimit;
    AuditLog.countDocuments = jest.fn(async (q) => { capturedFilter = q; return 0; });
    AuditLog.find = jest.fn(() => ({
      sort: () => ({
        skip: (s) => { capturedSkip = s; return {
          limit: async (l) => { capturedLimit = l; return []; }
        }; }
      })
    }));
    const res = makeRes();
    await getAuditLogs({ query: { search: 'LOAN_(1).*', page: '-3', limit: '9999' } }, res);
    expect(res.body.success).toBe(true);
    expect(capturedFilter.$or[0].userName.$regex).toBe('LOAN_\\(1\\)\\.\\*');
    expect(capturedSkip).toBe(0);
    expect(capturedLimit).toBe(100);
  });

  test('rejects out-of-range interest rate in updateSettings', async () => {
    SystemSetting.findOne = jest.fn();
    const res = makeRes();
    await updateSettings({ body: { defaultInterestRate: 150 }, user: { _id: '1', name: 'Admin', role: 'admin' } }, res);
    expect(res.statusCode).toBe(400);
  });
});
