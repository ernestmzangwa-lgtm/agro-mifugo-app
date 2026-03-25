import React, { useState, useEffect } from 'react';
import { db, storage } from '../firebase';
import { collection, query, where, onSnapshot, orderBy, limit, addDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Listing, UserProfile } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../hooks/useAuth';
import { paymentService } from '../services/paymentService';
import { Search, Filter, MapPin, Tag, Plus, X, Image as ImageIcon, Loader2, MessageSquare, ShoppingBag, Paperclip, FileText, Music, Video, File } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { getDocs } from 'firebase/firestore';
import { ChatRoom } from '../types';

import { calculateDistance } from '../lib/geo';

const Marketplace: React.FC = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState<'all' | 'livestock' | 'crops' | 'near'>('all');
  const [isAddingListing, setIsAddingListing] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      });
    }
  }, []);

  // New Listing Form
  const [newListing, setNewListing] = useState({
    title: '',
    description: '',
    price: '',
    category: 'livestock' as 'livestock' | 'crops',
    subCategory: '',
    location: '',
    imageUrl: 'https://picsum.photos/seed/agromifugo/800/600'
  });

  useEffect(() => {
    const q = query(
      collection(db, 'listings'),
      where('status', '==', 'available'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Listing));
      setListings(items);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'listings');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      const validTypes = ['image/jpeg', 'image/png', 'audio/mpeg', 'video/mp4', 'application/pdf'];
      const filteredFiles = files.filter(file => validTypes.includes(file.type));
      
      if (filteredFiles.length !== files.length) {
        toast.error('Baadhi ya faili haziruhusiwi. Tumia JPG, PNG, MP3, MP4, au PDF pekee.');
      }
      
      setSelectedFiles(filteredFiles);
    }
  };

  const handleAddListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      toast.error('Tafadhali ingia kwanza ili uweze kuuza.');
      return;
    }

    if (profile.role === 'buyer') {
      toast.error('Akaunti yako ni ya mnunuzi pekee. Badili jukumu lako kwenye wasifu ili uweze kuweka tangazo.');
      return;
    }

    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      const attachments: { url: string; type: string; name: string }[] = [];

      for (const file of selectedFiles) {
        const storageRef = ref(storage, `listings/${user.uid}/${Date.now()}_${file.name}`);
        await uploadBytes(storageRef, file);
        const url = await getDownloadURL(storageRef);
        
        if (file.type.startsWith('image/')) {
          uploadedUrls.push(url);
        } else {
          attachments.push({ url, type: file.type, name: file.name });
        }
      }

      const listingData: Omit<Listing, 'id'> = {
        sellerId: user.uid,
        sellerName: profile.displayName,
        title: newListing.title,
        description: newListing.description,
        price: Number(newListing.price),
        category: newListing.category,
        subCategory: newListing.subCategory,
        location: newListing.location,
        latitude: userLocation?.lat,
        longitude: userLocation?.lng,
        images: uploadedUrls.length > 0 ? uploadedUrls : [newListing.imageUrl],
        attachments,
        status: 'available',
        createdAt: new Date().toISOString(),
      };

      await addDoc(collection(db, 'listings'), listingData);
      toast.success('Tangazo lako limechapishwa kwa mafanikio!');
      setIsAddingListing(false);
      setNewListing({
        title: '',
        description: '',
        price: '',
        category: 'livestock',
        subCategory: '',
        location: '',
        imageUrl: 'https://picsum.photos/seed/agromifugo/800/600'
      });
      setSelectedFiles([]);
    } catch (error) {
      console.error(error);
      toast.error('Imeshindwa kuchapisha tangazo.');
    } finally {
      setUploading(false);
    }
  };

  const handleBuyNow = async (listing: Listing) => {
    if (!user || !profile) {
      toast.error('Tafadhali ingia ili kununua bidhaa hii.');
      return;
    }

    if (user.uid === listing.sellerId) {
      toast.error('Huwezi kununua bidhaa yako mwenyewe.');
      return;
    }

    if (profile.walletBalance < listing.price) {
      toast.error('Salio la mkoba halitoshi. Tafadhali weka pesa kwanza.');
      return;
    }

    const confirmBuy = window.confirm(`Je, una uhakika unataka kununua ${listing.title} kwa TZS ${listing.price.toLocaleString()}?`);
    if (!confirmBuy) return;

    try {
      await paymentService.pay(
        user.uid,
        listing.sellerId,
        listing.price,
        'marketplace',
        `Ununuzi wa bidhaa: ${listing.title}`
      );

      toast.success(`Umefanikiwa kununua ${listing.title}!`);
    } catch (error: any) {
      toast.error(error.message || 'Hitilafu imetokea wakati wa malipo.');
    }
  };

  const handleStartChat = async (sellerId: string) => {
    if (!user) {
      toast.error('Tafadhali ingia kwanza ili uweze kuongea na muuzaji.');
      return;
    }

    if (user.uid === sellerId) {
      toast.error('Huwezi kuanza mazungumzo na wewe mwenyewe.');
      return;
    }

    try {
      // Check if room already exists
      const roomsRef = collection(db, 'chatRooms');
      const q = query(roomsRef, where('participants', 'array-contains', user.uid));
      const snapshot = await getDocs(q);
      
      let roomId = '';
      const existingRoom = snapshot.docs.find(doc => {
        const data = doc.data() as ChatRoom;
        return data.participants.includes(sellerId);
      });

      if (existingRoom) {
        roomId = existingRoom.id;
      } else {
        const newRoom = await addDoc(roomsRef, {
          participants: [user.uid, sellerId],
          updatedAt: new Date().toISOString(),
        });
        roomId = newRoom.id;
      }

      navigate(`/chat/${roomId}`);
    } catch (error) {
      console.error("Chat error:", error);
      toast.error('Imeshindwa kuanza mazungumzo.');
    }
  };

  const filteredListings = listings
    .filter(l => {
      const matchesSearch = l.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            l.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = category === 'all' || category === 'near' || l.category === category;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (category === 'near' && userLocation) {
        const distA = a.latitude && a.longitude ? calculateDistance(userLocation.lat, userLocation.lng, a.latitude, a.longitude) : Infinity;
        const distB = b.latitude && b.longitude ? calculateDistance(userLocation.lat, userLocation.lng, b.latitude, b.longitude) : Infinity;
        return distA - distB;
      }
      return 0;
    });

  return (
    <div className="space-y-8">
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-stone-800">Soko la Agro Mifugo</h1>
          <p className="text-stone-500">Pata bidhaa bora za kilimo na mifugo nchini Tanzania</p>
        </div>
        <button
          onClick={() => setIsAddingListing(true)}
          className="bg-green-600 text-white px-6 py-3 rounded-2xl font-bold hover:bg-green-700 transition-all shadow-lg flex items-center justify-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>Weka Tangazo</span>
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
          <input
            type="text"
            placeholder="Tafuta bidhaa (mfano: Ng'ombe, Mahindi...)"
            className="w-full pl-12 pr-4 py-4 bg-white border border-stone-200 rounded-2xl focus:ring-2 focus:ring-green-500 outline-none transition-all shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 no-scrollbar">
          {(['all', 'livestock', 'crops', 'near'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={cn(
                "px-6 py-4 rounded-2xl font-bold whitespace-nowrap transition-all border",
                category === cat
                  ? "bg-green-600 text-white border-green-600 shadow-md"
                  : "bg-white text-stone-600 border-stone-200 hover:border-green-300"
              )}
            >
              {cat === 'all' ? 'Zote' : cat === 'livestock' ? 'Mifugo' : cat === 'crops' ? 'Mazao' : 'Karibu Nawe'}
            </button>
          ))}
        </div>
      </div>

      {/* Listings Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center h-64 space-y-4">
          <Loader2 className="w-10 h-10 text-green-600 animate-spin" />
          <p className="text-stone-500 font-medium">Tunapakia bidhaa...</p>
        </div>
      ) : filteredListings.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredListings.map((listing) => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              key={listing.id}
              className="bg-white rounded-3xl overflow-hidden border border-stone-100 shadow-sm hover:shadow-xl transition-all group cursor-pointer"
            >
              <div className="relative h-48 overflow-hidden">
                <img
                  src={listing.images[0] || 'https://picsum.photos/seed/agromifugo/800/600'}
                  alt={listing.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-green-700 shadow-sm">
                  {listing.category === 'livestock' ? 'Mifugo' : 'Mazao'}
                </div>
              </div>
              <div className="p-5">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-stone-800 line-clamp-1">{listing.title}</h3>
                  <p className="text-green-600 font-black whitespace-nowrap ml-2">
                    {listing.price.toLocaleString()} TZS
                  </p>
                </div>
                {listing.attachments && listing.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {listing.attachments.map((att, idx) => (
                      <a 
                        key={idx} 
                        href={att.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center space-x-1 px-2 py-1 bg-stone-100 rounded-lg text-[10px] font-bold text-stone-600 hover:bg-stone-200 transition-colors"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {att.type.includes('pdf') ? <FileText className="w-3 h-3" /> : 
                         att.type.includes('audio') ? <Music className="w-3 h-3" /> :
                         att.type.includes('video') ? <Video className="w-3 h-3" /> : <File className="w-3 h-3" />}
                        <span className="truncate max-w-[60px]">{att.name}</span>
                      </a>
                    ))}
                  </div>
                )}
                <div className="flex items-center text-stone-400 text-xs mb-4 space-x-3">
                  <span className="flex items-center"><MapPin className="w-3 h-3 mr-1" /> {listing.location}</span>
                  {userLocation && listing.latitude && listing.longitude && (
                    <span className="flex items-center text-green-600 font-bold">
                      {calculateDistance(userLocation.lat, userLocation.lng, listing.latitude, listing.longitude).toFixed(1)} km
                    </span>
                  )}
                  <span className="flex items-center"><Tag className="w-3 h-3 mr-1" /> {listing.subCategory}</span>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-stone-50">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 bg-stone-100 rounded-full flex items-center justify-center text-[10px] font-bold text-stone-500">
                      {listing.sellerName?.charAt(0) || 'U'}
                    </div>
                    <span className="text-xs text-stone-500 font-medium">{listing.sellerName || 'Muuzaji'}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStartChat(listing.sellerId);
                      }}
                      className="p-2 text-green-600 hover:bg-green-50 rounded-full transition-colors"
                      title="Ongea na Muuzaji"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleBuyNow(listing);
                      }}
                      className="px-4 py-2 bg-green-600 text-white text-xs font-bold rounded-xl hover:bg-green-700 transition-all shadow-sm flex items-center space-x-1"
                    >
                      <ShoppingBag className="w-3 h-3" />
                      <span>Sell</span>
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleBuyNow(listing);
                      }}
                      className="px-4 py-2 bg-stone-100 text-stone-700 text-xs font-bold rounded-xl hover:bg-stone-200 transition-all"
                    >
                      Nunua Sasa
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-[3rem] border border-stone-100">
          <div className="w-20 h-20 bg-stone-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShoppingBag className="w-10 h-10 text-stone-300" />
          </div>
          <h3 className="text-xl font-bold text-stone-800">Hakuna bidhaa zilizopatikana</h3>
          <p className="text-stone-500 mt-2">Jaribu kutafuta kwa maneno mengine au badili kipengele.</p>
        </div>
      )}

      {/* Add Listing Modal */}
      <AnimatePresence>
        {isAddingListing && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddingListing(false)}
              className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-8 max-h-[90vh] overflow-y-auto no-scrollbar">
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-2xl font-bold text-stone-800">Weka Tangazo Jipya</h2>
                  <button onClick={() => setIsAddingListing(false)} className="p-2 hover:bg-stone-100 rounded-full transition-colors">
                    <X className="w-6 h-6 text-stone-400" />
                  </button>
                </div>

                <form onSubmit={handleAddListing} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-stone-700">Kichwa cha Tangazo</label>
                      <input
                        type="text"
                        placeholder="Mfano: Ng'ombe wa maziwa (Jersey)"
                        className="w-full px-4 py-3 border border-stone-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                        value={newListing.title}
                        onChange={(e) => setNewListing({ ...newListing, title: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-stone-700">Bei (TZS)</label>
                      <input
                        type="number"
                        placeholder="Mfano: 1500000"
                        className="w-full px-4 py-3 border border-stone-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                        value={newListing.price}
                        onChange={(e) => setNewListing({ ...newListing, price: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-stone-700">Kipengele</label>
                      <select
                        className="w-full px-4 py-3 border border-stone-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                        value={newListing.category}
                        onChange={(e) => setNewListing({ ...newListing, category: e.target.value as 'livestock' | 'crops' })}
                        required
                      >
                        <option value="livestock">Mifugo</option>
                        <option value="crops">Mazao</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-stone-700">Aina ya Bidhaa</label>
                      <input
                        type="text"
                        placeholder="Mfano: Ng'ombe, Mahindi, Kuku"
                        className="w-full px-4 py-3 border border-stone-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                        value={newListing.subCategory}
                        onChange={(e) => setNewListing({ ...newListing, subCategory: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700">Mahali (Mkoa/Wilaya)</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3.5 w-5 h-5 text-stone-400" />
                      <input
                        type="text"
                        placeholder="Mfano: Arusha, Monduli"
                        className="w-full pl-10 pr-4 py-3 border border-stone-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                        value={newListing.location}
                        onChange={(e) => setNewListing({ ...newListing, location: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700">Maelezo ya Bidhaa</label>
                    <textarea
                      rows={4}
                      placeholder="Elezea bidhaa yako kwa undani (Uzito, umri, hali ya afya nk.)"
                      className="w-full px-4 py-3 border border-stone-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none resize-none"
                      value={newListing.description}
                      onChange={(e) => setNewListing({ ...newListing, description: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-stone-700">Pakia Picha au Faili (JPG, MP3, MP4, PDF)</label>
                    <div className="relative">
                      <div className="flex items-center justify-center w-full">
                        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-stone-200 border-dashed rounded-2xl cursor-pointer bg-stone-50 hover:bg-stone-100 transition-all">
                          <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            <Paperclip className="w-8 h-8 text-stone-400 mb-2" />
                            <p className="text-sm text-stone-500 font-medium">Bonyeza kupakia faili</p>
                            <p className="text-xs text-stone-400 mt-1">JPG, PNG, MP3, MP4, PDF</p>
                          </div>
                          <input 
                            type="file" 
                            className="hidden" 
                            multiple 
                            accept=".jpg,.jpeg,.png,.mp3,.mp4,.pdf"
                            onChange={handleFileChange}
                          />
                        </label>
                      </div>
                    </div>
                    {selectedFiles.length > 0 && (
                      <div className="space-y-2 mt-2">
                        {selectedFiles.map((file, idx) => (
                          <div key={idx} className="flex items-center justify-between bg-stone-50 p-2 rounded-xl border border-stone-100">
                            <div className="flex items-center space-x-2 truncate">
                              {file.type.includes('image') ? <ImageIcon className="w-4 h-4 text-green-600" /> :
                               file.type.includes('pdf') ? <FileText className="w-4 h-4 text-red-600" /> :
                               file.type.includes('audio') ? <Music className="w-4 h-4 text-blue-600" /> :
                               file.type.includes('video') ? <Video className="w-4 h-4 text-purple-600" /> : <File className="w-4 h-4 text-stone-600" />}
                              <span className="text-xs font-medium text-stone-600 truncate">{file.name}</span>
                            </div>
                            <button 
                              type="button"
                              onClick={() => setSelectedFiles(selectedFiles.filter((_, i) => i !== idx))}
                              className="p-1 text-stone-400 hover:text-red-500"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={uploading}
                    className="w-full bg-green-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-green-700 transition-all shadow-xl mt-4 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Tunapakia...</span>
                      </>
                    ) : (
                      <span>Chapisha Tangazo</span>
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

export default Marketplace;
