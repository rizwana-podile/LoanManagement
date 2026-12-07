const User = require('../../models/User');
const { forgotPassword, resetPassword, updateProfile, hashResetToken } = require('../../controllers/authController');

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

describe('AuthController password reset & profile security', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('forgotPassword returns uniform 200 for unknown emails without leaking existence', async () => {
    jest.spyOn(User, 'findOne').mockResolvedValue(null);

    const res = createMockRes();
    await forgotPassword({ body: { email: 'missing@example.com' } }, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.demoResetToken).toBeUndefined();
  });

  test('forgotPassword stores SHA-256 hashed token rather than plaintext token', async () => {
    const fakeUser = {
      status: 'active',
      resetPasswordToken: null,
      resetPasswordExpire: null,
      save: jest.fn().mockResolvedValue(true)
    };
    jest.spyOn(User, 'findOne').mockResolvedValue(fakeUser);

    const res = createMockRes();
    await forgotPassword({ body: { email: 'user@example.com' } }, res);

    expect(res.statusCode).toBe(200);
    expect(typeof res.body.demoResetToken).toBe('string');
    expect(res.body.demoResetToken).toHaveLength(48);
    expect(fakeUser.resetPasswordToken).toBe(hashResetToken(res.body.demoResetToken));
    expect(fakeUser.resetPasswordToken).not.toBe(res.body.demoResetToken);
  });

  test('resetPassword rejects missing resetToken or short newPassword before DB lookup', async () => {
    const findSpy = jest.spyOn(User, 'findOne');

    const res1 = createMockRes();
    await resetPassword({ body: { newPassword: 'Password123' } }, res1);
    expect(res1.statusCode).toBe(400);

    const res2 = createMockRes();
    await resetPassword({ body: { resetToken: 'abc', newPassword: '123' } }, res2);
    expect(res2.statusCode).toBe(400);

    expect(findSpy).not.toHaveBeenCalled();
  });

  test('updateProfile enforces minimum password length', async () => {
    const res = createMockRes();
    await updateProfile({ user: { _id: 'u1' }, body: { password: '123' } }, res);
    expect(res.statusCode).toBe(400);
  });
});
