'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { auditService, AuditMonth, PaymentDetail } from '@/lib/api/audit';
import { productService } from '@/lib/api/product';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';
import { DayPicker, DateRange } from 'react-day-picker';
import { Calendar as CalendarIcon, ChevronDown, X } from 'lucide-react';

const AuditPage = () => {
    const [auditSummary, setAuditSummary] = useState<any>(null);
    const [payments, setPayments] = useState<PaymentDetail[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [isCalendarOpen, setIsCalendarOpen] = useState(false);
    const [range, setRange] = useState<DateRange | undefined>({
        from: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        to: new Date()
    });
    const ITEMS_PER_PAGE = 10;

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [paymentForm, setPaymentForm] = useState({
        todayBill: 0,
        onlinePayment: 0,
        cashPayment: 0,
        commission: 0,
        previousBalance: 0,
        id: null as number | null
    });

    // Init Month State
    const [isInitModalOpen, setIsInitModalOpen] = useState(false);
    const [initForm, setInitForm] = useState({
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear(),
        openingBalance: 0
    });

    const fetchData = async (overrideRange?: DateRange) => {
        const targetRange = overrideRange || range;
        if (!targetRange?.from) return;

        const fromStr = format(targetRange.from, 'yyyy-MM-dd');
        const toStr = targetRange.to ? format(targetRange.to, 'yyyy-MM-dd') : fromStr;

        setLoading(true);
        try {
            const res = await auditService.getSummary({
                from: fromStr,
                to: toStr
            });

            if (res.success) {
                setAuditSummary(res.data);
                setPayments(res.data.payments || []);
            } else {
                setAuditSummary(null);
                setPayments([]);
            }

        } catch (error) {
            console.error('Error fetching data:', error);
            toast.error('Failed to fetch range report');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        setCurrentPage(1);
    }, []); // Initial load only

    const handleRangeSelect = (newRange: DateRange | undefined) => {
        setRange(newRange);

        // Trigger fetch only if we have at least 'from'
        // If 'to' is selected (range complete), close the calendar
        if (newRange?.from && newRange?.to) {
            fetchData(newRange);
            setIsCalendarOpen(false);
        } else if (newRange?.from && !newRange?.to) {
            // For single-click/same-date selection, we still want to show data
            fetchData(newRange);
        }
    };

    const openDailyModal = (p?: PaymentDetail) => {
        if (p) {
            setPaymentForm({
                todayBill: Number(p.todayBill),
                onlinePayment: Number(p.onlinePayment),
                cashPayment: Number(p.cashPayment),
                commission: Number(p.commission),
                previousBalance: Number(p.previousBalance),
                id: p.id
            });
            setSelectedDateForEntry(p.date.split('T')[0]);
        } else {
            const lastPayment = payments[payments.length - 1];
            const initialBalance = lastPayment ? lastPayment.finalBalance : (auditSummary?.openingBalance || 0);

            setPaymentForm({
                todayBill: 0,
                onlinePayment: 0,
                cashPayment: 0,
                commission: 0,
                previousBalance: Number(initialBalance),
                id: null
            });
            setSelectedDateForEntry(format(new Date(), 'yyyy-MM-dd'));
        }
        setIsModalOpen(true);
    };

    const [selectedDateForEntry, setSelectedDateForEntry] = useState(format(new Date(), 'yyyy-MM-dd'));

    const handleInitMonth = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const res = await auditService.createMonth({
                month: initForm.month,
                year: initForm.year,
                openingBalance: initForm.openingBalance
            } as any);
            if (res.success) {
                toast.success('Month initialized');
                setIsInitModalOpen(false);
                fetchData();
            } else {
                toast.error(res.message || 'Error');
            }
        } catch (error: any) {
            toast.error(error.message || 'Error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleModalSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const { id, ...formData } = paymentForm;

            // UI Validation: Prevent obvious overpayment typos
            const collections = (Number(formData.onlinePayment) || 0) + (Number(formData.cashPayment) || 0) + (Number(formData.commission) || 0);
            const estimatedTotal = (Number(formData.previousBalance) || 0) + (Number(formData.todayBill) || 0);

            if (collections > estimatedTotal && estimatedTotal > 0) {
                toast.error(`Total collection (${collections}) cannot exceed the total balance (${estimatedTotal}).`);
                setIsSubmitting(false);
                return;
            }

            if (id) {
                const res = await auditService.updatePayment(id, formData);
                if (!res.success) throw new Error(res.message);
            } else {
                const dateObj = new Date(selectedDateForEntry);
                const res = await auditService.addPayment({
                    ...formData,
                    date: selectedDateForEntry,
                    month: dateObj.getMonth() + 1,
                    year: dateObj.getFullYear()
                });
                if (!res.success) throw new Error(res.message);
            }
            toast.success('Synced');
            setIsModalOpen(false);
            fetchData();
        } catch (error: any) {
            console.error('Audit sync error:', error);
            const errorMsg = error.message || error.response?.data?.message || 'Sync error';
            toast.error(errorMsg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#f3f4f6] font-sans text-gray-900">
            {/* Header: Exact SS Blue and Layout */}
            <header className="bg-[#4a86e8] text-white px-8 py-5">
                <div className="max-w-[1350px] mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-12">
                        <Link
                            href="/dashboard"
                            className="bg-transparent border border-white/50 hover:bg-white/10 px-5 py-1.5 rounded-full text-sm font-bold flex items-center gap-2 transition-all"
                        >
                            <span className="text-lg">←</span> Dashboard
                        </Link>
                        <h1 className="text-5xl font-bold">Audit</h1>
                    </div>
                    <div className="text-right">
                        <p className="text-xl font-bold opacity-90 tracking-tight">
                            {format(new Date(), 'h:mm a d MMMM yyyy')}
                        </p>
                    </div>
                </div>
            </header>

            {/* Sub-Header: Date selection block */}
            <div className="bg-white/50 border-b border-gray-200">
                <div className="max-w-[1350px] mx-auto px-8 py-4 flex items-center gap-8">
                    <div className="relative">
                        <button
                            onClick={() => setIsCalendarOpen(!isCalendarOpen)}
                            className="bg-white border border-[#d1d5db] text-gray-900 px-6 py-2.5 rounded-full outline-none focus:ring-2 focus:ring-blue-400 font-bold text-sm shadow-sm flex items-center gap-4 min-w-[320px] justify-between hover:bg-gray-50 transition-all"
                        >
                            <div className="flex items-center gap-3">
                                <CalendarIcon size={18} className="text-[#4a86e8]" />
                                <span>
                                    {range?.from ? (
                                        range.to ? (
                                            <>
                                                {format(range.from, 'dd MMM yyyy')} <span className="text-gray-400 px-1">—</span> {format(range.to, 'dd MMM yyyy')}
                                            </>
                                        ) : (
                                            format(range.from, 'dd MMM yyyy')
                                        )
                                    ) : (
                                        "Select date range"
                                    )}
                                </span>
                            </div>
                            <ChevronDown size={18} className={`text-gray-400 transition-transform ${isCalendarOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {isCalendarOpen && (
                            <>
                                <div className="absolute top-full left-0 mt-3 z-[100] bg-white rounded-2xl shadow-2xl border border-gray-100 p-2 animate-in fade-in slide-in-from-top-2 duration-200">
                                    <div className="flex items-center justify-end mb-4 px-2">
                                        <button onClick={() => setIsCalendarOpen(false)} className="text-gray-400 hover:text-gray-600">
                                            <X size={18} />
                                        </button>
                                    </div>
                                    <DayPicker
                                        mode="range"
                                        selected={range}
                                        onSelect={handleRangeSelect}
                                        defaultMonth={range?.from}
                                        numberOfMonths={1}
                                        className="!m-0 border-none premium-calendar"
                                        showOutsideDays
                                    />
                                </div>
                                <div className="fixed inset-0 z-[90]" onClick={() => setIsCalendarOpen(false)}></div>
                            </>
                        )}
                    </div>

                    <div className="flex items-center gap-3 ml-auto">
                        <button
                            onClick={() => {
                                setInitForm({
                                    month: new Date().getMonth() + 1,
                                    year: new Date().getFullYear(),
                                    openingBalance: 0
                                });
                                setIsInitModalOpen(true);
                            }}
                            className="bg-white border border-gray-200 text-gray-700 px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-gray-50 shadow-sm transition-all"
                        >
                            Initialize Month
                        </button>
                        <button
                            onClick={() => openDailyModal()}
                            className="bg-[#4a86e8] text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-[#3b75d1] shadow-md shadow-blue-500/20 transition-all flex items-center gap-2"
                        >
                            <span>+</span> Add Entry
                        </button>
                    </div>

                </div>
            </div>

            {/* Main Content Area */}
            <main className="max-w-[1350px] mx-auto px-8 mt-10">

                {/* Stats Bar: Single row with dividers as in SS */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between py-10 px-6 mb-12">
                    {/* Stat 1 */}
                    <div className="flex-1 flex flex-col items-center justify-center border-r border-gray-100">
                        <div className="flex items-center gap-4 mb-2">
                            <span className="text-3xl font-black">
                                {Number(auditSummary?.avgOnlinePayment || 0).toLocaleString(undefined, { maximumFractionDigits: 1 })}
                            </span>
                            <div className="w-7 h-7 bg-[#4f46e5] rounded-lg flex items-center justify-center text-white text-sm font-bold">पे</div>
                        </div>
                        <p className="text-[#9ca3af] text-[13px] font-bold">Average Online Payment</p>
                    </div>
                    {/* Stat 2 */}
                    <div className="flex-1 flex flex-col items-center justify-center border-r border-gray-100">
                        <div className="flex items-center gap-4 mb-2">
                            <span className="text-3xl font-black">
                                {Number(auditSummary?.avgCashPayment || 0).toLocaleString()}
                            </span>
                            <div className="w-7 h-7 bg-[#10b981] rounded-lg flex items-center justify-center text-white text-sm font-bold">💵</div>
                        </div>
                        <p className="text-[#9ca3af] text-[13px] font-bold">Average Cash Payment</p>
                    </div>
                    {/* Stat 3 */}
                    <div className="flex-1 flex flex-col items-center justify-center border-r border-gray-100">
                        <div className="flex items-center gap-4 mb-2">
                            <span className="text-3xl font-black">
                                {Number(auditSummary?.totalCommission || 0).toLocaleString()}
                            </span>
                            <div className="w-7 h-7 bg-[#22c55e] rounded-lg flex items-center justify-center text-white text-sm font-bold">₹</div>
                        </div>
                        <p className="text-[#9ca3af] text-[13px] font-bold">Total Commission</p>
                    </div>
                    {/* Stat 4 */}
                    <div className="flex-1 flex flex-col items-center justify-center">
                        <div className="flex items-center gap-4 mb-2">
                            <span className="text-3xl font-black">
                                {Number(auditSummary?.totalRevenue || 0).toLocaleString()}
                            </span>
                            <div className="w-7 h-7 bg-[#f59e0b] rounded-lg flex items-center justify-center text-white text-sm font-bold">📈</div>
                        </div>
                        <p className="text-[#9ca3af] text-[13px] font-bold">Total Revenue</p>
                    </div>
                </div>

                {/* Data Table Area */}
                <div className="bg-white rounded-[24px] shadow-sm border border-gray-100 p-8 mb-8">
                    <div className="overflow-x-auto">
                        <table className="w-full text-center border-collapse">
                            <thead>
                                <tr className="text-[#9ca3af] text-[13px] font-bold">
                                    <th className="px-4 py-4 border-b border-gray-50 pb-8 text-left">Date ↑</th>
                                    <th className="px-4 py-4 border-b border-gray-50 pb-8">Old Bal.</th>
                                    <th className="px-4 py-4 border-b border-gray-50 pb-8">Today Bill</th>
                                    <th className="px-4 py-4 border-b border-gray-50 pb-8">Total Bal.</th>
                                    <th className="px-4 py-4 border-b border-gray-50 pb-8">Online Pay</th>
                                    <th className="px-4 py-4 border-b border-gray-50 pb-8">Cash Pay</th>
                                    <th className="px-4 py-4 border-b border-gray-50 pb-8">Comm.</th>
                                    <th className="px-4 py-4 border-b border-gray-50 pb-8 text-right">Final Balance</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={7} className="py-20 text-gray-300 animate-pulse font-bold">Refreshing ledger...</td></tr>
                                ) : (
                                    payments.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE).map((p, idx) => (
                                        <tr key={idx} className="hover:bg-blue-50/20 transition-all cursor-pointer group" onClick={() => openDailyModal(p)}>
                                            <td className="px-4 py-5 font-bold text-[#6b7280] text-left">{format(new Date(p.date), 'dd/MM/yyyy')}</td>
                                            <td className="px-4 py-5 font-bold text-[#6b7280]">{Number(p.previousBalance || 0).toLocaleString()}</td>
                                            <td className="px-4 py-5 font-bold text-[#6b7280]">{Number(p.todayBill || 0).toLocaleString()}</td>
                                            <td className="px-4 py-5 font-bold text-gray-900">{Number(p.totalBalance || 0).toLocaleString()}</td>
                                            <td className="px-4 py-5">
                                                <div className="inline-block border border-gray-200 rounded-lg px-6 py-1.5 font-bold bg-gray-50 group-hover:bg-white group-hover:border-blue-200 transition-all min-w-[100px]">
                                                    {Number(p.onlinePayment || 0).toLocaleString()}
                                                </div>
                                            </td>
                                            <td className="px-4 py-5">
                                                <div className="inline-block border border-gray-200 rounded-lg px-6 py-1.5 font-bold bg-gray-50 group-hover:bg-white group-hover:border-blue-200 transition-all min-w-[100px]">
                                                    {Number(p.cashPayment || 0).toLocaleString()}
                                                </div>
                                            </td>
                                            <td className="px-4 py-5 font-bold text-red-500">-{Number(p.commission || 0).toLocaleString()}</td>
                                            <td className="px-4 py-5 font-black text-gray-900 text-right">{Number(p.finalBalance || 0).toLocaleString()}</td>
                                        </tr>
                                    ))
                                )}

                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Centered Arrows for Pagination */}
                <div className="flex items-center justify-center gap-4 mb-10">
                    <button
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                        className={`w-10 h-10 bg-white border border-gray-200 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-50 transition-all ${currentPage === 1 ? 'opacity-30 cursor-not-allowed' : ''}`}
                    >
                        ‹
                    </button>
                    <span className="text-sm font-bold text-gray-400">Page {currentPage} of {Math.ceil(payments.length / ITEMS_PER_PAGE) || 1}</span>
                    <button
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(payments.length / ITEMS_PER_PAGE)))}
                        disabled={currentPage >= Math.ceil(payments.length / ITEMS_PER_PAGE)}
                        className={`w-10 h-10 bg-white border border-gray-200 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-50 transition-all ${currentPage >= Math.ceil(payments.length / ITEMS_PER_PAGE) ? 'opacity-30 cursor-not-allowed' : ''}`}
                    >
                        ›
                    </button>
                </div>
            </main>

            {/* Daily Entry Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => !isSubmitting && setIsModalOpen(false)}></div>
                    <div className="bg-white w-full max-w-lg rounded-[30px] overflow-hidden shadow-2xl relative z-10 animate-in zoom-in duration-150">
                        <div className="bg-[#4a86e8] p-8 text-white">
                            <h3 className="text-2xl font-black">Sync Daily Data</h3>
                            <p className="text-blue-50 text-xs font-bold opacity-70 mt-1 uppercase tracking-widest">Date: {format(new Date(selectedDateForEntry), 'dd MMMM yyyy')}</p>
                        </div>
                        <form onSubmit={handleModalSubmit} className="p-8 space-y-6">
                            <div className="space-y-1.5 pb-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">Target Date</label>
                                <input
                                    type="date"
                                    value={selectedDateForEntry}
                                    onChange={(e) => setSelectedDateForEntry(e.target.value)}
                                    disabled={!!paymentForm.id}
                                    className="w-full bg-gray-50 border border-transparent focus:border-blue-400 px-5 py-3 rounded-2xl font-bold outline-none transition-all disabled:opacity-50"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">Today Bill</label>
                                    <input type="number" value={paymentForm.todayBill} onChange={(e) => setPaymentForm({ ...paymentForm, todayBill: Number(e.target.value) })} className="w-full bg-gray-50 border border-transparent focus:border-blue-400 px-5 py-3 rounded-2xl font-bold outline-none transition-all" />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">Online Pay</label>
                                    <input type="number" value={paymentForm.onlinePayment} onChange={(e) => setPaymentForm({ ...paymentForm, onlinePayment: Number(e.target.value) })} className="w-full bg-indigo-50 border border-transparent focus:border-indigo-400 px-5 py-3 rounded-2xl font-bold outline-none transition-all" />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">Cash Pay</label>
                                    <input type="number" value={paymentForm.cashPayment} onChange={(e) => setPaymentForm({ ...paymentForm, cashPayment: Number(e.target.value) })} className="w-full bg-emerald-50 border border-transparent focus:border-emerald-400 px-5 py-3 rounded-2xl font-bold outline-none transition-all" />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">Commission</label>
                                    <input type="number" value={paymentForm.commission} onChange={(e) => setPaymentForm({ ...paymentForm, commission: Number(e.target.value) })} className="w-full bg-gray-50 border border-transparent focus:border-blue-400 px-5 py-3 rounded-2xl font-bold outline-none transition-all" />
                                </div>
                            </div>
                            <div className="flex gap-4 pt-4">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 bg-gray-50 text-gray-400 font-bold rounded-2xl hover:bg-gray-100 transition-all">CANCEL</button>
                                <button type="submit" disabled={isSubmitting} className="flex-[2] py-4 bg-[#4a86e8] text-white font-black rounded-2xl shadow-xl shadow-blue-500/30 hover:shadow-blue-500/40 active:scale-95 transition-all">
                                    {isSubmitting ? 'SYNCING...' : 'SYNC DATA'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {/* Initialize Month Modal */}
            {isInitModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => !isSubmitting && setIsInitModalOpen(false)}></div>
                    <div className="bg-white w-full max-w-md rounded-[30px] overflow-hidden shadow-2xl relative z-10 animate-in zoom-in duration-150">
                        <div className="bg-[#4a86e8] p-8 text-white">
                            <h3 className="text-2xl font-black">Initialize Month</h3>
                            <p className="text-blue-50 text-xs font-bold opacity-70 mt-1 uppercase tracking-widest">Set up a new ledger starting point</p>
                        </div>
                        <form onSubmit={handleInitMonth} className="p-8 space-y-6">
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">Month (1-12)</label>
                                        <input
                                            type="number"
                                            min="1"
                                            max="12"
                                            value={initForm.month}
                                            onChange={(e) => setInitForm({ ...initForm, month: Number(e.target.value) })}
                                            className="w-full bg-gray-50 border border-transparent focus:border-blue-400 px-5 py-3 rounded-2xl font-bold outline-none transition-all"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">Year</label>
                                        <input
                                            type="number"
                                            value={initForm.year}
                                            onChange={(e) => setInitForm({ ...initForm, year: Number(e.target.value) })}
                                            className="w-full bg-gray-50 border border-transparent focus:border-blue-400 px-5 py-3 rounded-2xl font-bold outline-none transition-all"
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">Opening Balance (₹)</label>
                                    <input
                                        type="number"
                                        value={initForm.openingBalance}
                                        onChange={(e) => setInitForm({ ...initForm, openingBalance: Number(e.target.value) })}
                                        className="w-full bg-emerald-50 border border-transparent focus:border-emerald-400 px-5 py-4 rounded-2xl font-black text-xl outline-none transition-all"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="flex gap-4 pt-4">
                                <button type="button" onClick={() => setIsInitModalOpen(false)} className="flex-1 py-4 bg-gray-50 text-gray-400 font-bold rounded-2xl hover:bg-gray-100 transition-all">CANCEL</button>
                                <button type="submit" disabled={isSubmitting} className="flex-[2] py-4 bg-[#4a86e8] text-white font-black rounded-2xl shadow-xl shadow-blue-500/30 hover:shadow-blue-500/40 active:scale-95 transition-all">
                                    {isSubmitting ? 'INITIALIZING...' : 'INITIALIZE'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AuditPage;
