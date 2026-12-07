const SupportTicket = require('../../models/SupportTicket');
const { createTicket, replyTicket, updateTicketStatus, getTickets } = require('../../controllers/ticketController');

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(p) { this.body = p; return this; }
  };
}

describe('TicketController ownership & validation guards', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('rejects invalid category or priority in createTicket', async () => {
    const res1 = createMockRes();
    await createTicket(
      { user: { _id: 'c1', role: 'customer', name: 'C' }, body: { subject: 'Help', message: 'Hi', category: 'bogus' } },
      res1
    );
    expect(res1.statusCode).toBe(400);

    const res2 = createMockRes();
    await createTicket(
      { user: { _id: 'c1', role: 'customer', name: 'C' }, body: { subject: 'Help', message: 'Hi', priority: 'critical' } },
      res2
    );
    expect(res2.statusCode).toBe(400);
  });

  test('blocks customer from replying to another customer ticket (IDOR)', async () => {
    jest.spyOn(SupportTicket, 'findById').mockReturnValue({
      populate: jest.fn().mockResolvedValue({
        _id: 't1',
        customer: { _id: 'owner-customer-id' },
        messages: []
      })
    });

    const res = createMockRes();
    await replyTicket(
      { params: { id: 't1' }, user: { _id: 'other-customer-id', role: 'customer', name: 'Other' }, body: { message: 'Hello' } },
      res
    );

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('rejects invalid ticket status updates before querying DB', async () => {
    const findSpy = jest.spyOn(SupportTicket, 'findById');
    const res = createMockRes();

    await updateTicketStatus({ params: { id: 't1' }, body: { status: 'archived' } }, res);
    expect(res.statusCode).toBe(400);
    expect(findSpy).not.toHaveBeenCalled();
  });

  test('escapes regex metacharacters in getTickets search', async () => {
    let capturedQuery;
    const chain = {
      populate() { return this; },
      sort: jest.fn().mockResolvedValue([])
    };
    jest.spyOn(SupportTicket, 'find').mockImplementation((q) => {
      capturedQuery = q;
      return chain;
    });

    const res = createMockRes();
    await getTickets({ user: { _id: 'a1', role: 'admin' }, query: { search: 'TKT-(123)?' } }, res);
    expect(res.statusCode).toBe(200);
    expect(capturedQuery.$or[0].ticketNumber.$regex).toBe('TKT-\\(123\\)\\?');
  });
});
