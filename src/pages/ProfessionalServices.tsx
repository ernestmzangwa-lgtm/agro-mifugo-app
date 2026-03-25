import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, onSnapshot } from 'firebase/firestore';
import { ProfessionalService } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { Briefcase, MessageCircle, Loader2, Search, Filter, CalendarCheck } from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../hooks/useAuth';
import { paymentService } from '../services/paymentService';
import { toast } from 'sonner';

const ProfessionalServices: React.FC = () => {
  const { user, profile } = useAuth();
  const [services, setServices] = useState<ProfessionalService[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'livestock' | 'crops' | 'aquaculture'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isBooking, setIsBooking] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'professionalServices'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const svcs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProfessionalService));
      setServices(svcs);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'professionalServices');
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleBookService = async (service: ProfessionalService) => {
    if (!user || !profile) {
      toast.error('Tafadhali ingia ili kuweka ahadi ya huduma.');
      return;
    }

    if (profile.walletBalance < service.cost) {
      toast.error('Salio la mkoba halitoshi. Tafadhali weka pesa kwanza.');
      return;
    }

    const confirmBook = window.confirm(`Je, una uhakika unataka kuweka ahadi ya ${service.title} kwa TZS ${service.cost.toLocaleString()}?`);
    if (!confirmBook) return;

    setIsBooking(service.id);
    try {
      await paymentService.pay(
        user.uid,
        service.providerId || 'platform', // Default to platform if providerId is missing
        service.cost,
        'service',
        `Ahadi ya huduma: ${service.title}`
      );

      // Send notification to professional (simulated via server-side logic in a real app)
      // For now, we just show success
      toast.success(`Umefanikiwa kuweka ahadi ya ${service.title}! Mtaalamu atawasiliana nawe hivi karibuni.`);
    } catch (error: any) {
      toast.error(error.message || 'Hitilafu imetokea wakati wa kuweka ahadi.');
    } finally {
      setIsBooking(null);
    }
  };

  const filteredServices = services.filter(s => {
    const matchesFilter = filter === 'all' || s.category === filter;
    const matchesSearch = s.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          s.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="w-10 h-10 text-green-600 animate-spin" /></div>;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-stone-800">Huduma za Kitaalamu</h1>
          <p className="text-stone-500 mt-1">Ungana na wataalamu waliobobea katika kilimo na mifugo.</p>
        </div>
        
        <div className="flex items-center space-x-2 overflow-x-auto pb-2 no-scrollbar">
          {(['all', 'livestock', 'crops', 'aquaculture'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-bold capitalize transition-all whitespace-nowrap",
                filter === f 
                  ? "bg-green-600 text-white shadow-md" 
                  : "bg-white text-stone-500 border border-stone-200 hover:border-green-200"
              )}
            >
              {f === 'all' ? 'Zote' : f === 'livestock' ? 'Mifugo' : f === 'crops' ? 'Kilimo' : 'Ufugaji Samaki'}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
        <input
          type="text"
          placeholder="Tafuta huduma..."
          className="w-full pl-12 pr-4 py-4 bg-white border border-stone-200 rounded-2xl shadow-sm focus:ring-2 focus:ring-green-500 outline-none transition-all"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredServices.map((service) => (
          <div key={service.id} className="bg-white rounded-3xl border border-stone-100 shadow-sm hover:shadow-md transition-all overflow-hidden group">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="px-3 py-1 bg-green-50 text-green-700 text-[10px] font-bold uppercase tracking-wider rounded-full">
                  {service.category === 'livestock' ? 'Mifugo' : service.category === 'crops' ? 'Kilimo' : 'Ufugaji Samaki'}
                </span>
                <span className="text-lg font-black text-green-600">
                  {service.cost.toLocaleString()} TZS
                </span>
              </div>
              <h3 className="text-xl font-bold text-stone-800 mb-2 group-hover:text-green-600 transition-colors">{service.title}</h3>
              <p className="text-stone-500 text-sm line-clamp-3 mb-6">{service.description}</p>
              
              <div className="grid grid-cols-2 gap-3">
                <a
                  href={`https://wa.me/25565036118016?text=Hello, I need ${service.title} from Agro Mifugo`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center space-x-2 bg-stone-100 text-stone-700 py-3 rounded-2xl font-bold hover:bg-stone-200 transition-all"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>WhatsApp</span>
                </a>
                <button
                  onClick={() => handleBookService(service)}
                  disabled={isBooking === service.id}
                  className="flex items-center justify-center space-x-2 bg-green-600 text-white py-3 rounded-2xl font-bold hover:bg-green-700 transition-all shadow-lg disabled:opacity-50"
                >
                  {isBooking === service.id ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <CalendarCheck className="w-5 h-5" />
                  )}
                  <span>Weka Ahadi</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredServices.length === 0 && (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-stone-200">
          <Briefcase className="w-12 h-12 text-stone-300 mx-auto mb-4" />
          <p className="text-stone-500 font-medium">Hakuna huduma zilizopatikana kwa sasa.</p>
        </div>
      )}
    </div>
  );
};

export default ProfessionalServices;
