const { parseReportDateRange, formatCsvCell, buildReportCsv } = require('../../utils/reportHelpers');
const { getReport } = require('../../controllers/reportController');

describe('Report CSV export & date validation helpers', () => {
  test('validates fromDate/toDate format and inverted date ranges', () => {
    expect(parseReportDateRange('bad-date', null).error).toMatch(/fromDate/i);
    expect(parseReportDateRange(null, 'bad-date').error).toMatch(/toDate/i);
    expect(parseReportDateRange('2026-06-20', '2026-06-10').error).toMatch(/later than/i);

    const valid = parseReportDateRange('2026-06-01', '2026-06-15');
    expect(valid.error).toBeUndefined();
    expect(valid.filter.$gte).toBeInstanceOf(Date);
    expect(valid.filter.$lte).toBeInstanceOf(Date);
  });

  test('neutralizes CSV formula injection payloads and escapes quotes', () => {
    expect(formatCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    expect(formatCsvCell('+1234')).toBe('"\'+1234"');
    expect(formatCsvCell('-500')).toBe('"\'-500"');
    expect(formatCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
    expect(formatCsvCell(null)).toBe('""');

    const csv = buildReportCsv(['name', 'formula'], [{ name: 'Rajesh', formula: '=1+1' }]);
    expect(csv).toBe('name,formula\n"Rajesh","\'=1+1"');
  });

  test('getReport returns 400 on invalid date query params', async () => {
    const res = {
      statusCode: 200,
      body: null,
      status(c) { this.statusCode = c; return this; },
      json(p) { this.body = p; return this; }
    };

    await getReport({ params: { reportType: 'revenue' }, query: { fromDate: 'invalid' } }, res);
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
