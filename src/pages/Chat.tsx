import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db } from '../firebase';
import { collection, query, onSnapshot, orderBy, addDoc, serverTimestamp, doc, getDoc, updateDoc } from 'firebase/firestore';
import { ChatMessage, UserProfile, ChatRoom } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { useAuth } from '../hooks/useAuth';
import { Send, ArrowLeft, Image as ImageIcon, Loader2, Phone, MoreVertical } from 'lucide-react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

const Chat: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [otherUser, setOtherUser] = useState<UserProfile | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!roomId || !user) return;

    // Get Room Info
    const fetchRoom = async () => {
      const roomDoc = await getDoc(doc(db, 'chatRooms', roomId));
      if (roomDoc.exists()) {
        const data = roomDoc.data() as ChatRoom;
        setRoom(data);
        
        const otherUserId = data.participants.find(p => p !== user.uid);
        if (otherUserId) {
          const userDoc = await getDoc(doc(db, 'publicProfiles', otherUserId));
          if (userDoc.exists()) {
            setOtherUser({ uid: userDoc.id, ...userDoc.data() } as UserProfile);
          }
        }
      }
    };
    fetchRoom();

    // Listen to messages
    const q = query(
      collection(db, 'chatRooms', roomId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage));
      setMessages(msgs);
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `chatRooms/${roomId}/messages`);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [roomId, user]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !roomId) return;

    const text = newMessage;
    setNewMessage('');

    try {
      await addDoc(collection(db, 'chatRooms', roomId, 'messages'), {
        senderId: user.uid,
        text,
        createdAt: new Date().toISOString(),
      });

      await updateDoc(doc(db, 'chatRooms', roomId), {
        lastMessage: text,
        updatedAt: new Date().toISOString(),
      });

      // Send push notification to the other user
      if (otherUser?.uid) {
        fetch('/api/notifications/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: otherUser.uid,
            title: `Ujumbe Mpya kutoka kwa ${profile?.displayName || 'Mtumiaji'}`,
            body: text,
            data: {
              url: `/chat/${roomId}`,
            },
          }),
        }).catch(err => console.error('Error sending push notification:', err));
      }
    } catch (error) {
      console.error("Send error:", error);
    }
  };

  if (loading) return <div className="flex justify-center items-center h-screen"><Loader2 className="w-10 h-10 text-green-600 animate-spin" /></div>;

  return (
    <div className="fixed inset-0 bg-stone-50 z-[60] flex flex-col md:relative md:inset-auto md:h-[calc(100vh-120px)] md:rounded-[2.5rem] md:shadow-2xl md:overflow-hidden md:border md:border-stone-200">
      {/* Chat Header */}
      <header className="bg-white border-b border-stone-200 p-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center space-x-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-stone-50 rounded-full transition-colors">
            <ArrowLeft className="w-6 h-6 text-stone-600" />
          </button>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center text-green-600 font-bold">
              {otherUser?.displayName?.charAt(0) || 'U'}
            </div>
            <div>
              <h2 className="font-bold text-stone-800 leading-none">{otherUser?.displayName || 'Mtumiaji'}</h2>
              <p className="text-[10px] text-green-600 font-bold uppercase tracking-widest mt-1">Yuko Hewani</p>
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button className="p-2 text-stone-400 hover:text-green-600 transition-colors">
            <Phone className="w-5 h-5" />
          </button>
          <button className="p-2 text-stone-400 hover:text-stone-600 transition-colors">
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
        {messages.map((msg, idx) => {
          const isMe = msg.senderId === user?.uid;
          return (
            <div
              key={msg.id}
              className={cn(
                "flex flex-col max-w-[80%]",
                isMe ? "ml-auto items-end" : "mr-auto items-start"
              )}
            >
              <div
                className={cn(
                  "px-4 py-3 rounded-2xl text-sm shadow-sm",
                  isMe 
                    ? "bg-green-600 text-white rounded-tr-none" 
                    : "bg-white text-stone-800 border border-stone-100 rounded-tl-none"
                )}
              >
                {msg.text}
              </div>
              <span className="text-[9px] text-stone-400 font-bold mt-1 uppercase">
                {msg.createdAt ? format(new Date(msg.createdAt), 'HH:mm') : ''}
              </span>
            </div>
          );
        })}
        <div ref={scrollRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSendMessage} className="bg-white border-t border-stone-200 p-4 flex items-center space-x-3">
        <button type="button" className="p-2 text-stone-400 hover:text-green-600 transition-colors">
          <ImageIcon className="w-6 h-6" />
        </button>
        <input
          type="text"
          placeholder="Andika ujumbe hapa..."
          className="flex-1 bg-stone-50 border border-stone-100 rounded-2xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none transition-all"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
        />
        <button
          type="submit"
          disabled={!newMessage.trim()}
          className="bg-green-600 text-white p-3 rounded-2xl hover:bg-green-700 transition-all shadow-lg disabled:opacity-50"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
};

export default Chat;
