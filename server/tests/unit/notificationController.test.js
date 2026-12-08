const test = require('node:test');
const assert = require('node:assert/strict');
const notificationController = require('../../controllers/notificationController');

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; }
  };
}

test('parseNotificationLimit clamps limit between 1 and 100 with default 50', () => {
  assert.equal(notificationController._helpers.parseNotificationLimit(undefined), 50);
  assert.equal(notificationController._helpers.parseNotificationLimit('-5'), 50);
  assert.equal(notificationController._helpers.parseNotificationLimit('5000'), 100);
  assert.equal(notificationController._helpers.parseNotificationLimit('25'), 25);
});

test('markAsRead returns 400 when notification ID is not a valid ObjectId', async () => {
  const res = createRes();
  await notificationController.markAsRead({ params: { id: 'bad-id' }, user: { _id: '507f1f77bcf86cd799439011' } }, res);
  assert.equal(res.statusCode, 400);
});
