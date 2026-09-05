import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import {
  HelpCircle,
  PlusCircle,
  MessageSquare,
  Send,
  User,
  Clock,
  CheckCircle2,
  AlertCircle,
  Filter
} from 'lucide-react';

const SupportDeskPage = () => {
  const { user, role } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // New ticket modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('general');
  const [priority, setPriority] = useState('medium');
  const [initialMessage, setInitialMessage] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await api.get('/tickets');
      setTickets(res.data.tickets || []);
      if (res.data.tickets?.length > 0 && !selectedTicket) {
        setSelectedTicket(res.data.tickets[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await api.post('/tickets', {
        subject,
        category,
        priority,
        message: initialMessage
      });
      setCreateModalOpen(false);
      setSubject('');
      setInitialMessage('');
      fetchTickets();
      setSelectedTicket(res.data.ticket);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create ticket');
    } finally {
      setCreating(false);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyMessage || !selectedTicket) return;

    setSendingReply(true);
    try {
      const res = await api.post(`/tickets/${selectedTicket._id}/reply`, {
        message: replyMessage
      });
      setReplyMessage('');
      setSelectedTicket(res.data.ticket);
      fetchTickets();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send reply');
    } finally {
      setSendingReply(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    if (!selectedTicket) return;
    try {
      const res = await api.put(`/tickets/${selectedTicket._id}/status`, { status: newStatus });
      setSelectedTicket(res.data.ticket);
      fetchTickets();
    } catch (err) {
      alert('Status change failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Customer Support Desk</h1>
          <p className="text-xs text-slate-500 mt-1">
            Official ticketing channel for loan servicing, EMI clarifications, and document support
          </p>
        </div>

        {role === 'customer' && (
          <button
            onClick={() => setCreateModalOpen(true)}
            className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 flex items-center gap-1.5 self-start sm:self-auto transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            Raise Support Request
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner text="Connecting to support server..." />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No support tickets"
          description="There are currently no active support conversations."
          action={
            role === 'customer' ? (
              <button
                onClick={() => setCreateModalOpen(true)}
                className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-bold"
              >
                Raise New Ticket
              </button>
            ) : null
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[720px]">
          {/* Left Col: Tickets List */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-100 font-bold text-xs text-slate-700 uppercase tracking-wider">
              Tickets ({tickets.length})
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {tickets.map((t) => {
                const isSelected = selectedTicket?._id === t._id;
                return (
                  <div
                    key={t._id}
                    onClick={() => setSelectedTicket(t)}
                    className={`p-4 cursor-pointer transition-colors ${
                      isSelected ? 'bg-brand-50/70 border-l-4 border-brand-600' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-brand-700">{t.ticketNumber}</span>
                      <StatusBadge status={t.status} size="sm" />
                    </div>

                    <h4 className="text-xs font-bold text-slate-900 mt-1 line-clamp-1">{t.subject}</h4>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2">
                      <span className="capitalize">{t.category} • {t.priority}</span>
                      <span>{new Date(t.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 2 Cols: Interactive Conversation Thread */}
          {selectedTicket ? (
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col overflow-hidden">
              {/* Thread Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-500">{selectedTicket.ticketNumber}</span>
                    <StatusBadge status={selectedTicket.status} size="sm" />
                    <span className="text-xs font-semibold px-2 py-0.5 bg-slate-200 text-slate-700 rounded capitalize">
                      {selectedTicket.category}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 mt-1">{selectedTicket.subject}</h3>
                  <p className="text-[11px] text-slate-400">
                    Opened by {selectedTicket.customer?.name} ({selectedTicket.customer?.email}) on {new Date(selectedTicket.createdAt).toLocaleDateString()}
                  </p>
                </div>

                {role !== 'customer' && (
                  <div className="flex items-center gap-1.5 self-end sm:self-auto">
                    <select
                      value={selectedTicket.status}
                      onChange={(e) => handleStatusChange(e.target.value)}
                      className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="waiting_for_customer">Waiting for Customer</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                {selectedTicket.messages?.map((msg, idx) => {
                  const isMe = msg.sender?.toString() === user?._id?.toString() || msg.senderRole === role;
                  return (
                    <div
                      key={idx}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[11px] font-bold text-slate-700">{msg.senderName}</span>
                        <span className="text-[10px] text-slate-400 capitalize">({msg.senderRole})</span>
                        <span className="text-[10px] text-slate-400">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>

                      <div
                        className={`p-3.5 rounded-2xl max-w-lg text-xs leading-relaxed ${
                          isMe
                            ? 'bg-brand-600 text-white rounded-br-xs'
                            : 'bg-slate-100 text-slate-800 rounded-bl-xs'
                        }`}
                      >
                        {msg.message}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Reply Input Form */}
              <form onSubmit={handleSendReply} className="p-4 border-t border-slate-100 bg-slate-50/50 flex gap-2">
                <input
                  type="text"
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Type your message / clarification..."
                  className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                  required
                />
                <button
                  type="submit"
                  disabled={sendingReply}
                  className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sendingReply ? 'Sending...' : 'Reply'}
                </button>
              </form>
            </div>
          ) : (
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-center p-12 text-slate-400 text-xs">
              Select a ticket on the left to review message thread
            </div>
          )}
        </div>
      )}

      {/* CREATE TICKET MODAL */}
      {createModalOpen && (
        <Modal
          isOpen={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          title="Raise Customer Support Ticket"
          subtitle="Direct assistance regarding loans, repayments, and documents"
          maxWidth="max-w-lg"
        >
          <form onSubmit={handleCreateTicket} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject / Issue Summary</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Inquire about next installment auto-debit"
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="general">General Support</option>
                  <option value="emi">EMI Clarification</option>
                  <option value="payment">Payment Issue</option>
                  <option value="document">Document Issue</option>
                  <option value="closure">Loan Closure Request</option>
                  <option value="address">Address Update</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={4}
                value={initialMessage}
                onChange={(e) => setInitialMessage(e.target.value)}
                placeholder="Explain the matter in detail..."
                required
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-md shadow-brand-500/20"
              >
                {creating ? 'Dispatching...' : 'Open Ticket'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default SupportDeskPage;
