import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, onSnapshot, getDocs, addDoc, where } from 'firebase/firestore';
import { ExpertProfile, Booking } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../hooks/useAuth';
import { paymentService } from '../services/paymentService';
import { Star, MapPin, Calendar, Clock, ShieldCheck, User, Loader2, Search, Filter, X, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';

const ExpertServices: React.FC = () => {
  const { user, profile } = useAuth();
  const [experts, setExperts] = useState<ExpertProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedExpert, setSelectedExpert] = useState<ExpertProfile | null>(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [scheduledDate, setScheduledDate] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    const q = collection(db, 'expertProfiles');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ userId: doc.id, ...doc.data() } as ExpertProfile));
      setExperts(items);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'expertProfiles');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !selectedExpert) return;

    if (profile.walletBalance < selectedExpert.consultationFee) {
      toast.error('Salio la mkoba halitoshi kwa ajili ya ushauri huu.');
      return;
    }

    setIsProcessing(true);
    try {
      // 1. Pay for consultation
      await paymentService.pay(
        user.uid,
        selectedExpert.userId,
        selectedExpert.consultationFee,
        'service',
        `Ushauri wa Kitaalamu: ${selectedExpert.specialization}`
      );

      // 2. Create booking
      const booking: Omit<Booking, 'id'> = {
        expertId: selectedExpert.userId,
        buyerId: user.uid,
        status: 'pending',
        scheduledAt: scheduledDate,
        createdAt: new Date().toISOString(),
      };
      await addDoc(collection(db, 'bookings'), booking);

      toast.success('Ushauri umelipiwa na kuwekwa kwa mafanikio!');
      setIsBookingModalOpen(false);
      setSelectedExpert(null);
    } catch (error: any) {
      toast.error(error.message || 'Imeshindwa kukamilisha malipo.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-stone-800">Wataalamu wa Agro Mifugo</h1>
          <p className="text-stone-500">Pata ushauri wa kitaalamu kutoka kwa madaktari na maafisa ugani</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full flex justify-center py-20"><Loader2 className="w-10 h-10 text-green-600 animate-spin" /></div>
        ) : experts.length > 0 ? (
          experts.map((expert) => (
            <motion.div
              layout
              key={expert.userId}
              className="bg-white rounded-[2rem] p-6 border border-stone-100 shadow-sm hover:shadow-xl transition-all flex flex-col"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center text-green-600 font-bold text-2xl">
                  {expert.displayName?.charAt(0) || 'D'}
                </div>
                <div className="flex items-center bg-yellow-50 px-3 py-1 rounded-full">
                  <Star className="w-4 h-4 text-yellow-500 fill-current mr-1" />
                  <span className="text-sm font-bold text-yellow-700">{expert.rating}</span>
                </div>
              </div>

              <h3 className="text-xl font-bold text-stone-800">{expert.displayName}</h3>
              <p className="text-green-600 font-bold text-sm mb-4">{expert.specialization}</p>
              
              <p className="text-stone-500 text-sm line-clamp-3 mb-6 flex-grow">
                {expert.bio}
              </p>

              <div className="space-y-3 mb-6">
                <div className="flex items-center text-sm text-stone-500">
                  <CheckCircle2 className="w-4 h-4 mr-2 text-green-500" />
                  <span>{expert.reviewsCount} Mapitio ya wateja</span>
                </div>
                <div className="flex items-center text-sm text-stone-500">
                  <ShieldCheck className="w-4 h-4 mr-2 text-blue-500" />
                  <span>Mtaalamu aliyethibitishwa</span>
                </div>
              </div>

              <div className="pt-6 border-t border-stone-50 flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-stone-400 uppercase font-bold tracking-widest">Ada ya Ushauri</p>
                  <p className="text-xl font-black text-stone-800">{expert.consultationFee.toLocaleString()} TZS</p>
                </div>
                <button
                  onClick={() => {
                    setSelectedExpert(expert);
                    setIsBookingModalOpen(true);
                  }}
                  className="bg-green-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-green-700 transition-all shadow-md"
                >
                  Weka Miadi
                </button>
              </div>
            </motion.div>
          ))
        ) : (
          <div className="col-span-full text-center py-20 bg-white rounded-[3rem] border border-stone-100">
            <User className="w-12 h-12 text-stone-200 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-stone-800">Hakuna wataalamu bado</h3>
            <p className="text-stone-500 mt-2">Tunatafuta wataalamu bora zaidi kwa ajili yako.</p>
          </div>
        )}
      </div>

      {/* Booking Modal */}
      <AnimatePresence>
        {isBookingModalOpen && selectedExpert && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isProcessing && setIsBookingModalOpen(false)}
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
                  <h2 className="text-2xl font-bold text-stone-800">Weka Miadi</h2>
                  {!isProcessing && (
                    <button onClick={() => setIsBookingModalOpen(false)} className="p-2 hover:bg-stone-100 rounded-full transition-colors">
                      <X className="w-6 h-6 text-stone-400" />
                    </button>
                  )}
                </div>

                <div className="bg-green-50 p-4 rounded-2xl mb-6 flex items-center space-x-4">
                  <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-green-600 font-bold">
                    {selectedExpert.displayName.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold text-green-900">{selectedExpert.displayName}</h4>
                    <p className="text-xs text-green-700">{selectedExpert.specialization}</p>
                  </div>
                </div>

                <form onSubmit={handleBooking} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700">Chagua Tarehe na Muda</label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                      <input
                        type="datetime-local"
                        className="w-full pl-12 pr-4 py-4 bg-stone-50 border border-stone-200 rounded-2xl focus:ring-2 focus:ring-green-500 outline-none"
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        required
                        disabled={isProcessing}
                      />
                    </div>
                  </div>

                  <div className="bg-stone-50 p-4 rounded-2xl space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-stone-500">Ada ya Ushauri</span>
                      <span className="font-bold text-stone-800">{selectedExpert.consultationFee.toLocaleString()} TZS</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-stone-500">Salio Lako</span>
                      <span className={cn("font-bold", (profile?.walletBalance || 0) < selectedExpert.consultationFee ? "text-red-600" : "text-green-600")}>
                        {profile?.walletBalance?.toLocaleString() || 0} TZS
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isProcessing || (profile?.walletBalance || 0) < selectedExpert.consultationFee}
                    className="w-full bg-green-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-green-700 transition-all shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Inachakata...</span>
                      </>
                    ) : (
                      <span>Lipa na Weka Miadi</span>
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

export default ExpertServices;
