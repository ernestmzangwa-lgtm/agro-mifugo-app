import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, onSnapshot, getDocs, updateDoc, doc, deleteDoc, addDoc } from 'firebase/firestore';
import { Listing, UserProfile, Transaction, ProfessionalService } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../hooks/useAuth';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ShieldAlert, Users, ShoppingBag, CreditCard, CheckCircle, XCircle, Trash2, Loader2, TrendingUp, Briefcase, Plus, Database } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

const Admin: React.FC = () => {
  const { profile } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [services, setServices] = useState<ProfessionalService[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'stats' | 'listings' | 'users' | 'services'>('stats');
  const [isAddingService, setIsAddingService] = useState(false);
  const [newService, setNewService] = useState<Partial<ProfessionalService>>({
    category: 'livestock',
    title: '',
    description: '',
    cost: 0,
    whatsAppNumber: ''
  });

  useEffect(() => {
    if (profile?.role !== 'admin') return;

    const unsubListings = onSnapshot(collection(db, 'listings'), (snap) => {
      setListings(snap.docs.map(d => ({ id: d.id, ...d.data() } as Listing)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'listings');
    });

    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      setUsers(snap.docs.map(d => ({ uid: d.id, ...d.data() } as UserProfile)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'users');
    });

    const unsubTransactions = onSnapshot(collection(db, 'transactions'), (snap) => {
      setTransactions(snap.docs.map(d => ({ id: d.id, ...d.data() } as Transaction)));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'transactions');
    });

    const unsubServices = onSnapshot(collection(db, 'professionalServices'), (snap) => {
      setServices(snap.docs.map(d => ({ id: d.id, ...d.data() } as ProfessionalService)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'professionalServices');
    });

    return () => {
      unsubListings();
      unsubUsers();
      unsubTransactions();
      unsubServices();
    };
  }, [profile]);

  const handleDeleteListing = async (id: string) => {
    if (!window.confirm('Je, una uhakika unataka kufuta tangazo hili?')) return;
    try {
      await deleteDoc(doc(db, 'listings', id));
      toast.success('Tangazo limefutwa.');
    } catch (error) {
      toast.error('Imeshindwa kufuta tangazo.');
    }
  };

  const handleToggleListingStatus = async (id: string, currentStatus: string) => {
    try {
      await updateDoc(doc(db, 'listings', id), {
        status: currentStatus === 'available' ? 'sold' : 'available'
      });
      toast.success('Hali ya tangazo imebadilishwa.');
    } catch (error) {
      toast.error('Imeshindwa kubadili hali ya tangazo.');
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'professionalServices'), newService);
      toast.success('Huduma imeongezwa kwa mafanikio!');
      setIsAddingService(false);
      setNewService({
        category: 'livestock',
        title: '',
        description: '',
        cost: 0,
        whatsAppNumber: ''
      });
    } catch (error) {
      toast.error('Imeshindwa kuongeza huduma.');
    }
  };

  const handleDeleteService = async (id: string) => {
    if (!window.confirm('Je, una uhakika unataka kufuta huduma hii?')) return;
    try {
      await deleteDoc(doc(db, 'professionalServices', id));
      toast.success('Huduma imefutwa.');
    } catch (error) {
      toast.error('Imeshindwa kufuta huduma.');
    }
  };

  const seedRequestedDoctor = async () => {
    try {
      await addDoc(collection(db, 'professionalServices'), {
        category: 'livestock',
        title: 'Said ally Juma',
        description: 'Daktari wa wanyama (Animal Doctor) mwenye uzoefu wa kutibu mifugo mbalimbali.',
        cost: 50000,
        whatsAppNumber: '+255650368016',
        providerId: 'platform'
      });
      toast.success('Daktari Said ally Juma ameongezwa kwenye mfumo!');
    } catch (error) {
      toast.error('Imeshindwa kuongeza daktari.');
    }
  };

  if (profile?.role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <ShieldAlert className="w-16 h-16 text-red-500 mb-4" />
        <h1 className="text-2xl font-bold text-stone-800">Ufikiaji Umekataliwa</h1>
        <p className="text-stone-500 mt-2">Huna ruhusa ya kuona ukurasa huu.</p>
      </div>
    );
  }

  const stats = [
    { name: 'Watumiaji', value: users.length, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { name: 'Matangazo', value: listings.length, icon: ShoppingBag, color: 'text-green-600', bg: 'bg-green-50' },
    { name: 'Miamala', value: transactions.length, icon: CreditCard, color: 'text-orange-600', bg: 'bg-orange-50' },
    { name: 'Mauzo (TZS)', value: transactions.filter(t => t.type === 'payment').reduce((acc, t) => acc + Math.abs(t.amount), 0).toLocaleString(), icon: TrendingUp, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  const chartData = [
    { name: 'Jan', value: 400 },
    { name: 'Feb', value: 300 },
    { name: 'Mar', value: 600 },
    { name: 'Apr', value: 800 },
    { name: 'May', value: 500 },
    { name: 'Jun', value: 900 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-stone-800">Admin Dashboard</h1>
        <div className="flex bg-white border border-stone-200 rounded-2xl p-1">
          {(['stats', 'listings', 'users', 'services'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "px-6 py-2 rounded-xl text-sm font-bold transition-all capitalize",
                activeTab === tab ? "bg-green-600 text-white shadow-md" : "text-stone-500 hover:bg-stone-50"
              )}
            >
              {tab === 'stats' ? 'Takwimu' : tab === 'listings' ? 'Matangazo' : tab === 'users' ? 'Watumiaji' : 'Huduma'}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'stats' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {stats.map(s => (
              <div key={s.name} className="bg-white p-6 rounded-3xl border border-stone-100 shadow-sm">
                <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center mb-4", s.bg, s.color)}>
                  <s.icon className="w-6 h-6" />
                </div>
                <p className="text-xs font-bold text-stone-400 uppercase tracking-widest">{s.name}</p>
                <p className="text-2xl font-black text-stone-800 mt-1">{s.value}</p>
              </div>
            ))}
          </div>

          <div className="bg-white p-8 rounded-[2.5rem] border border-stone-100 shadow-sm">
            <h3 className="text-xl font-bold text-stone-800 mb-8">Ukuaji wa Soko (Miezi 6)</h3>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#888' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#888' }} />
                  <Tooltip 
                    cursor={{ fill: '#f8f8f8' }}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === chartData.length - 1 ? '#16a34a' : '#dcfce7'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'listings' && (
        <div className="bg-white rounded-[2rem] border border-stone-100 shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead className="bg-stone-50 border-b border-stone-100">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest">Bidhaa</th>
                <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest">Muuzaji</th>
                <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest">Bei</th>
                <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest">Hali</th>
                <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest">Vitendo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {listings.map(l => (
                <tr key={l.id} className="hover:bg-stone-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <img src={l.images[0]} alt="" className="w-10 h-10 rounded-lg object-cover" />
                      <span className="font-bold text-stone-800">{l.title}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-stone-500">{l.sellerName}</td>
                  <td className="px-6 py-4 font-bold text-stone-800">{l.price.toLocaleString()} TZS</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-bold uppercase",
                      l.status === 'available' ? "bg-green-100 text-green-700" : "bg-stone-100 text-stone-500"
                    )}>
                      {l.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => handleToggleListingStatus(l.id, l.status)}
                        className="p-2 text-stone-400 hover:text-green-600 transition-colors"
                      >
                        {l.status === 'available' ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                      </button>
                      <button 
                        onClick={() => handleDeleteListing(l.id)}
                        className="p-2 text-stone-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="bg-white rounded-[2rem] border border-stone-100 shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead className="bg-stone-50 border-b border-stone-100">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest">Mtumiaji</th>
                <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest">Simu</th>
                <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest">Jukumu</th>
                <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest">Salio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {users.map(u => (
                <tr key={u.uid} className="hover:bg-stone-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-stone-100 rounded-full flex items-center justify-center text-xs font-bold text-stone-500">
                        {u.displayName?.charAt(0)}
                      </div>
                      <span className="font-bold text-stone-800">{u.displayName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-stone-500">{u.phoneNumber}</td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-stone-100 text-stone-600 rounded-full text-[10px] font-bold uppercase">
                      {u.role === 'buyer' ? 'Mnunuzi' : 
                       u.role === 'seller' ? 'Muuzaji' : 
                       u.role === 'company' ? 'Kampuni' : 
                       u.role === 'agrovet' ? 'Agrovet' : 
                       u.role === 'expert' ? 'Mdau (Expert)' : 
                       u.role === 'professional' ? 'Mtaalamu (Prof)' : 
                       u.role === 'others' ? 'Nyingine' : 'Admin'}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-bold text-green-600">{u.walletBalance.toLocaleString()} TZS</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'services' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-stone-800">Huduma za Kitaalamu</h2>
            <div className="flex space-x-2">
              <button 
                onClick={seedRequestedDoctor}
                className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-blue-700 transition-all shadow-md"
              >
                <Database className="w-4 h-4" />
                <span>Ongeza Dr. Said (Seed)</span>
              </button>
              <button 
                onClick={() => setIsAddingService(true)}
                className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-green-700 transition-all shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Ongeza Huduma</span>
              </button>
            </div>
          </div>

          {isAddingService && (
            <div className="bg-white p-6 rounded-3xl border border-stone-100 shadow-lg animate-in fade-in slide-in-from-top-4">
              <form onSubmit={handleAddService} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-400 uppercase tracking-widest">Kipengele</label>
                  <select 
                    className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-green-500"
                    value={newService.category}
                    onChange={e => setNewService({...newService, category: e.target.value as any})}
                  >
                    <option value="livestock">Mifugo</option>
                    <option value="crops">Kilimo</option>
                    <option value="aquaculture">Ufugaji Samaki</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-400 uppercase tracking-widest">Jina la Huduma/Mtaalamu</label>
                  <input 
                    type="text"
                    className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-green-500"
                    value={newService.title}
                    onChange={e => setNewService({...newService, title: e.target.value})}
                    required
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs font-bold text-stone-400 uppercase tracking-widest">Maelezo</label>
                  <textarea 
                    className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-green-500"
                    value={newService.description}
                    onChange={e => setNewService({...newService, description: e.target.value})}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-400 uppercase tracking-widest">Gharama (TZS)</label>
                  <input 
                    type="number"
                    className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-green-500"
                    value={newService.cost}
                    onChange={e => setNewService({...newService, cost: Number(e.target.value)})}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-stone-400 uppercase tracking-widest">Namba ya WhatsApp</label>
                  <input 
                    type="text"
                    className="w-full px-4 py-2 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-green-500"
                    value={newService.whatsAppNumber}
                    onChange={e => setNewService({...newService, whatsAppNumber: e.target.value})}
                    required
                  />
                </div>
                <div className="md:col-span-2 flex justify-end space-x-2 pt-2">
                  <button 
                    type="button"
                    onClick={() => setIsAddingService(false)}
                    className="px-6 py-2 text-stone-500 font-bold hover:bg-stone-50 rounded-xl transition-all"
                  >
                    Ghairi
                  </button>
                  <button 
                    type="submit"
                    className="px-6 py-2 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 transition-all shadow-md"
                  >
                    Hifadhi Huduma
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="bg-white rounded-[2rem] border border-stone-100 shadow-sm overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead className="bg-stone-50 border-b border-stone-100">
                <tr>
                  <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest">Huduma</th>
                  <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest">Kipengele</th>
                  <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest">Gharama</th>
                  <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest">WhatsApp</th>
                  <th className="px-6 py-4 text-xs font-bold text-stone-400 uppercase tracking-widest">Vitendo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-50">
                {services.map(s => (
                  <tr key={s.id} className="hover:bg-stone-50 transition-colors">
                    <td className="px-6 py-4">
                      <span className="font-bold text-stone-800">{s.title}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 bg-stone-100 text-stone-600 rounded-full text-[10px] font-bold uppercase">
                        {s.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-stone-800">{s.cost.toLocaleString()} TZS</td>
                    <td className="px-6 py-4 text-sm text-stone-500">{s.whatsAppNumber}</td>
                    <td className="px-6 py-4">
                      <button 
                        onClick={() => handleDeleteService(s.id)}
                        className="p-2 text-stone-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;
