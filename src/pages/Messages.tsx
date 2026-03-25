import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, orderBy, limit, addDoc, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { ChatRoom, UserProfile } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../hooks/useAuth';
import { MessageSquare, Search, Loader2, ArrowRight, User } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

const Messages: React.FC = () => {
  const { user, profile } = useAuth();
  const [rooms, setRooms] = useState<(ChatRoom & { otherUser?: UserProfile })[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'chatRooms'),
      where('participants', 'array-contains', user.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const roomData = await Promise.all(snapshot.docs.map(async (roomDoc) => {
        const data = roomDoc.data() as ChatRoom;
        const otherUserId = data.participants.find(p => p !== user.uid);
        
        let otherUser: UserProfile | undefined;
        if (otherUserId) {
          const userDoc = await getDoc(doc(db, 'publicProfiles', otherUserId));
          if (userDoc.exists()) {
            otherUser = { uid: userDoc.id, ...userDoc.data() } as UserProfile;
          }
        }
        
        return { id: roomDoc.id, ...data, otherUser };
      }));
      
      setRooms(roomData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'chatRooms');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  if (!user) return <div className="text-center py-20">Tafadhali ingia ili kuona ujumbe wako.</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-stone-800">Ujumbe</h1>
        <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-green-600">
          <MessageSquare className="w-5 h-5" />
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-stone-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-20 flex justify-center"><Loader2 className="w-10 h-10 text-green-600 animate-spin" /></div>
        ) : rooms.length > 0 ? (
          <div className="divide-y divide-stone-50">
            {rooms.map((room) => (
              <Link
                key={room.id}
                to={`/chat/${room.id}`}
                className="p-6 flex items-center space-x-4 hover:bg-stone-50 transition-colors"
              >
                <div className="w-14 h-14 bg-green-50 rounded-2xl flex items-center justify-center text-green-600 font-bold text-xl shrink-0">
                  {room.otherUser?.displayName?.charAt(0) || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-1">
                    <h3 className="font-bold text-stone-800 truncate">{room.otherUser?.displayName || 'Mtumiaji'}</h3>
                    <span className="text-[10px] text-stone-400 font-bold uppercase">
                      {room.updatedAt ? format(new Date(room.updatedAt), 'HH:mm') : ''}
                    </span>
                  </div>
                  <p className="text-sm text-stone-500 truncate">{room.lastMessage || 'Anza mazungumzo...'}</p>
                </div>
                <ArrowRight className="w-5 h-5 text-stone-200" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="p-20 text-center">
            <div className="w-16 h-16 bg-stone-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <MessageSquare className="w-8 h-8 text-stone-200" />
            </div>
            <h3 className="text-lg font-bold text-stone-800">Hakuna mazungumzo bado</h3>
            <p className="text-stone-500 text-sm mt-1">Tafuta bidhaa na uanze kuongea na wauzaji.</p>
            <Link to="/marketplace" className="mt-6 inline-block text-green-600 font-bold text-sm hover:underline">
              Nenda Sokoni
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Messages;
