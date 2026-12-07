function parseReportDateRange(fromDate, toDate) {
  const filter = {};
  let parsedFrom = null;
  let parsedTo = null;

  if (fromDate) {
    parsedFrom = new Date(fromDate);
    if (Number.isNaN(parsedFrom.getTime())) {
      return { error: 'Invalid fromDate query parameter' };
    }
    filter.$gte = parsedFrom;
  }

  if (toDate) {
    parsedTo = new Date(toDate);
    if (Number.isNaN(parsedTo.getTime())) {
      return { error: 'Invalid toDate query parameter' };
    }
    parsedTo.setHours(23, 59, 59, 999);
    filter.$lte = parsedTo;
  }

  if (parsedFrom && parsedTo && parsedFrom > parsedTo) {
    return { error: 'fromDate cannot be later than toDate' };
  }

  return { filter };
}

function formatCsvCell(rawValue) {
  let str = String(rawValue ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function buildReportCsv(columns, reportData) {
  const header = columns.join(',');
  const rows = reportData.map((row) =>
    columns.map((col) => formatCsvCell(row[col])).join(',')
  );
  return [header, ...rows].join('\n');
}

module.exports = {
  parseReportDateRange,
  formatCsvCell,
  buildReportCsv
};
