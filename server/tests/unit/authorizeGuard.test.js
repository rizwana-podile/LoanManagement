const { authorize } = require('../../middleware/auth');

function mkRes() {
  const res = { statusCode: 200, body: null };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  return res;
}

describe('Apex Lending authorize middleware', () => {
  test('returns 401 when req.user is missing instead of throwing TypeError', () => {
    const res = mkRes();
    const next = jest.fn();
    authorize('admin')({}, res, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(401);
  });

  test('enforces role checks cleanly', () => {
    const next = jest.fn();
    authorize('officer', 'admin')({ user: { role: 'officer' } }, mkRes(), next);
    expect(next).toHaveBeenCalledTimes(1);

    const forbidden = mkRes();
    authorize('admin')({ user: { role: 'customer' } }, forbidden, jest.fn());
    expect(forbidden.statusCode).toBe(403);
  });
});
