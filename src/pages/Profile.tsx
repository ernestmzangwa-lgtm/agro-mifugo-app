import React, { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, collection, query, where, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../hooks/useAuth';
import { UserProfile, UserRole, EducationTopic } from '../types';
import { toast } from 'sonner';
import { Phone, Mail, User as UserIcon, ShieldCheck, Wallet, ArrowRight, CheckCircle2, Bell, LogOut, BookOpen, ExternalLink, MapPin } from 'lucide-react';
import { cn } from '../lib/utils';

const Profile: React.FC = () => {
  const { user, profile, loading } = useAuth();
  const [isRegistering, setIsRegistering] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<UserRole>('buyer');
  const [step, setStep] = useState<'phone' | 'otp' | 'details'>('phone');
  const [otp, setOtp] = useState('');
  const [purchasedTopics, setPurchasedTopics] = useState<EducationTopic[]>([]);

  useEffect(() => {
    if (profile?.purchasedEducationIds?.length) {
      const q = query(collection(db, 'educationTopics'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const ts = snapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() } as EducationTopic))
          .filter(t => profile.purchasedEducationIds?.includes(t.id));
        setPurchasedTopics(ts);
      });
      return () => unsubscribe();
    }
  }, [profile?.purchasedEducationIds]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast.success('Umetoka kwa mafanikio.');
    } catch (error) {
      toast.error('Imeshindwa kutoka.');
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      const docRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(docRef);
      
      if (!docSnap.exists()) {
        setIsRegistering(true);
        setStep('details');
        setDisplayName(user.displayName || '');
      } else {
        // Ensure public profile exists
        const publicRef = doc(db, 'publicProfiles', user.uid);
        const publicSnap = await getDoc(publicRef);
        if (!publicSnap.exists()) {
          const data = docSnap.data() as UserProfile;
          await setDoc(publicRef, {
            uid: user.uid,
            displayName: data.displayName,
            role: data.role,
          });
        }
        toast.success('Karibu tena, ' + (docSnap.data() as UserProfile).displayName);
      }
    } catch (error) {
      console.error(error);
      toast.error('Imeshindwa kuingia. Tafadhali jaribu tena.');
    }
  };

  const handlePhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber.startsWith('+255') && !phoneNumber.startsWith('0')) {
      toast.error('Tafadhali weka namba ya simu ya Tanzania (mfano: 0712...)');
      return;
    }
    // Mock OTP sending
    toast.info('OTP imetumwa kwa ' + phoneNumber);
    setStep('otp');
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp === '123456') {
      toast.success('OTP imethibitishwa!');
      setStep('details');
    } else {
      toast.error('OTP si sahihi. Jaribu 123456 kwa ajili ya demo.');
    }
  };

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const newProfile: UserProfile = {
      uid: user.uid,
      phoneNumber: phoneNumber || user.phoneNumber || 'N/A',
      displayName: displayName,
      role: role,
      walletBalance: 0,
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'users', user.uid), newProfile);
      // Sync to publicProfiles
      await setDoc(doc(db, 'publicProfiles', user.uid), {
        uid: user.uid,
        displayName: displayName,
        role: role,
      });
      toast.success('Usajili umekamilika! Karibu Agro Mifugo.');
      setIsRegistering(false);
    } catch (error) {
      console.error(error);
      toast.error('Imeshindwa kuhifadhi wasifu.');
    }
  };

  if (loading) return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div></div>;

  if (!user) {
    return (
      <div className="max-w-md mx-auto mt-12 p-8 bg-white rounded-2xl shadow-xl border border-stone-100">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <UserIcon className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-stone-800">Karibu Agro Mifugo</h1>
          <p className="text-stone-500 mt-2">Ingia ili kuanza biashara ya kilimo na mifugo</p>
        </div>

        <div className="space-y-4">
          <button
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center space-x-3 bg-white border border-stone-300 py-3 rounded-xl hover:bg-stone-50 transition-colors shadow-sm"
          >
            <Mail className="w-5 h-5 text-red-500" />
            <span className="font-medium">Endelea na Google</span>
          </button>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-stone-200"></div></div>
            <div className="relative flex justify-center text-sm"><span className="px-2 bg-white text-stone-400 uppercase tracking-wider">au</span></div>
          </div>

          {step === 'phone' && (
            <form onSubmit={handlePhoneSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Namba ya Simu</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 w-5 h-5 text-stone-400" />
                  <input
                    type="tel"
                    placeholder="0712 345 678"
                    className="w-full pl-10 pr-4 py-3 border border-stone-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-all"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 transition-all shadow-lg flex items-center justify-center space-x-2"
              >
                <span>Tuma OTP</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Weka OTP (Demo: 123456)</label>
                <input
                  type="text"
                  placeholder="______"
                  className="w-full px-4 py-3 border border-stone-300 rounded-xl text-center text-2xl tracking-[1em] focus:ring-2 focus:ring-green-500 outline-none"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  maxLength={6}
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 transition-all shadow-lg"
              >
                Thibitisha
              </button>
              <button
                type="button"
                onClick={() => setStep('phone')}
                className="w-full text-stone-500 text-sm hover:underline"
              >
                Badili namba ya simu
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (isRegistering || (user && !profile)) {
    return (
      <div className="max-w-md mx-auto mt-12 p-8 bg-white rounded-2xl shadow-xl border border-stone-100">
        <h1 className="text-2xl font-bold text-stone-800 mb-6">Kamilisha Usajili</h1>
        <form onSubmit={handleCompleteRegistration} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Jina Kamili</label>
            <input
              type="text"
              className="w-full px-4 py-3 border border-stone-300 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-3">Chagua Jukumu Lako</label>
            <div className="grid grid-cols-2 gap-3">
              {(['buyer', 'seller', 'company', 'agrovet', 'expert', 'professional', 'others'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={cn(
                    "py-3 px-4 rounded-xl border-2 transition-all text-sm font-bold capitalize",
                    role === r
                      ? "border-green-600 bg-green-50 text-green-700"
                      : "border-stone-200 text-stone-500 hover:border-stone-300"
                  )}
                >
                  {r === 'buyer' ? 'Mnunuzi' : 
                   r === 'seller' ? 'Muuzaji' : 
                   r === 'company' ? 'Kampuni' : 
                   r === 'agrovet' ? 'Agrovet' : 
                   r === 'expert' ? 'Mdau (Expert)' : 
                   r === 'professional' ? 'Mtaalamu (Prof)' : 'Nyingine'}
                </button>
              ))}
            </div>
            {role === 'expert' && (
              <p className="mt-2 text-[10px] text-stone-500 italic">
                * Mdau katika sekta ya kilimo, ufugaji, na uvuvi.
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full bg-green-600 text-white py-4 rounded-xl font-bold hover:bg-green-700 transition-all shadow-lg"
          >
            Anza Sasa
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-stone-100 flex flex-col md:flex-row items-center md:items-start gap-8">
        <div className="w-32 h-32 bg-green-100 rounded-full flex items-center justify-center text-green-600 text-4xl font-bold shrink-0">
          {profile?.displayName?.charAt(0) || user.email?.charAt(0)}
        </div>
        <div className="flex-1 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start space-x-4">
            <h1 className="text-3xl font-bold text-stone-800">{profile?.displayName}</h1>
            <button 
              onClick={handleLogout}
              className="p-2 text-stone-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all"
              title="Ondoka"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
          <p className="text-stone-500 flex items-center justify-center md:justify-start mt-1">
            <Phone className="w-4 h-4 mr-2" /> {profile?.phoneNumber}
          </p>
          <div className="mt-4 flex flex-wrap justify-center md:justify-start gap-2">
            <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold uppercase tracking-wider">
              {profile?.role === 'buyer' ? 'Mnunuzi' : 
               profile?.role === 'seller' ? 'Muuzaji' : 
               profile?.role === 'company' ? 'Kampuni' : 
               profile?.role === 'agrovet' ? 'Agrovet' : 
               profile?.role === 'expert' ? 'Mdau (Expert)' : 
               profile?.role === 'professional' ? 'Mtaalamu (Prof)' : 
               profile?.role === 'others' ? 'Nyingine' : 'Admin'}
            </span>
            <span className="px-3 py-1 bg-stone-100 text-stone-600 rounded-full text-xs font-bold uppercase tracking-wider">
              Mwanachama tangu {new Date(profile?.createdAt || '').toLocaleDateString()}
            </span>
          </div>
        </div>
        <div className="w-full md:w-auto">
          <div className="bg-green-50 p-6 rounded-2xl border border-green-100 text-center">
            <p className="text-xs text-green-600 font-bold uppercase tracking-widest mb-1">Salio la Mkoba</p>
            <p className="text-3xl font-black text-green-800">{profile?.walletBalance?.toLocaleString()} TZS</p>
            <button 
              onClick={() => window.location.href = '/wallet'}
              className="mt-4 w-full bg-green-600 text-white py-2 rounded-xl text-sm font-bold hover:bg-green-700 transition-colors"
            >
              Ongeza Salio
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-stone-100 shadow-sm space-y-4">
          <div className="flex items-center space-x-3">
            <BookOpen className="w-6 h-6 text-blue-500" />
            <h3 className="font-bold text-stone-800">Mada Nilizonunua</h3>
          </div>
          <div className="space-y-3">
            {purchasedTopics.length > 0 ? (
              purchasedTopics.map(topic => (
                <div key={topic.id} className="flex items-center justify-between p-3 bg-stone-50 rounded-xl">
                  <span className="text-sm font-medium text-stone-700 line-clamp-1">{topic.title}</span>
                  <button 
                    onClick={() => window.location.href = '/education'}
                    className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </button>
                </div>
              ))
            ) : (
              <p className="text-sm text-stone-400 italic">Bado hujanunua mada yoyote.</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white p-6 rounded-2xl border border-stone-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
            <ShieldCheck className="w-8 h-8 text-blue-500 mb-4" />
            <h3 className="font-bold text-stone-800 text-sm">Usalama</h3>
            <p className="text-[10px] text-stone-500 mt-1">Badili PIN na mipangilio.</p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-stone-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
            <Wallet className="w-8 h-8 text-orange-500 mb-4" />
            <h3 className="font-bold text-stone-800 text-sm">Historia</h3>
            <p className="text-[10px] text-stone-500 mt-1">Miamala ya hivi karibuni.</p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-stone-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
            <CheckCircle2 className="w-8 h-8 text-green-500 mb-4" />
            <h3 className="font-bold text-stone-800 text-sm">Vitu Vyangu</h3>
            <p className="text-[10px] text-stone-500 mt-1">Matangazo yako.</p>
          </div>
          <div 
            onClick={async () => {
              if ("geolocation" in navigator) {
                navigator.geolocation.getCurrentPosition(async (position) => {
                  try {
                    await updateDoc(doc(db, 'users', user.uid), {
                      latitude: position.coords.latitude,
                      longitude: position.coords.longitude
                    });
                    toast.success('Mahali pako pamesasishwa!');
                  } catch (error) {
                    toast.error('Imeshindwa kusasisha mahali.');
                  }
                }, () => {
                  toast.error('Tafadhali ruhusu ufikiaji wa mahali pako.');
                });
              }
            }}
            className="bg-white p-6 rounded-2xl border border-stone-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
          >
            <MapPin className="w-8 h-8 text-red-500 mb-4" />
            <h3 className="font-bold text-stone-800 text-sm">Mahali Pangu</h3>
            <p className="text-[10px] text-stone-500 mt-1">Sasisha eneo lako la sasa.</p>
          </div>
          <div 
            onClick={async () => {
              try {
                const permission = await Notification.requestPermission();
                if (permission === 'granted') {
                  toast.success('Arifa zimewashwa kwa mafanikio!');
                } else {
                  toast.error('Tafadhali ruhusu arifa kwenye kivinjari chako.');
                }
              } catch (error) {
                toast.error('Imeshindwa kuwasha arifa.');
              }
            }}
            className="bg-white p-6 rounded-2xl border border-stone-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
          >
            <Bell className="w-8 h-8 text-purple-500 mb-4" />
            <h3 className="font-bold text-stone-800 text-sm">Arifa</h3>
            <p className="text-[10px] text-stone-500 mt-1">Washa arifa za ujumbe.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
