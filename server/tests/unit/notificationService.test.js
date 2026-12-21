const { createNotification, notifyRoles } = require('../../services/notificationService');

describe('notificationService (Jest)', () => {
  test('returns null when recipient, title, or message is missing', async () => {
    expect(await createNotification({ recipient: null, title: 'Hi', message: 'Msg' })).toBeNull();
    expect(await createNotification({ recipient: 'u1', title: '  ', message: 'Msg' })).toBeNull();
    expect(await createNotification({ recipient: 'u1', title: 'Hi', message: '' })).toBeNull();
  });

  test('returns 0 when notifyRoles receives an empty role list', async () => {
    expect(await notifyRoles([], { title: 'Hi', message: 'Msg' })).toBe(0);
  });
});
