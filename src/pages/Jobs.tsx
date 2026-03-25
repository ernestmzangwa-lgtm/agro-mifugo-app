import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { JobListing } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../hooks/useAuth';
import { Search, MapPin, Briefcase, User, Plus, Loader2, Phone, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { toast } from 'sonner';

const Jobs: React.FC = () => {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'job' | 'worker'>('all');
  const [sectorFilter, setSectorFilter] = useState<'all' | 'livestock' | 'crops' | 'aquaculture'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [newJob, setNewJob] = useState({
    type: 'job' as 'job' | 'worker',
    sector: 'livestock' as any,
    title: '',
    description: '',
    location: '',
    salary: '',
    contactInfo: '',
  });

  useEffect(() => {
    const q = query(collection(db, 'jobListings'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const js = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as JobListing));
      setJobs(js);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'jobListings');
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const filteredJobs = jobs.filter(j => {
    const matchesType = filter === 'all' || j.type === filter;
    const matchesSector = sectorFilter === 'all' || j.sector === sectorFilter;
    const matchesSearch = j.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          j.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesType && matchesSector && matchesSearch;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Tafadhali ingia ili kuweka tangazo.');
      return;
    }

    try {
      await addDoc(collection(db, 'jobListings'), {
        ...newJob,
        userId: user.uid,
        createdAt: new Date().toISOString(),
      });
      toast.success('Tangazo lako limewekwa kwa mafanikio!');
      setIsModalOpen(false);
      setNewJob({
        type: 'job',
        sector: 'livestock',
        title: '',
        description: '',
        location: '',
        salary: '',
        contactInfo: '',
      });
    } catch (error) {
      console.error(error);
      toast.error('Imeshindwa kuweka tangazo.');
    }
  };

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="w-10 h-10 text-green-600 animate-spin" /></div>;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-stone-800">Tafuta Kazi au Wafanyakazi</h1>
          <p className="text-stone-500 mt-1">Pata fursa za ajira au wafanyakazi katika sekta ya kilimo na mifugo.</p>
        </div>
        
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center space-x-2 bg-green-600 text-white px-6 py-3 rounded-2xl font-bold hover:bg-green-700 transition-all shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>Weka Tangazo</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
          <input
            type="text"
            placeholder="Tafuta mada yoyote..."
            className="w-full pl-12 pr-4 py-4 bg-white border border-stone-200 rounded-2xl shadow-sm focus:ring-2 focus:ring-green-500 outline-none transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex items-center space-x-2 overflow-x-auto pb-2 no-scrollbar">
          {(['all', 'job', 'worker'] as const).map((f) => (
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
              {f === 'all' ? 'Zote' : f === 'job' ? 'Kazi' : 'Wafanyakazi'}
            </button>
          ))}
          <div className="w-px h-6 bg-stone-200 mx-2" />
          {(['all', 'livestock', 'crops', 'aquaculture'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSectorFilter(s)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-bold capitalize transition-all whitespace-nowrap",
                sectorFilter === s 
                  ? "bg-blue-600 text-white shadow-md" 
                  : "bg-white text-stone-500 border border-stone-200 hover:border-blue-200"
              )}
            >
              {s === 'all' ? 'Sekta Zote' : s === 'livestock' ? 'Mifugo' : s === 'crops' ? 'Kilimo' : 'Samaki'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredJobs.map((job) => (
          <div key={job.id} className="bg-white rounded-3xl border border-stone-100 shadow-sm hover:shadow-md transition-all overflow-hidden p-6 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <span className={cn(
                "px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full",
                job.type === 'job' ? "bg-green-50 text-green-700" : "bg-blue-50 text-blue-700"
              )}>
                {job.type === 'job' ? 'Kazi Inatafutwa' : 'Mfanyakazi Anatafuta'}
              </span>
              <span className="text-[10px] font-bold text-stone-400 uppercase">
                {new Date(job.createdAt).toLocaleDateString()}
              </span>
            </div>
            
            <h3 className="text-xl font-bold text-stone-800 mb-2">{job.title}</h3>
            <p className="text-stone-500 text-sm line-clamp-3 mb-6 flex-1">{job.description}</p>
            
            <div className="space-y-3 mb-6">
              <div className="flex items-center text-sm text-stone-600">
                <MapPin className="w-4 h-4 mr-2 text-stone-400" />
                {job.location}
              </div>
              <div className="flex items-center text-sm text-stone-600">
                <Briefcase className="w-4 h-4 mr-2 text-stone-400" />
                {job.sector === 'livestock' ? 'Mifugo' : job.sector === 'crops' ? 'Kilimo' : 'Ufugaji Samaki'}
              </div>
              {job.salary && (
                <div className="flex items-center text-sm font-bold text-green-600">
                  <span className="mr-2">💰</span>
                  {job.salary}
                </div>
              )}
            </div>

            <a
              href={`tel:${job.contactInfo}`}
              className="w-full flex items-center justify-center space-x-2 bg-stone-900 text-white py-3 rounded-2xl font-bold hover:bg-stone-800 transition-all shadow-lg"
            >
              <Phone className="w-4 h-4" />
              <span>Wasiliana Sasa</span>
            </a>
          </div>
        ))}
      </div>

      {filteredJobs.length === 0 && (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-stone-200">
          <Briefcase className="w-12 h-12 text-stone-300 mx-auto mb-4" />
          <p className="text-stone-500 font-medium">Hakuna matangazo yaliyopatikana kwa sasa.</p>
        </div>
      )}

      {/* Post Job Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-stone-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-stone-800">Weka Tangazo Jipya</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-stone-50 rounded-full transition-colors">
                <X className="w-6 h-6 text-stone-400" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-1">Aina ya Tangazo</label>
                  <select
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-100 rounded-xl text-sm outline-none focus:ring-2 focus:ring-green-500"
                    value={newJob.type}
                    onChange={(e) => setNewJob({...newJob, type: e.target.value as any})}
                  >
                    <option value="job">Natafuta Mfanyakazi</option>
                    <option value="worker">Natafuta Kazi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-1">Sekta</label>
                  <select
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-100 rounded-xl text-sm outline-none focus:ring-2 focus:ring-green-500"
                    value={newJob.sector}
                    onChange={(e) => setNewJob({...newJob, sector: e.target.value as any})}
                  >
                    <option value="livestock">Mifugo</option>
                    <option value="crops">Kilimo</option>
                    <option value="aquaculture">Ufugaji Samaki</option>
                    <option value="other">Nyingine</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-1">Kichwa cha Habari</label>
                <input
                  type="text"
                  required
                  placeholder="Mfano: Msimamizi wa Shamba la Kuku"
                  className="w-full px-4 py-3 bg-stone-50 border border-stone-100 rounded-xl text-sm outline-none focus:ring-2 focus:ring-green-500"
                  value={newJob.title}
                  onChange={(e) => setNewJob({...newJob, title: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-1">Maelezo</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Elezea kwa ufupi mahitaji yako..."
                  className="w-full px-4 py-3 bg-stone-50 border border-stone-100 rounded-xl text-sm outline-none focus:ring-2 focus:ring-green-500"
                  value={newJob.description}
                  onChange={(e) => setNewJob({...newJob, description: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-1">Mahali</label>
                  <input
                    type="text"
                    required
                    placeholder="Dodoma, Tanzania"
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-100 rounded-xl text-sm outline-none focus:ring-2 focus:ring-green-500"
                    value={newJob.location}
                    onChange={(e) => setNewJob({...newJob, location: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-1">Mshahara / Malipo (Hiyari)</label>
                  <input
                    type="text"
                    placeholder="Mfano: 300,000 TZS"
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-100 rounded-xl text-sm outline-none focus:ring-2 focus:ring-green-500"
                    value={newJob.salary}
                    onChange={(e) => setNewJob({...newJob, salary: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-400 uppercase tracking-widest mb-1">Namba ya Simu ya Mawasiliano</label>
                <input
                  type="tel"
                  required
                  placeholder="0712 345 678"
                  className="w-full px-4 py-3 bg-stone-50 border border-stone-100 rounded-xl text-sm outline-none focus:ring-2 focus:ring-green-500"
                  value={newJob.contactInfo}
                  onChange={(e) => setNewJob({...newJob, contactInfo: e.target.value})}
                />
              </div>

              <button
                type="submit"
                className="w-full bg-green-600 text-white py-4 rounded-2xl font-bold hover:bg-green-700 transition-all shadow-lg mt-4"
              >
                Weka Tangazo
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Jobs;
