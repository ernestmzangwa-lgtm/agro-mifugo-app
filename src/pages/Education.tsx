import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, onSnapshot, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { EducationTopic } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { BookOpen, Search, FileText, Video, Image as ImageIcon, Loader2, Play, Download, Lock, CheckCircle2, ShoppingBag } from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../hooks/useAuth';
import { toast } from 'sonner';

const Education: React.FC = () => {
  const { user, profile } = useAuth();
  const [topics, setTopics] = useState<EducationTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'livestock' | 'crops' | 'aquaculture'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isPaying, setIsPaying] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'educationTopics'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as EducationTopic));
      setTopics(ts);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'educationTopics');
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handlePurchase = async (topic: EducationTopic) => {
    if (!user || !profile) {
      toast.error('Tafadhali ingia ili kununua mada hii.');
      return;
    }

    if (!topic.cost || topic.cost <= 0) return;

    if (profile.walletBalance < topic.cost) {
      toast.error('Salio la mkoba halitoshi. Tafadhali weka pesa kwanza.');
      return;
    }

    setIsPaying(topic.id);
    try {
      const response = await fetch('/api/payments/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyerId: user.uid,
          amount: topic.cost,
          sourceType: 'education',
          description: `Ununuzi wa mada: ${topic.title}`
        })
      });

      const result = await response.json();
      if (!result.success) throw new Error(result.error || 'Malipo yameshindwa');

      // Update local profile state for immediate feedback (optional, Firestore will sync)
      await updateDoc(doc(db, 'users', user.uid), {
        purchasedEducationIds: arrayUnion(topic.id)
      });

      toast.success(`Umefanikiwa kununua mada: ${topic.title}`);
    } catch (error: any) {
      toast.error(error.message || 'Hitilafu imetokea wakati wa malipo.');
    } finally {
      setIsPaying(null);
    }
  };

  const filteredTopics = topics.filter(t => {
    const matchesFilter = filter === 'all' || t.category === filter;
    const matchesSearch = t.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          t.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="w-10 h-10 text-green-600 animate-spin" /></div>;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-stone-800">Elimu ya Ufugaji na Kilimo</h1>
          <p className="text-stone-500 mt-1">Jifunze mbinu bora za uzalishaji kupitia PDF, video na picha.</p>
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
          placeholder="Tafuta mada yoyote..."
          className="w-full pl-12 pr-4 py-4 bg-white border border-stone-200 rounded-2xl shadow-sm focus:ring-2 focus:ring-green-500 outline-none transition-all"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTopics.map((topic) => {
          const isPremium = topic.cost && topic.cost > 0;
          const isPurchased = profile?.purchasedEducationIds?.includes(topic.id);
          const canAccess = !isPremium || isPurchased;

          return (
            <div key={topic.id} className="bg-white rounded-3xl border border-stone-100 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col">
              {topic.imageUrl && (
                <div className="relative h-48 overflow-hidden">
                  <img 
                    src={topic.imageUrl} 
                    alt={topic.title} 
                    className={cn("w-full h-full object-cover", !canAccess && "blur-md grayscale")}
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-4 left-4">
                    <span className="px-3 py-1 bg-white/90 backdrop-blur-sm text-green-700 text-[10px] font-bold uppercase tracking-wider rounded-full shadow-sm">
                      {topic.category === 'livestock' ? 'Mifugo' : topic.category === 'crops' ? 'Kilimo' : 'Ufugaji Samaki'}
                    </span>
                  </div>
                  {isPremium && !isPurchased && (
                    <div className="absolute inset-0 flex items-center justify-center bg-stone-900/20">
                      <Lock className="w-12 h-12 text-white drop-shadow-lg" />
                    </div>
                  )}
                </div>
              )}
              
              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-xl font-bold text-stone-800">{topic.title}</h3>
                  {isPurchased && <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />}
                </div>
                <p className="text-stone-500 text-sm line-clamp-3 mb-6 flex-1">{topic.description}</p>
                
                <div className="flex flex-wrap gap-2 mt-auto">
                  {canAccess ? (
                    <>
                      {topic.pdfUrl && (
                        <a
                          href={topic.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center space-x-2 bg-stone-100 text-stone-700 px-4 py-2 rounded-xl text-xs font-bold hover:bg-stone-200 transition-colors"
                        >
                          <FileText className="w-4 h-4" />
                          <span>Soma PDF</span>
                        </a>
                      )}
                      {topic.videoUrl && (
                        <a
                          href={topic.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center space-x-2 bg-green-100 text-green-700 px-4 py-2 rounded-xl text-xs font-bold hover:bg-green-200 transition-colors"
                        >
                          <Play className="w-4 h-4" />
                          <span>Tazama Video</span>
                        </a>
                      )}
                    </>
                  ) : (
                    <button
                      onClick={() => handlePurchase(topic)}
                      disabled={isPaying === topic.id}
                      className="w-full flex items-center justify-center space-x-2 bg-orange-600 text-white py-3 rounded-2xl font-bold hover:bg-orange-700 transition-all shadow-lg disabled:opacity-50"
                    >
                      {isPaying === topic.id ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <>
                          <ShoppingBag className="w-5 h-5" />
                          <span>Nunua kwa TZS {topic.cost?.toLocaleString()}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredTopics.length === 0 && (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-stone-200">
          <BookOpen className="w-12 h-12 text-stone-300 mx-auto mb-4" />
          <p className="text-stone-500 font-medium">Hakuna mada zilizopatikana kwa sasa.</p>
        </div>
      )}
    </div>
  );
};

export default Education;
