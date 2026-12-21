const notificationController = require('../../controllers/notificationController');

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; }
  };
}

describe('notificationController bounds and ObjectId guards', () => {
  test('parseNotificationLimit clamps limit between 1 and 100 with default 50', () => {
    expect(notificationController._helpers.parseNotificationLimit(undefined)).toBe(50);
    expect(notificationController._helpers.parseNotificationLimit('-5')).toBe(50);
    expect(notificationController._helpers.parseNotificationLimit('5000')).toBe(100);
    expect(notificationController._helpers.parseNotificationLimit('25')).toBe(25);
  });

  test('markAsRead returns 400 when notification ID is not a valid ObjectId', async () => {
    const res = createRes();
    await notificationController.markAsRead({ params: { id: 'bad-id' }, user: { _id: '507f1f77bcf86cd799439011' } }, res);
    expect(res.statusCode).toBe(400);
  });
});
