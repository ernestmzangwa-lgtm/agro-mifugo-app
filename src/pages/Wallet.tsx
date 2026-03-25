import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { Transaction } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../hooks/useAuth';
import { paymentService } from '../services/paymentService';
import { Wallet as WalletIcon, ArrowUpRight, ArrowDownLeft, History, Plus, Minus, Loader2, CreditCard, Smartphone, ShieldCheck, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';

const Wallet: React.FC = () => {
  const { user, profile } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [isActionModalOpen, setIsActionModalOpen] = useState<'deposit' | 'withdraw' | null>(null);
  const [amount, setAmount] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [pin, setPin] = useState('');

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'transactions'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
      setTransactions(items);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'transactions');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error('Tafadhali weka kiasi sahihi.');
      return;
    }

    if (pin !== '1234') {
      toast.error('PIN si sahihi. Jaribu 1234 kwa ajili ya demo.');
      return;
    }

    setIsProcessing(true);
    try {
      if (isActionModalOpen === 'deposit') {
        await paymentService.deposit(user.uid, numAmount, phoneNumber || profile.phoneNumber);
        toast.success(`Umefanikiwa kuweka TZS ${numAmount.toLocaleString()}`);
      } else if (isActionModalOpen === 'withdraw') {
        await paymentService.withdraw(user.uid, numAmount, phoneNumber || profile.phoneNumber, profile.walletBalance);
        toast.success(`Umefanikiwa kutoa TZS ${numAmount.toLocaleString()}`);
      }
      setIsActionModalOpen(null);
      setAmount('');
      setPhoneNumber('');
      setPin('');
    } catch (error: any) {
      toast.error(error.message || 'Muamala umeshindwa.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!user) return <div className="text-center py-20">Tafadhali ingia ili kuona mkoba wako.</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Balance Card */}
      <section className="bg-green-600 rounded-[2.5rem] p-8 md:p-12 text-white shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl"></div>
        <div className="relative z-10">
          <div className="flex items-center space-x-3 mb-4 opacity-80">
            <WalletIcon className="w-5 h-5" />
            <span className="text-sm font-bold uppercase tracking-widest">Salio la Mkoba</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-black mb-8">
            {profile?.walletBalance?.toLocaleString() || 0} <span className="text-2xl md:text-3xl font-normal opacity-70">TZS</span>
          </h1>
          
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => setIsActionModalOpen('deposit')}
              className="bg-white text-green-600 py-4 rounded-2xl font-bold flex items-center justify-center space-x-2 hover:bg-green-50 transition-all shadow-lg"
            >
              <Plus className="w-5 h-5" />
              <span>Weka Pesa</span>
            </button>
            <button
              onClick={() => setIsActionModalOpen('withdraw')}
              className="bg-green-700 text-white border border-green-500 py-4 rounded-2xl font-bold flex items-center justify-center space-x-2 hover:bg-green-800 transition-all shadow-lg"
            >
              <Minus className="w-5 h-5" />
              <span>Toa Pesa</span>
            </button>
          </div>
        </div>
      </section>

      {/* Security Info */}
      <div className="bg-orange-50 border border-orange-100 p-4 rounded-2xl flex items-start space-x-3">
        <ShieldCheck className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
        <p className="text-sm text-orange-800">
          <strong>Usalama:</strong> Agro Mifugo haihifadhi PIN yako. Kila muamala unahitaji uthibitisho wa PIN na OTP kwa usalama wako.
        </p>
      </div>

      {/* Transaction History */}
      <section className="bg-white rounded-[2rem] border border-stone-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-stone-50 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <History className="w-5 h-5 text-stone-400" />
            <h2 className="text-xl font-bold text-stone-800">Historia ya Miamala</h2>
          </div>
          <button className="text-sm font-bold text-green-600">Tazama Zote</button>
        </div>

        <div className="divide-y divide-stone-50">
          {loading ? (
            <div className="p-12 flex justify-center"><Loader2 className="w-8 h-8 text-green-600 animate-spin" /></div>
          ) : transactions.length > 0 ? (
            transactions.map((tx) => (
              <div key={tx.id} className="p-6 flex items-center justify-between hover:bg-stone-50 transition-colors">
                <div className="flex items-center space-x-4">
                  <div className={cn(
                    "w-12 h-12 rounded-xl flex items-center justify-center",
                    tx.amount > 0 ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                  )}>
                    {tx.amount > 0 ? <ArrowDownLeft className="w-6 h-6" /> : <ArrowUpRight className="w-6 h-6" />}
                  </div>
                  <div>
                    <p className="font-bold text-stone-800">{tx.description}</p>
                    <p className="text-xs text-stone-400">{format(new Date(tx.createdAt), 'MMM d, yyyy • HH:mm')}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={cn(
                    "font-black text-lg",
                    tx.amount > 0 ? "text-green-600" : "text-stone-800"
                  )}>
                    {tx.amount > 0 ? '+' : ''}{tx.amount.toLocaleString()} TZS
                  </p>
                  <p className="text-[10px] text-stone-400 uppercase tracking-widest font-bold">{tx.status}</p>
                </div>
              </div>
            ))
          ) : (
            <div className="p-12 text-center text-stone-400">Hakuna miamala bado.</div>
          )}
        </div>
      </section>

      {/* Action Modal */}
      <AnimatePresence>
        {isActionModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isProcessing && setIsActionModalOpen(null)}
              className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-2xl font-bold text-stone-800">
                    {isActionModalOpen === 'deposit' ? 'Weka Pesa' : 'Toa Pesa'}
                  </h2>
                  {!isProcessing && (
                    <button onClick={() => setIsActionModalOpen(null)} className="p-2 hover:bg-stone-100 rounded-full transition-colors">
                      <X className="w-6 h-6 text-stone-400" />
                    </button>
                  )}
                </div>

                <form onSubmit={handleAction} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700">Kiasi (TZS)</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-stone-400">TZS</span>
                      <input
                        type="number"
                        placeholder="0.00"
                        className="w-full pl-14 pr-4 py-4 bg-stone-50 border border-stone-200 rounded-2xl text-xl font-black focus:ring-2 focus:ring-green-500 outline-none"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        required
                        disabled={isProcessing}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700">Namba ya Simu (M-Pesa/Airtel/Tigo)</label>
                    <div className="relative">
                      <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                      <input
                        type="tel"
                        placeholder={profile?.phoneNumber || '07XXXXXXXX'}
                        className="w-full pl-12 pr-4 py-4 bg-stone-50 border border-stone-200 rounded-2xl focus:ring-2 focus:ring-green-500 outline-none"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        disabled={isProcessing}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700">PIN ya Mkoba (Demo: 1234)</label>
                    <input
                      type="password"
                      placeholder="****"
                      className="w-full px-4 py-4 bg-stone-50 border border-stone-200 rounded-2xl text-center text-2xl tracking-[1em] focus:ring-2 focus:ring-green-500 outline-none"
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      maxLength={4}
                      required
                      disabled={isProcessing}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="w-full bg-green-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-green-700 transition-all shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Inachakata...</span>
                      </>
                    ) : (
                      <span>{isActionModalOpen === 'deposit' ? 'Lipa Sasa' : 'Thibitisha Kutoa'}</span>
                    )}
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const X = ({ className, onClick }: { className?: string, onClick?: () => void }) => (
  <svg onClick={onClick} className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
);

export default Wallet;
