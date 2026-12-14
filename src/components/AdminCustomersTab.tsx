import { Fragment, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Ban,
  Check,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { formatINR } from '../data/products';
import { inferCityFromPinCode, isValidIndianPinCode } from '../lib/deliveryEstimator';
import {
  ADMIN_EMAIL,
  type AdminCustomerUpdateInput,
  type CustomerProfile,
} from '../lib/firebase';
import type { ShippingDetails } from '../types/cart';

interface CustomerOrderStats {
  orderCount: number;
  totalSpent: number;
  lastOrderAt?: string;
}

interface AdminCustomersTabProps {
  customers: CustomerProfile[];
  customerOrderStats: Map<string, CustomerOrderStats>;
  loadingData: boolean;
  isVerifiedAdmin: boolean;
  currentAdminUid?: string | null;
  onUpdateCustomer: (uid: string, input: AdminCustomerUpdateInput) => Promise<void>;
  onToggleBlockCustomer: (uid: string, isBlocked: boolean, reason?: string) => Promise<void>;
  onDeleteCustomer: (uid: string) => Promise<void>;
  formatDateTime: (iso?: string) => string;
}

type CustomerStatusFilter = 'all' | 'active' | 'blocked';

interface EditCustomerFormState {
  displayName: string;
  email: string;
  phone: string;
  includeShipping: boolean;
  shipFullName: string;
  shipPhone: string;
  shipAddress: string;
  shipCity: string;
  shipPinCode: string;
}

export function AdminCustomersTab({
  customers,
  customerOrderStats,
  loadingData,
  isVerifiedAdmin,
  currentAdminUid,
  onUpdateCustomer,
  onToggleBlockCustomer,
  onDeleteCustomer,
  formatDateTime,
}: AdminCustomersTabProps) {
  const [customerSearch, setCustomerSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<CustomerStatusFilter>('all');

  // Inline Edit State
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditCustomerFormState | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  // Inline Block Confirmation State
  const [blockingUid, setBlockingUid] = useState<string | null>(null);
  const [blockReasonInput, setBlockReasonInput] = useState('');

  // Inline Delete Confirmation State
  const [deletingUid, setDeletingUid] = useState<string | null>(null);

  // Busy & Feedback State
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const counts = useMemo(() => {
    const blocked = customers.filter((c) => c.isBlocked).length;
    return {
      total: customers.length,
      blocked,
      active: customers.length - blocked,
    };
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusFilter === 'active' && c.isBlocked) return false;
      if (statusFilter === 'blocked' && !c.isBlocked) return false;
      if (!q) return true;
      return (
        c.displayName.toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q) ||
        (c.phone ?? '').toLowerCase().includes(q) ||
        (c.savedShipping?.fullName ?? '').toLowerCase().includes(q) ||
        (c.savedShipping?.city ?? '').toLowerCase().includes(q) ||
        (c.savedShipping?.pinCode ?? '').toLowerCase().includes(q) ||
        (c.blockedReason ?? '').toLowerCase().includes(q)
      );
    });
  }, [customers, customerSearch, statusFilter]);

  const isStoreOwnerRecord = (customer: CustomerProfile): boolean => {
    if (currentAdminUid && customer.uid === currentAdminUid) return true;
    if (customer.email && customer.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) return true;
    return false;
  };

  const openEditor = (customer: CustomerProfile) => {
    setActionFeedback(null);
    setBlockingUid(null);
    setDeletingUid(null);
    setEditError(null);
    setEditingUid(customer.uid);
    const hasShipping = Boolean(customer.savedShipping);
    setEditForm({
      displayName: customer.displayName || customer.savedShipping?.fullName || '',
      email: customer.email ?? '',
      phone: (customer.phone || customer.savedShipping?.phone || '').replace(/\D/g, '').slice(-10),
      includeShipping: hasShipping,
      shipFullName: customer.savedShipping?.fullName ?? customer.displayName ?? '',
      shipPhone: (customer.savedShipping?.phone || customer.phone || '')
        .replace(/\D/g, '')
        .slice(-10),
      shipAddress: customer.savedShipping?.address ?? '',
      shipCity: customer.savedShipping?.city ?? '',
      shipPinCode: customer.savedShipping?.pinCode ?? '',
    });
  };

  const cancelEditor = () => {
    setEditingUid(null);
    setEditForm(null);
    setEditError(null);
  };

  const handleSaveEdit = async (e: FormEvent, customer: CustomerProfile) => {
    e.preventDefault();
    if (!editForm) return;
    setEditError(null);
    setActionFeedback(null);

    if (!isVerifiedAdmin) {
      setEditError(`Connect store owner Gmail (${ADMIN_EMAIL}) above to modify customers.`);
      return;
    }

    const cleanName = editForm.displayName.trim();
    if (!cleanName) {
      setEditError('Customer display name is required.');
      return;
    }

    const cleanPhoneDigits = editForm.phone.replace(/\D/g, '').slice(-10);
    if (editForm.phone.trim() && cleanPhoneDigits.length !== 10) {
      setEditError('Mobile number must be 10 digits (or leave empty).');
      return;
    }

    let nextShipping: ShippingDetails | null | undefined;
    if (editForm.includeShipping) {
      const shipFullName = editForm.shipFullName.trim() || cleanName;
      const shipPhone = editForm.shipPhone.replace(/\D/g, '').slice(-10);
      const shipAddress = editForm.shipAddress.trim();
      const shipCity = editForm.shipCity.trim();
      const shipPinCode = editForm.shipPinCode.replace(/\D/g, '').slice(0, 6);

      if (shipPhone.length !== 10) {
        setEditError('Delivery mobile number must be 10 digits.');
        return;
      }
      if (shipAddress.length < 3) {
        setEditError('Street address must be at least 3 characters.');
        return;
      }
      if (!shipCity) {
        setEditError('Delivery city is required.');
        return;
      }
      if (!isValidIndianPinCode(shipPinCode)) {
        setEditError('Delivery PIN code must be a valid 6-digit Indian PIN.');
        return;
      }

      nextShipping = {
        fullName: shipFullName,
        phone: shipPhone,
        address: shipAddress,
        city: shipCity,
        pinCode: shipPinCode,
      };
    } else if (customer.savedShipping) {
      nextShipping = null;
    }

    setBusyUid(customer.uid);
    try {
      await onUpdateCustomer(customer.uid, {
        displayName: cleanName,
        email: editForm.email.trim(),
        phone: cleanPhoneDigits,
        savedShipping: nextShipping,
      });
      setEditingUid(null);
      setEditForm(null);
      setActionFeedback({
        type: 'success',
        message: `Updated customer details for ${cleanName}.`,
      });
    } catch {
      setEditError('Could not save customer changes. Please check permissions and try again.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleConfirmBlock = async (customer: CustomerProfile) => {
    setActionFeedback(null);
    if (!isVerifiedAdmin) {
      setActionFeedback({
        type: 'error',
        message: `Connect store owner Gmail (${ADMIN_EMAIL}) above to block customers.`,
      });
      return;
    }
    setBusyUid(customer.uid);
    try {
      await onToggleBlockCustomer(customer.uid, true, blockReasonInput.trim());
      setBlockingUid(null);
      setBlockReasonInput('');
      setActionFeedback({
        type: 'success',
        message: `${customer.savedShipping?.fullName || customer.displayName} has been blocked from placing new orders.`,
      });
    } catch {
      setActionFeedback({
        type: 'error',
        message: `Failed to block ${customer.displayName}. Please retry.`,
      });
    } finally {
      setBusyUid(null);
    }
  };

  const handleUnblock = async (customer: CustomerProfile) => {
    setActionFeedback(null);
    if (!isVerifiedAdmin) {
      setActionFeedback({
        type: 'error',
        message: `Connect store owner Gmail (${ADMIN_EMAIL}) above to unblock customers.`,
      });
      return;
    }
    setBusyUid(customer.uid);
    try {
      await onToggleBlockCustomer(customer.uid, false);
      setActionFeedback({
        type: 'success',
        message: `${customer.savedShipping?.fullName || customer.displayName} has been unblocked.`,
      });
    } catch {
      setActionFeedback({
        type: 'error',
        message: `Failed to unblock ${customer.displayName}. Please retry.`,
      });
    } finally {
      setBusyUid(null);
    }
  };

  const handleConfirmDelete = async (customer: CustomerProfile) => {
    setActionFeedback(null);
    if (!isVerifiedAdmin) {
      setActionFeedback({
        type: 'error',
        message: `Connect store owner Gmail (${ADMIN_EMAIL}) above to delete customers.`,
      });
      return;
    }
    setBusyUid(customer.uid);
    try {
      await onDeleteCustomer(customer.uid);
      setDeletingUid(null);
      if (editingUid === customer.uid) cancelEditor();
      setActionFeedback({
        type: 'success',
        message: `Deleted customer profile for ${customer.savedShipping?.fullName || customer.displayName}.`,
      });
    } catch {
      setActionFeedback({
        type: 'error',
        message: `Failed to delete ${customer.displayName}. Please retry.`,
      });
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search + Status Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#787F7C] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={customerSearch}
            onChange={(e) => setCustomerSearch(e.target.value)}
            placeholder="Search customer name, Gmail, mobile number, city, or PIN..."
            className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-white border border-[#171918]/15 rounded-lg text-[#171918] focus:outline-none focus:border-[#007A6E]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as CustomerStatusFilter)}
          aria-label="Filter customers by account status"
          className="px-3 py-2 text-xs sm:text-sm bg-white border border-[#171918]/15 rounded-lg text-[#171918] focus:outline-none focus:border-[#007A6E]"
        >
          <option value="all">All Customers ({counts.total})</option>
          <option value="active">Active ({counts.active})</option>
          <option value="blocked">Blocked ({counts.blocked})</option>
        </select>
      </div>

      {/* Feedback Banner */}
      {actionFeedback && (
        <div
          className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            actionFeedback.type === 'success'
              ? 'bg-[#007A6E]/8 border-[#007A6E]/25 text-[#00635A]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            {actionFeedback.type === 'success' ? (
              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            {actionFeedback.message}
          </span>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            aria-label="Dismiss notice"
            className="p-1 rounded hover:bg-black/5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {loadingData && customers.length === 0 ? (
        <p className="text-sm text-[#5C6360] py-10 text-center">Loading customers...</p>
      ) : filteredCustomers.length === 0 ? (
        <div className="py-12 text-center bg-white rounded-xl border border-[#171918]/10">
          <Users className="w-8 h-8 mx-auto text-[#9CA3AF] mb-2" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#171918]">No matching customers found</p>
          <p className="text-xs text-[#5C6360] mt-1">
            {statusFilter === 'blocked'
              ? 'No customers are currently blocked.'
              : 'Registered customer profiles appear here automatically.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-xl border border-[#171918]/10">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#171918]/10 bg-[#FAF9F6] text-[11px] uppercase tracking-[0.06em] text-[#5C6360]">
                <th className="py-3 px-4 font-semibold">Customer</th>
                <th className="py-3 px-4 font-semibold">Contact</th>
                <th className="py-3 px-4 font-semibold">Saved Delivery Address</th>
                <th className="py-3 px-4 font-semibold text-right">Orders</th>
                <th className="py-3 px-4 font-semibold text-right">Total Spent</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171918]/8">
              {filteredCustomers.map((customer) => {
                const stats = customerOrderStats.get(customer.uid);
                const displayPhone = customer.savedShipping?.phone || customer.phone;
                const isOwnerAccount = isStoreOwnerRecord(customer);
                const isEditing = editingUid === customer.uid;
                const isConfirmingBlock = blockingUid === customer.uid;
                const isConfirmingDelete = deletingUid === customer.uid;
                const isBusy = busyUid === customer.uid;

                return (
                  <Fragment key={customer.uid}>
                    <tr
                      className={`transition-colors ${
                        customer.isBlocked ? 'bg-[#FEF2F2]/50 hover:bg-[#FEF2F2]/80' : 'hover:bg-[#FAF9F6]/70'
                      }`}
                    >
                      <td className="py-3.5 px-4 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-semibold text-[#171918]">
                            {customer.savedShipping?.fullName || customer.displayName}
                          </p>
                          {isOwnerAccount && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#007A6E]/12 text-[#00635A]">
                              Store Owner
                            </span>
                          )}
                          {customer.isBlocked ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]">
                              <Ban className="w-2.5 h-2.5" aria-hidden="true" />
                              Blocked
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#E6F4F1] text-[#00635A]">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#5C6360] mt-0.5 capitalize">
                          {customer.authProvider} login · Joined {formatDateTime(customer.createdAt)}
                        </p>
                        {customer.isBlocked && (
                          <p className="text-[11px] text-[#991B1B] mt-1 leading-snug">
                            {customer.blockedReason
                              ? `Reason: ${customer.blockedReason}`
                              : 'Blocked from placing new orders'}
                            {customer.blockedAt ? ` · ${formatDateTime(customer.blockedAt)}` : ''}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 align-top space-y-0.5">
                        {customer.email && (
                          <p className="text-[#171918] break-all">{customer.email}</p>
                        )}
                        {displayPhone ? (
                          <p className="font-mono text-[#4A504D]">+91 {displayPhone}</p>
                        ) : (
                          <p className="text-[#787F7C]">No phone saved</p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 align-top max-w-xs">
                        {customer.savedShipping ? (
                          <p className="text-[#4A504D] leading-relaxed">
                            {customer.savedShipping.address}, {customer.savedShipping.city} —{' '}
                            <span className="font-mono text-[#171918]">
                              {customer.savedShipping.pinCode}
                            </span>
                          </p>
                        ) : (
                          <span className="text-[#787F7C]">Not registered yet</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 align-top text-right font-mono tabular-nums font-semibold text-[#171918]">
                        {stats?.orderCount ?? 0}
                      </td>

                      <td className="py-3.5 px-4 align-top text-right font-mono tabular-nums font-semibold text-[#007A6E]">
                        {formatINR(stats?.totalSpent ?? 0)}
                      </td>

                      <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy || !isVerifiedAdmin}
                            onClick={() => (isEditing ? cancelEditor() : openEditor(customer))}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                              isEditing
                                ? 'bg-[#171918] text-white border-[#171918]'
                                : 'bg-white border-[#171918]/18 text-[#171918] hover:border-[#007A6E] hover:text-[#007A6E]'
                            }`}
                          >
                            <Pencil className="w-3 h-3" aria-hidden="true" />
                            <span>{isEditing ? 'Close' : 'Edit'}</span>
                          </button>

                          {!isOwnerAccount && (
                            <>
                              {customer.isBlocked ? (
                                <button
                                  type="button"
                                  disabled={isBusy || !isVerifiedAdmin}
                                  onClick={() => {
                                    void handleUnblock(customer);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#007A6E]/35 bg-[#007A6E]/8 text-[#00635A] text-[11px] font-semibold hover:bg-[#007A6E]/15 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                                >
                                  <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                                  <span>{isBusy ? 'Saving...' : 'Unblock'}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy || !isVerifiedAdmin}
                                  onClick={() => {
                                    setActionFeedback(null);
                                    setDeletingUid(null);
                                    cancelEditor();
                                    setBlockReasonInput(customer.blockedReason ?? '');
                                    setBlockingUid(isConfirmingBlock ? null : customer.uid);
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                                    isConfirmingBlock
                                      ? 'bg-[#B45309] text-white border-[#B45309]'
                                      : 'bg-white border-[#F59E0B]/50 text-[#92400E] hover:bg-[#FFFBEB]'
                                  }`}
                                >
                                  <Ban className="w-3 h-3" aria-hidden="true" />
                                  <span>Block</span>
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={isBusy || !isVerifiedAdmin}
                                onClick={() => {
                                  setActionFeedback(null);
                                  setBlockingUid(null);
                                  cancelEditor();
                                  setDeletingUid(isConfirmingDelete ? null : customer.uid);
                                }}
                                aria-label={`Delete ${customer.displayName}`}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                                  isConfirmingDelete
                                    ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                                    : 'bg-white border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2]'
                                }`}
                              >
                                <Trash2 className="w-3 h-3" aria-hidden="true" />
                                <span>Delete</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>

                    {/* INLINE BLOCK CONFIRMATION ROW */}
                    {isConfirmingBlock && !isOwnerAccount && (
                      <tr className="bg-[#FFFBEB]">
                        <td colSpan={6} className="px-4 py-3.5 border-t border-[#FDE68A]">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between">
                            <div className="flex-1 space-y-1.5">
                              <p className="text-xs font-semibold text-[#78350F]">
                                Block {customer.savedShipping?.fullName || customer.displayName} from placing new orders?
                              </p>
                              <input
                                type="text"
                                maxLength={200}
                                value={blockReasonInput}
                                onChange={(e) => setBlockReasonInput(e.target.value)}
                                placeholder="Optional reason (e.g., Repeated COD returns, abusive activity)"
                                className="w-full max-w-lg px-3 py-1.5 text-xs bg-white border border-[#F59E0B]/40 rounded-lg text-[#171918] focus:outline-none focus:border-[#B45309]"
                              />
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setBlockingUid(null);
                                  setBlockReasonInput('');
                                }}
                                className="px-3 py-1.5 rounded-lg bg-white border border-[#171918]/15 text-xs font-medium text-[#4A504D] hover:bg-[#FAF9F6] cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  void handleConfirmBlock(customer);
                                }}
                                className="px-3.5 py-1.5 rounded-lg bg-[#B45309] text-white text-xs font-semibold hover:bg-[#92400E] cursor-pointer disabled:opacity-60"
                              >
                                {isBusy ? 'Blocking...' : 'Confirm Block'}
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}

                    {/* INLINE DELETE CONFIRMATION ROW */}
                    {isConfirmingDelete && !isOwnerAccount && (
                      <tr className="bg-[#FEF2F2]">
                        <td colSpan={6} className="px-4 py-3.5 border-t border-[#FECACA]">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between">
                            <div className="space-y-0.5 text-[#991B1B]">
                              <p className="text-xs font-semibold">
                                Permanently delete customer profile for{' '}
                                {customer.savedShipping?.fullName || customer.displayName}?
                              </p>
                              <p className="text-[11px] text-[#B91C1C]">
                                Removes saved profile and delivery address from the customer list. Past order records remain intact in Placed Orders.
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setDeletingUid(null)}
                                className="px-3 py-1.5 rounded-lg bg-white border border-[#171918]/15 text-xs font-medium text-[#4A504D] hover:bg-[#FAF9F6] cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  void handleConfirmDelete(customer);
                                }}
                                className="px-3.5 py-1.5 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] cursor-pointer disabled:opacity-60"
                              >
                                {isBusy ? 'Deleting...' : 'Confirm Delete'}
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}

                    {/* INLINE EDIT CUSTOMER FORM ROW */}
                    {isEditing && editForm && (
                      <tr className="bg-[#FAF9F6]">
                        <td colSpan={6} className="px-4 py-4 border-t border-[#171918]/10">
                          <form
                            onSubmit={(e) => {
                              void handleSaveEdit(e, customer);
                            }}
                            className="space-y-4 max-w-3xl"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#007A6E]">
                                Modify Customer Details
                              </p>
                              <span className="text-[11px] font-mono text-[#787F7C]">
                                UID: {customer.uid}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div>
                                <label className="block text-[11px] font-semibold text-[#4A504D] mb-1">
                                  Display Name *
                                </label>
                                <input
                                  type="text"
                                  required
                                  maxLength={120}
                                  value={editForm.displayName}
                                  onChange={(e) =>
                                    setEditForm((prev) =>
                                      prev ? { ...prev, displayName: e.target.value } : prev
                                    )
                                  }
                                  className="w-full px-3 py-2 text-xs bg-white border border-[#171918]/15 rounded-lg text-[#171918] focus:outline-none focus:border-[#007A6E]"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-semibold text-[#4A504D] mb-1">
                                  Email Address
                                </label>
                                <input
                                  type="email"
                                  maxLength={200}
                                  value={editForm.email}
                                  onChange={(e) =>
                                    setEditForm((prev) =>
                                      prev ? { ...prev, email: e.target.value } : prev
                                    )
                                  }
                                  placeholder="customer@gmail.com"
                                  className="w-full px-3 py-2 text-xs bg-white border border-[#171918]/15 rounded-lg text-[#171918] focus:outline-none focus:border-[#007A6E]"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-semibold text-[#4A504D] mb-1">
                                  Mobile Number (10-digit)
                                </label>
                                <input
                                  type="tel"
                                  inputMode="numeric"
                                  maxLength={10}
                                  value={editForm.phone}
                                  onChange={(e) =>
                                    setEditForm((prev) =>
                                      prev
                                        ? {
                                            ...prev,
                                            phone: e.target.value.replace(/\D/g, '').slice(0, 10),
                                          }
                                        : prev
                                    )
                                  }
                                  placeholder="9876543210"
                                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#171918]/15 rounded-lg text-[#171918] focus:outline-none focus:border-[#007A6E]"
                                />
                              </div>
                            </div>

                            {/* Saved Delivery Address Toggle & Fields */}
                            <div className="pt-2 border-t border-[#171918]/10 space-y-3">
                              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#171918] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={editForm.includeShipping}
                                  onChange={(e) =>
                                    setEditForm((prev) =>
                                      prev ? { ...prev, includeShipping: e.target.checked } : prev
                                    )
                                  }
                                  className="accent-[#007A6E] rounded"
                                />
                                <span>Save / Update Delivery Address</span>
                              </label>

                              {editForm.includeShipping ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#4A504D] mb-1">
                                      Recipient Full Name
                                    </label>
                                    <input
                                      type="text"
                                      maxLength={120}
                                      value={editForm.shipFullName}
                                      onChange={(e) =>
                                        setEditForm((prev) =>
                                          prev ? { ...prev, shipFullName: e.target.value } : prev
                                        )
                                      }
                                      className="w-full px-3 py-2 text-xs bg-white border border-[#171918]/15 rounded-lg text-[#171918] focus:outline-none focus:border-[#007A6E]"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#4A504D] mb-1">
                                      Delivery Phone (10-digit)
                                    </label>
                                    <input
                                      type="tel"
                                      inputMode="numeric"
                                      maxLength={10}
                                      value={editForm.shipPhone}
                                      onChange={(e) =>
                                        setEditForm((prev) =>
                                          prev
                                            ? {
                                                ...prev,
                                                shipPhone: e.target.value
                                                  .replace(/\D/g, '')
                                                  .slice(0, 10),
                                              }
                                            : prev
                                        )
                                      }
                                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#171918]/15 rounded-lg text-[#171918] focus:outline-none focus:border-[#007A6E]"
                                    />
                                  </div>
                                  <div className="sm:col-span-2">
                                    <label className="block text-[11px] font-semibold text-[#4A504D] mb-1">
                                      Street Address
                                    </label>
                                    <input
                                      type="text"
                                      maxLength={300}
                                      value={editForm.shipAddress}
                                      onChange={(e) =>
                                        setEditForm((prev) =>
                                          prev ? { ...prev, shipAddress: e.target.value } : prev
                                        )
                                      }
                                      placeholder="House / Flat no., Road, Area"
                                      className="w-full px-3 py-2 text-xs bg-white border border-[#171918]/15 rounded-lg text-[#171918] focus:outline-none focus:border-[#007A6E]"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#4A504D] mb-1">
                                      City
                                    </label>
                                    <input
                                      type="text"
                                      maxLength={80}
                                      value={editForm.shipCity}
                                      onChange={(e) =>
                                        setEditForm((prev) =>
                                          prev ? { ...prev, shipCity: e.target.value } : prev
                                        )
                                      }
                                      className="w-full px-3 py-2 text-xs bg-white border border-[#171918]/15 rounded-lg text-[#171918] focus:outline-none focus:border-[#007A6E]"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#4A504D] mb-1">
                                      6-Digit PIN Code
                                    </label>
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      maxLength={6}
                                      value={editForm.shipPinCode}
                                      onChange={(e) => {
                                        const nextPin = e.target.value
                                          .replace(/\D/g, '')
                                          .slice(0, 6);
                                        const inferred =
                                          nextPin.length === 6
                                            ? inferCityFromPinCode(nextPin)
                                            : null;
                                        setEditForm((prev) =>
                                          prev
                                            ? {
                                                ...prev,
                                                shipPinCode: nextPin,
                                                shipCity: prev.shipCity.trim()
                                                  ? prev.shipCity
                                                  : inferred || prev.shipCity,
                                              }
                                            : prev
                                        );
                                      }}
                                      placeholder="560038"
                                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#171918]/15 rounded-lg text-[#171918] focus:outline-none focus:border-[#007A6E]"
                                    />
                                  </div>
                                </div>
                              ) : (
                                customer.savedShipping && (
                                  <p className="text-[11px] text-[#92400E]">
                                    Saving with this unchecked will clear the customer&apos;s saved delivery address.
                                  </p>
                                )
                              )}
                            </div>

                            {editError && (
                              <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 rounded-lg">
                                {editError}
                              </p>
                            )}

                            <div className="flex items-center gap-2">
                              <button
                                type="submit"
                                disabled={isBusy}
                                className="px-4 py-2 rounded-lg bg-[#007A6E] text-white text-xs font-semibold hover:bg-[#00635A] transition-colors cursor-pointer disabled:opacity-60"
                              >
                                {isBusy ? 'Saving...' : 'Save Customer Changes'}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={cancelEditor}
                                className="px-3.5 py-2 rounded-lg bg-white border border-[#171918]/15 text-xs font-medium text-[#4A504D] hover:bg-[#EFECE5] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
