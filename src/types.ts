export type UserRole = 'buyer' | 'seller' | 'company' | 'agrovet' | 'expert' | 'professional' | 'others' | 'admin';

export interface UserProfile {
  uid: string;
  phoneNumber: string;
  displayName: string;
  role: UserRole;
  walletBalance: number;
  pinHash?: string;
  fcmToken?: string;
  purchasedEducationIds?: string[];
  latitude?: number;
  longitude?: number;
  createdAt: string;
}

export interface Listing {
  id: string;
  sellerId: string;
  sellerName?: string;
  category: 'livestock' | 'crops';
  subCategory: string;
  title: string;
  description: string;
  price: number;
  location: string;
  latitude?: number;
  longitude?: number;
  images: string[];
  attachments?: { url: string; type: string; name: string }[];
  status: 'available' | 'sold' | 'pending';
  createdAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  type: 'deposit' | 'withdrawal' | 'payment' | 'refund';
  amount: number;
  status: 'pending' | 'completed' | 'failed';
  reference: string;
  description: string;
  createdAt: string;
}

export interface ChatRoom {
  id: string;
  participants: string[];
  lastMessage?: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  image?: string;
  createdAt: string;
}

export interface ExpertProfile {
  userId: string;
  displayName: string;
  specialization: string;
  bio: string;
  consultationFee: number;
  rating: number;
  reviewsCount: number;
}

export interface Booking {
  id: string;
  expertId: string;
  buyerId: string;
  status: 'pending' | 'confirmed' | 'completed';
  scheduledAt: string;
  createdAt: string;
}

export interface ProfessionalService {
  id: string;
  category: 'livestock' | 'crops' | 'aquaculture';
  title: string;
  description: string;
  cost: number;
  whatsAppNumber: string;
  providerId?: string;
}

export interface EducationTopic {
  id: string;
  category: 'livestock' | 'crops' | 'aquaculture';
  title: string;
  description: string;
  pdfUrl?: string;
  videoUrl?: string;
  imageUrl?: string;
  cost?: number; // For commission/selling tips
}

export interface JobListing {
  id: string;
  type: 'job' | 'worker';
  sector: 'livestock' | 'crops' | 'aquaculture' | 'other';
  title: string;
  description: string;
  location: string;
  salary?: string;
  contactInfo: string;
  userId: string;
  createdAt: string;
}
