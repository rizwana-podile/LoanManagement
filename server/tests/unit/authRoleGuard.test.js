const { authorize } = require('../../middleware/auth');

const makeRes = () => ({ statusCode: 200, body: null, status(c){this.statusCode=c;return this;}, json(d){this.body=d;return this;} });

describe('authorize middleware (Jest)', () => {
  test('calls next when req.user has an allowed role', () => {
    const next = jest.fn();
    authorize('admin', 'officer')({ user: { role: 'officer' } }, makeRes(), next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  test('returns 403 when user role is not permitted', () => {
    const next = jest.fn();
    const res = makeRes();
    authorize('admin')({ user: { role: 'customer' } }, res, next);
    expect(res.statusCode).toBe(403);
    expect(next).not.toHaveBeenCalled();
  });
});
