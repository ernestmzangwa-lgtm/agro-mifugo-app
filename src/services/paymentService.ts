import { db } from '../firebase';
import { collection, addDoc, doc, updateDoc, increment, getDoc } from 'firebase/firestore';
import { Transaction } from '../types';

export const paymentService = {
  // Selcom/M-Pesa Deposit via Server API
  deposit: async (userId: string, amount: number, phoneNumber: string) => {
    const response = await fetch('/api/payments/deposit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, amount, phoneNumber })
    });
    const result = await response.json();
    if (!result.success) throw new Error(result.error || 'Deposit failed');
    return result;
  },

  // Withdrawal via Server API
  withdraw: async (userId: string, amount: number, phoneNumber: string, currentBalance: number) => {
    if (amount > currentBalance) throw new Error('Salio halitoshi');

    const response = await fetch('/api/payments/withdraw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, amount, phoneNumber })
    });
    const result = await response.json();
    if (!result.success) throw new Error(result.error || 'Withdrawal failed');
    return result;
  },

  // Internal Payment via Server API (handles commissions)
  pay: async (buyerId: string, sellerId: string, amount: number, sourceType: string, description: string) => {
    const response = await fetch('/api/payments/pay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ buyerId, sellerId, amount, sourceType, description })
    });
    const result = await response.json();
    if (!result.success) throw new Error(result.error || 'Payment failed');
    return result;
  }
};
