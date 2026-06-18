// ============================================================
// PAYMENT SERVICE - MTN MoMo & Orange Money Integration
// ============================================================

import { database } from './firebaseConfig';
import { ref, push, update } from 'firebase/database';

// MTN API Configuration
const MTN_CONFIG = {
  BASE_URL: 'https://sandbox.momodeveloper.mtn.com/collection/v1_0', // Sandbox
  API_KEY: 'YOUR_MTN_API_KEY', // Get from MTN Developer Portal
  PRIMARY_KEY: 'YOUR_MTN_PRIMARY_KEY',
  CALLBACK_URL: 'https://yourapp.com/callback/mtn',
};

// Orange Money Configuration
const ORANGE_CONFIG = {
  BASE_URL: 'https://api.orange.com/orange-money-webpay/cm/v1', // Cameroon
  API_KEY: 'YOUR_ORANGE_API_KEY', // Get from Orange Developer Portal
  MERCHANT_ID: 'YOUR_MERCHANT_ID',
  CALLBACK_URL: 'https://yourapp.com/callback/orange',
};

// ============================================================
// CALCULATE COMMISSION SPLIT
// ============================================================
export const calculateCommission = (amount) => {
  const commission = amount * 0.08; 
  const salonAmount = amount * 0.92; 
  
  return {
    totalAmount: amount,
    snaptcutsCommission: Math.round(commission),
    salonAmount: Math.round(salonAmount),
  };
};

// ============================================================
// MTN MOMO PAYMENT INITIATION
// ============================================================
export const initiateMTNPayment = async ({
  phoneNumber,
  amount,
  bookingId,
  customerId,
  salonId,
}) => {
  try {
    // Calculate commission split
    const { snaptcutsCommission, salonAmount } = calculateCommission(amount);

    // Generate unique transaction ID
    const transactionId = `MTN_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Prepare payment request
    const paymentRequest = {
      amount: amount.toString(),
      currency: 'XAF', // Central African Franc (Cameroon)
      externalId: transactionId,
      payer: {
        partyIdType: 'MSISDN',
        partyId: formatPhoneNumber(phoneNumber), // e.g., +237XXXXXXXXX
      },
      payerMessage: `Booking at salon - ${bookingId}`,
      payeeNote: 'Salon Booking Payment',
    };

    // Call MTN API (in real scenario)
    console.log('Processing MTN Payment:', paymentRequest);

    // Save pending transaction to Firebase
    const paymentRef = ref(database, 'payments');
    const transactionData = {
      transactionId,
      bookingId,
      customerId,
      salonId,
      paymentMethod: 'MTN',
      totalAmount: amount,
      snaptcutsCommission,
      salonAmount,
      phoneNumber: formatPhoneNumber(phoneNumber),
      status: 'pending', // pending -> completed -> settled
      timestamp: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(), // 5 min timeout
    };

    await push(paymentRef, transactionData);

    return {
      success: true,
      transactionId,
      message: 'Payment initiated. Check your phone for MTN prompt.',
      amount,
    };
  } catch (error) {
    console.error('MTN Payment Error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// ============================================================
// ORANGE MONEY PAYMENT INITIATION
// ============================================================
export const initiateOrangePayment = async ({
  phoneNumber,
  amount,
  bookingId,
  customerId,
  salonId,
}) => {
  try {
    // Calculate commission split
    const { snaptcutsCommission, salonAmount } = calculateCommission(amount);

    // Generate unique transaction ID
    const transactionId = `ORANGE_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Prepare payment request
    const paymentRequest = {
      amount: amount.toString(),
      currency: 'XAF',
      transactionRef: transactionId,
      subscriber: formatPhoneNumber(phoneNumber),
      description: `Salon booking payment - ${bookingId}`,
    };

    console.log('Processing Orange Money Payment:', paymentRequest);

    // Save pending transaction to Firebase
    const paymentRef = ref(database, 'payments');
    const transactionData = {
      transactionId,
      bookingId,
      customerId,
      salonId,
      paymentMethod: 'Orange',
      totalAmount: amount,
      snaptcutsCommission,
      salonAmount,
      phoneNumber: formatPhoneNumber(phoneNumber),
      status: 'pending',
      timestamp: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    };

    await push(paymentRef, transactionData);

    return {
      success: true,
      transactionId,
      message: 'Payment initiated. Check your phone for Orange Money prompt.',
      amount,
    };
  } catch (error) {
    console.error('Orange Payment Error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// ============================================================
// CONFIRM PAYMENT (After customer enters PIN)
// ============================================================
export const confirmPayment = async (transactionId) => {
  try {
    // In real scenario, verify with payment provider
    // For now, simulate successful payment

    const paymentRef = ref(database, `payments/${transactionId}`);
    
    await update(paymentRef, {
      status: 'completed',
      completedAt: new Date().toISOString(),
    });

    // Automatically settle 92% to salon
    await settlePaymentToSalon(transactionId);

    return {
      success: true,
      message: 'Payment successful!',
    };
  } catch (error) {
    console.error('Payment Confirmation Error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// ============================================================
// SETTLE PAYMENT TO SALON (92% Distribution)
// ============================================================
export const settlePaymentToSalon = async (transactionId) => {
  try {
    const paymentRef = ref(database, `payments/${transactionId}`);
    
    await update(paymentRef, {
      settlementStatus: 'processing',
      settlementInitiatedAt: new Date().toISOString(),
    });

    // In real scenario, transfer to salon's bank account
    // For MVP, just mark as scheduled for manual settlement

    console.log(`Settlement scheduled: ${transactionId}`);

    return true;
  } catch (error) {
    console.error('Settlement Error:', error);
    return false;
  }
};

// ============================================================
// FORMAT PHONE NUMBER
// ============================================================
const formatPhoneNumber = (phone) => {
  // Remove all non-digit characters
  let cleaned = phone.replace(/\D/g, '');

  // If starts with 237 (Cameroon), keep it
  if (cleaned.startsWith('237')) {
    return `+${cleaned}`;
  }

  // Otherwise assume Cameroon and add prefix
  if (cleaned.length === 9) {
    return `+237${cleaned}`;
  }

  // Already has country code
  return `+${cleaned}`;
};

// ============================================================
// GET PAYMENT HISTORY
// ============================================================
export const getPaymentHistory = async (userId) => {
  try {
    const paymentsRef = ref(database, 'payments');
    // In real scenario, query by customerId
    // For now, return mock data
    return [];
  } catch (error) {
    console.error('Payment History Error:', error);
    return [];
  }
};

// ============================================================
// REFUND PAYMENT
// ============================================================
export const refundPayment = async (transactionId, reason) => {
  try {
    const paymentRef = ref(database, `payments/${transactionId}`);
    
    await update(paymentRef, {
      status: 'refunded',
      refundReason: reason,
      refundedAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: 'Refund processed successfully',
    };
  } catch (error) {
    console.error('Refund Error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};