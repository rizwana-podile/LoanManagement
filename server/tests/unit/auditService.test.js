const AuditLog = require('../../models/AuditLog');
const { logAudit } = require('../../services/auditService');

describe('auditService (Jest)', () => {
  test('extracts first IP from x-forwarded-for and handles missing headers safely', async () => {
    const saveSpy = jest.spyOn(AuditLog.prototype, 'save').mockResolvedValue(undefined);
    try {
      const entry = await logAudit({
        action: 'TEST_ACTION',
        entity: 'Loan',
        entityId: null,
        description: 'desc',
        req: { headers: { 'x-forwarded-for': '203.0.113.5, 10.0.0.1', 'user-agent': 'jest' } }
      });
      expect(entry.ipAddress).toBe('203.0.113.5');
      expect(entry.entityId).toBe('');
      expect(saveSpy).toHaveBeenCalledTimes(1);
    } finally {
      saveSpy.mockRestore();
    }
  });
});
