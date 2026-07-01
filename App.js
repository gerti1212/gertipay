import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Platform,
  Switch,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Constants from 'expo-constants';

// --- SNACK COMPATIBLE IMPORTS ---
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import * as LocalAuthentication from 'expo-local-authentication';
import { CameraView, useCameraPermissions } from 'expo-camera';
import QRCode from 'react-native-qrcode-svg';

// --- HAPTICS LOGIC ---
const buzz = (kind = 'light') => {
  try {
    if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (kind === 'error') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    else if (kind === 'medium') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch (e) {
    console.debug('Haptics not supported on this device/simulator');
  }
};

// --- BIOMETRIC AUTH (Face ID / Fingerprint) ---
// Returns { success } so callers can gate sensitive actions. On devices/web
// without enrolled biometrics it resolves to a demo pass so the app stays usable.
const authenticate = async (reason = 'Confirm your identity') => {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hasHardware || !enrolled) return { success: true, demo: true };
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: reason,
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
    });
    return res;
  } catch (e) {
    console.debug('Biometric auth unavailable on this device', e);
    return { success: true, demo: true };
  }
};

const STORAGE_KEY = 'gertipay_state_v3';
const { width: SCREEN_W } = Dimensions.get('window');

// --- TRANSLATIONS ---
const TRANSLATIONS = {
  en: {
    greeting: 'Hello',
    totalBalance: 'Total Balance',
    netWorth: 'Net worth incl. crypto',
    send: 'Send',
    receive: 'Receive',
    swap: 'Swap',
    topUp: 'Top Up',
    market: 'Live Market',
    portfolio: 'My Portfolio',
    transactions: 'Transactions',
    settings: 'Settings',
    myCard: 'My Card',
    analytics: 'Analytics',
    darkMode: 'Dark Mode',
    language: 'Language',
    logOut: 'Log Out',
    scanTitle: 'Scan QR Code',
    myCode: 'My Code',
    scan: 'Scan',
    receipt: 'Transaction Receipt',
    status: 'Status',
    completed: 'Completed',
    transId: 'Transaction ID',
    close: 'Close',
    editProfile: 'Edit Profile',
    currency: 'Currency',
    noTrans: 'No transactions yet.',
    insufficient: 'Insufficient funds',
    insufficientCrypto: 'Not enough crypto to sell',
    sentTo: 'Sent to',
    receivedFrom: 'Received from',
    swapped: 'Swapped for',
    bought: 'Bought',
    sold: 'Sold',
    topUpSource: 'Top Up from Bank',
    search: 'Search transactions',
    all: 'All',
    income: 'Income',
    expense: 'Expense',
    buy: 'Buy',
    sell: 'Sell',
    available: 'Available',
    youGet: 'You get',
    youPay: 'You pay',
    spendingByCategory: 'Spending by Category',
    weeklyActivity: 'Weekly Spending',
    totalIncome: 'Income',
    totalExpense: 'Spending',
    noData: 'No data yet — make a transaction to see insights.',
    notifications: 'Notifications',
    noNotifications: 'No notifications.',
    resetData: 'Reset Demo Data',
    resetConfirm: 'This will erase your balance and all transactions. Continue?',
    confirm: 'Confirm',
    cancel: 'Cancel',
    logoutConfirm: 'Are you sure you want to log out?',
    category: 'Category',
    save: 'Save',
    amount: 'Amount',
    name: 'Name',
    catTransfer: 'Transfer',
    catShopping: 'Shopping',
    catFood: 'Food & Drink',
    catBills: 'Bills',
    catIncome: 'Income',
    catTopup: 'Top Up',
    catCrypto: 'Crypto',
    priceUp: 'is up today',
    priceDown: 'is down today',
    freezeCard: 'Freeze Card',
    showDetails: 'Show Details',
    copyNumber: 'Copy Number',
    copied: 'Card number copied!',
    cvv: 'CVV',
    cardFrozenAlert: 'Your card is frozen. Unfreeze it in the My Card tab to perform this action.',
    // Biometric auth
    unlockBio: 'Unlock with Biometrics',
    biometricReason: 'Confirm your identity',
    appLock: 'Require Face ID / PIN for card',
    frozenBanner: 'Card frozen — payments are blocked',
    bioFailed: 'Authentication failed',
    // Savings goals
    savingsGoals: 'Savings Goals',
    manageGoals: 'Manage',
    noGoals: 'No savings goals yet. Tap Manage to create one.',
    createGoal: 'Create Goal',
    goalName: 'Goal name (e.g. New Phone)',
    target: 'Target amount',
    addFunds: 'Add',
    withdraw: 'Withdraw',
    saved: 'Saved',
    goalReached: 'Goal reached!',
    deleteGoal: 'Delete',
    movedToGoal: 'Saved to',
    movedFromGoal: 'Withdrew from',
    goalAmount: 'Amount',
    // CSV export
    exportCsv: 'Export Transactions (CSV)',
    exported: 'Transactions copied as CSV to clipboard!',
    nothingExport: 'No transactions to export.',
    // Budgets
    budgets: 'Budgets',
    setBudget: 'Set Budget',
    monthlyLimit: 'Monthly limit',
    spent: 'Spent',
    noBudgets: 'No budgets set yet. Tap to add one.',
    budgetLeft: 'left',
    budgetOver: 'over budget',
    selectCategory: 'Select category',
    removeBudget: 'Remove',
    // Card controls + PIN
    cardControls: 'Card Controls',
    onlinePayments: 'Online Payments',
    contactless: 'Contactless',
    dailyLimit: 'Daily Limit',
    setLimit: 'Set',
    noLimit: 'No limit',
    pinCode: 'PIN Code',
    setPin: 'Set PIN',
    changePin: 'Change PIN',
    removePin: 'Remove PIN',
    enterPin: 'Enter your PIN',
    createPin: 'Create a 4-digit PIN',
    confirmPin: 'Confirm PIN',
    pinMismatch: 'PINs do not match',
    pinSet: 'PIN updated',
    pinWrong: 'Wrong PIN',
    usePin: 'Use PIN',
    onlineBlocked: 'Online payments are turned off for this card.',
    limitReached: 'Daily spending limit reached.',
    // Recurring payments
    recurring: 'Recurring Payments',
    addRecurring: 'Add Subscription',
    noRecurring: 'No recurring payments yet.',
    nextDue: 'Next',
    everyMonth: 'Monthly',
    merchant: 'Name (e.g. Netflix)',
    pause: 'Pause',
    resume: 'Resume',
    // QR scanner
    requestCam: 'Camera access is needed to scan QR codes.',
    grantCam: 'Grant Camera Access',
    scanHint: 'Point at a GertiPay QR code',
    payTo: 'Pay to',
  },
  sq: {
    greeting: 'Përshëndetje',
    totalBalance: 'Balanca Totale',
    netWorth: 'Pasuria neto me kripto',
    send: 'Dërgo',
    receive: 'Merr',
    swap: 'Këmbe',
    topUp: 'Mbush',
    market: 'Tregu Live',
    portfolio: 'Portofoli Im',
    transactions: 'Transaksionet',
    settings: 'Cilësimet',
    myCard: 'Karta Ime',
    analytics: 'Analitika',
    darkMode: 'Modaliteti i Errët',
    language: 'Gjuha',
    logOut: 'Dil',
    scanTitle: 'Skano QR',
    myCode: 'Kodi Im',
    scan: 'Skano',
    receipt: 'Fatura',
    status: 'Statusi',
    completed: 'Përfunduar',
    transId: 'ID e Transaksionit',
    close: 'Mbyll',
    editProfile: 'Ndrysho Profilin',
    currency: 'Monedha',
    noTrans: 'Asnjë transaksion akoma.',
    insufficient: 'Fonde të pamjaftueshme',
    insufficientCrypto: 'Nuk ke mjaftueshëm kripto për të shitur',
    sentTo: 'Dërguar te',
    receivedFrom: 'Marrë nga',
    swapped: 'Këmbyer për',
    bought: 'Bleve',
    sold: 'Shite',
    topUpSource: 'Mbushje nga Banka',
    search: 'Kërko transaksione',
    all: 'Të gjitha',
    income: 'Hyrje',
    expense: 'Dalje',
    buy: 'Bli',
    sell: 'Shit',
    available: 'Në dispozicion',
    youGet: 'Ti merr',
    youPay: 'Ti paguan',
    spendingByCategory: 'Shpenzimet sipas Kategorisë',
    weeklyActivity: 'Shpenzimet Javore',
    totalIncome: 'Hyrje',
    totalExpense: 'Shpenzime',
    noData: 'Ende pa të dhëna — bëj një transaksion për të parë analizat.',
    notifications: 'Njoftimet',
    noNotifications: 'Asnjë njoftim.',
    resetData: 'Rivendos të Dhënat',
    resetConfirm: 'Kjo do të fshijë balancën dhe të gjitha transaksionet. Vazhdo?',
    confirm: 'Konfirmo',
    cancel: 'Anulo',
    logoutConfirm: 'Je i sigurt që do të dalësh?',
    category: 'Kategoria',
    save: 'Ruaj',
    amount: 'Shuma',
    name: 'Emri',
    catTransfer: 'Transfertë',
    catShopping: 'Blerje',
    catFood: 'Ushqim & Pije',
    catBills: 'Faturat',
    catIncome: 'Hyrje',
    catTopup: 'Mbushje',
    catCrypto: 'Kripto',
    priceUp: 'është rritur sot',
    priceDown: 'ka rënë sot',
    freezeCard: 'Ngri Kartën',
    showDetails: 'Trego Detajet',
    copyNumber: 'Kopjo Numrin',
    copied: 'Numri u kopjua!',
    cvv: 'CVV',
    cardFrozenAlert: 'Karta juaj është e ngrirë. Shkrijeni te skeda Karta Ime për të kryer këtë veprim.',
    // Biometric auth
    unlockBio: 'Hap me Biometri',
    biometricReason: 'Konfirmo identitetin tënd',
    appLock: 'Kërko Face ID / PIN për kartën',
    frozenBanner: 'Karta e ngrirë — pagesat janë të bllokuara',
    bioFailed: 'Vërtetimi dështoi',
    // Savings goals
    savingsGoals: 'Qëllimet e Kursimit',
    manageGoals: 'Menaxho',
    noGoals: 'Asnjë qëllim kursimi akoma. Shtyp Menaxho për të krijuar një.',
    createGoal: 'Krijo Qëllim',
    goalName: 'Emri i qëllimit (p.sh. Telefon i Ri)',
    target: 'Shuma e objektivit',
    addFunds: 'Shto',
    withdraw: 'Tërhiq',
    saved: 'Kursyer',
    goalReached: 'Qëllimi u arrit!',
    deleteGoal: 'Fshi',
    movedToGoal: 'Kursyer te',
    movedFromGoal: 'Tërhequr nga',
    goalAmount: 'Shuma',
    // CSV export
    exportCsv: 'Eksporto Transaksionet (CSV)',
    exported: 'Transaksionet u kopjuan si CSV!',
    nothingExport: 'Asnjë transaksion për të eksportuar.',
    // Budgets
    budgets: 'Buxhetet',
    setBudget: 'Cakto Buxhet',
    monthlyLimit: 'Limiti mujor',
    spent: 'Shpenzuar',
    noBudgets: 'Asnjë buxhet i caktuar. Shtyp për të shtuar.',
    budgetLeft: 'mbetur',
    budgetOver: 'mbi buxhet',
    selectCategory: 'Zgjidh kategorinë',
    removeBudget: 'Hiq',
    // Card controls + PIN
    cardControls: 'Kontrollet e Kartës',
    onlinePayments: 'Pagesat Online',
    contactless: 'Pa kontakt',
    dailyLimit: 'Limiti Ditor',
    setLimit: 'Cakto',
    noLimit: 'Pa limit',
    pinCode: 'Kodi PIN',
    setPin: 'Cakto PIN',
    changePin: 'Ndrysho PIN',
    removePin: 'Hiq PIN',
    enterPin: 'Shkruaj PIN-in tënd',
    createPin: 'Krijo një PIN 4-shifror',
    confirmPin: 'Konfirmo PIN',
    pinMismatch: 'PIN-et nuk përputhen',
    pinSet: 'PIN-i u përditësua',
    pinWrong: 'PIN i gabuar',
    usePin: 'Përdor PIN',
    onlineBlocked: 'Pagesat online janë çaktivizuar për këtë kartë.',
    limitReached: 'Limiti ditor i shpenzimeve u arrit.',
    // Recurring payments
    recurring: 'Pagesat e Përsëritura',
    addRecurring: 'Shto Abonim',
    noRecurring: 'Asnjë pagesë e përsëritur akoma.',
    nextDue: 'Tjetra',
    everyMonth: 'Mujore',
    merchant: 'Emri (p.sh. Netflix)',
    pause: 'Ndalo',
    resume: 'Vazhdo',
    // QR scanner
    requestCam: 'Nevojitet qasja te kamera për të skanuar kode QR.',
    grantCam: 'Lejo Qasjen te Kamera',
    scanHint: 'Drejtoje te një kod QR i GertiPay',
    payTo: 'Paguaj te',
  },
};

const RATES = { '€': 1, '$': 1.10, 'L': 104 };
const INITIAL_CRYPTO_PRICES = { BTC: 43210.5, ETH: 2890.1 };

const CATEGORIES = {
  transfer: { tkey: 'catTransfer', icon: 'swap-horizontal', color: '#6C63FF' },
  shopping: { tkey: 'catShopping', icon: 'bag-handle', color: '#FF6B81' },
  food: { tkey: 'catFood', icon: 'fast-food', color: '#FFA502' },
  bills: { tkey: 'catBills', icon: 'receipt-outline', color: '#54a0ff' },
  income: { tkey: 'catIncome', icon: 'arrow-down-circle', color: '#2ED573' },
  topup: { tkey: 'catTopup', icon: 'wallet', color: '#5352ED' },
  crypto: { tkey: 'catCrypto', icon: 'logo-bitcoin', color: '#f7931a' },
};

const genId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmt = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function App() {
  // --- STATE ---
  const [screen, setScreen] = useState('Login');
  const [user, setUser] = useState({ name: 'Gert Miftari', email: 'gert.miftari@gertipay.com' });
  const [balanceBase, setBalanceBase] = useState(0.0);
  const [currency, setCurrency] = useState('€');
  const [transactions, setTransactions] = useState([]);
  const [cryptoBalances, setCryptoBalances] = useState({ BTC: 0, ETH: 0 });

  // Settings & Card
  const [isDark, setIsDark] = useState(true);
  const [lang, setLang] = useState('en');
  const [showBalance, setShowBalance] = useState(true);
  const [isCardFrozen, setIsCardFrozen] = useState(false);
  const [appLock, setAppLock] = useState(false);

  // Savings goals (amounts stored in EUR base, like balanceBase)
  const [goals, setGoals] = useState([]);

  // Budgets: { [category]: monthlyLimitBase } in EUR base
  const [budgets, setBudgets] = useState({});

  // Card controls + PIN
  const [cardControls, setCardControls] = useState({ online: true, contactless: true, dailyLimitBase: 0 });
  const [pin, setPin] = useState(null);

  // Recurring payments / subscriptions (amounts in EUR base)
  const [recurring, setRecurring] = useState([]);

  // Notifications "unread" tracking
  const [notifSeenAt, setNotifSeenAt] = useState(0);

  // Live market
  const [prices, setPrices] = useState(INITIAL_CRYPTO_PRICES);
  const baseline = useRef(INITIAL_CRYPTO_PRICES);
  const [refreshing, setRefreshing] = useState(false);

  // UI State
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState('Home');
  const [sendModalVisible, setSendModalVisible] = useState(false);
  const [requestModalVisible, setRequestModalVisible] = useState(false);
  const [topUpModalVisible, setTopUpModalVisible] = useState(false);
  const [swapModalVisible, setSwapModalVisible] = useState(false);
  const [scanModalVisible, setScanModalVisible] = useState(false);
  const [receiptModalVisible, setReceiptModalVisible] = useState(false);
  const [selectedTx, setSelectedTx] = useState(null);
  const [editProfileVisible, setEditProfileVisible] = useState(false);
  const [notifVisible, setNotifVisible] = useState(false);
  const [goalsModalVisible, setGoalsModalVisible] = useState(false);
  const [budgetModalVisible, setBudgetModalVisible] = useState(false);
  const [recurringModalVisible, setRecurringModalVisible] = useState(false);
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [scanPrefill, setScanPrefill] = useState('');

  const t = useCallback((key) => TRANSLATIONS[lang][key] || key, [lang]);

  // --- PERSISTENCE ---
  useEffect(() => {
    (async () => {
      try {
        if (AsyncStorage) {
          const raw = await AsyncStorage.getItem(STORAGE_KEY);
          if (raw) {
            const s = JSON.parse(raw);
            if (typeof s.balanceBase === 'number') setBalanceBase(s.balanceBase);
            if (s.currency) setCurrency(s.currency);
            if (Array.isArray(s.transactions)) setTransactions(s.transactions);
            if (s.cryptoBalances) setCryptoBalances(s.cryptoBalances);
            if (typeof s.isDark === 'boolean') setIsDark(s.isDark);
            if (typeof s.isCardFrozen === 'boolean') setIsCardFrozen(s.isCardFrozen);
            if (typeof s.appLock === 'boolean') setAppLock(s.appLock);
            if (Array.isArray(s.goals)) setGoals(s.goals);
            if (s.budgets && typeof s.budgets === 'object') setBudgets(s.budgets);
            if (s.cardControls && typeof s.cardControls === 'object') setCardControls((c) => ({ ...c, ...s.cardControls }));
            if (typeof s.pin === 'string') setPin(s.pin);
            if (Array.isArray(s.recurring)) setRecurring(s.recurring);
            if (typeof s.notifSeenAt === 'number') setNotifSeenAt(s.notifSeenAt);
            if (s.lang) setLang(s.lang);
            if (s.user) setUser(s.user);
          }
        }
      } catch (e) {
        console.warn('GertiPay: load failed', e);
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!hydrated || !AsyncStorage) return;
    const blob = JSON.stringify({
      balanceBase, currency, transactions, cryptoBalances, isDark, lang, user, isCardFrozen,
      appLock, goals, notifSeenAt, budgets, cardControls, pin, recurring,
    });
    AsyncStorage.setItem(STORAGE_KEY, blob).catch(() => {});
  }, [hydrated, balanceBase, currency, transactions, cryptoBalances, isDark, lang, user, isCardFrozen, appLock, goals, notifSeenAt, budgets, cardControls, pin, recurring]);

  // --- LIVE PRICE SIMULATION ---
  useEffect(() => {
    const id = setInterval(() => {
      setPrices((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((k) => {
          const drift = (Math.random() - 0.49) * 0.006;
          next[k] = Math.max(1, +(prev[k] * (1 + drift)).toFixed(2));
        });
        return next;
      });
    }, 3000);
    return () => clearInterval(id);
  }, []);

  const priceChange = useMemo(() => {
    const out = {};
    Object.keys(prices).forEach((k) => {
      const b = baseline.current[k] || prices[k];
      out[k] = ((prices[k] - b) / b) * 100;
    });
    return out;
  }, [prices]);

  // Theme Colors
  const colors = {
    bg: isDark ? '#0F0F1A' : '#F2F6FF',
    cardBg: isDark ? '#1E1E2C' : '#FFFFFF',
    text: isDark ? '#FFFFFF' : '#1e272e',
    subText: isDark ? '#a4b0be' : '#57606f',
    inputBg: isDark ? '#2f3542' : '#dfe4ea',
    borderColor: isDark ? '#2f3542' : '#dcdde1',
    navBg: isDark ? '#1E1E2C' : '#FFFFFF',
  };

  // --- LOGIC ---
  const getDisplayAmount = (amountInEur) => amountInEur * RATES[currency];
  const convertToEuro = (amount) => parseFloat(amount) / RATES[currency];

  const cryptoValueBase = useMemo(
    () => Object.keys(cryptoBalances).reduce((s, k) => s + cryptoBalances[k] * (prices[k] || 0), 0),
    [cryptoBalances, prices]
  );
  const netWorthBase = balanceBase + cryptoValueBase;

  const addTransaction = (title, displayAmount, type, curr, category) => {
    setTransactions((prev) => [
      {
        id: genId(),
        title,
        date: new Date().toLocaleString(),
        timestamp: Date.now(),
        displayAmount,
        amountBase: displayAmount / RATES[curr],
        currencySnapshot: curr,
        category: category || (displayAmount > 0 ? 'income' : 'transfer'),
        type,
      },
      ...prev,
    ]);
  };

  // Sum of today's spending in EUR base (used for the daily card limit)
  const spentTodayBase = () => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return transactions
      .filter((tx) => tx.amountBase < 0 && (tx.timestamp || 0) >= start.getTime())
      .reduce((s, tx) => s + Math.abs(tx.amountBase), 0);
  };

  const handleSendMoney = (amount, recipient, category) => {
    if (isCardFrozen) {
      buzz('error');
      return Alert.alert('Action Blocked', t('cardFrozenAlert'));
    }
    if (!cardControls.online) {
      buzz('error');
      return Alert.alert('Action Blocked', t('onlineBlocked'));
    }
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) return Alert.alert('Error', 'Invalid amount');
    if (val > getDisplayAmount(balanceBase)) {
      buzz('error');
      return Alert.alert('Error', t('insufficient'));
    }
    const valBase = convertToEuro(val);
    if (cardControls.dailyLimitBase > 0 && spentTodayBase() + valBase > cardControls.dailyLimitBase) {
      buzz('error');
      return Alert.alert('Action Blocked', t('limitReached'));
    }
    setBalanceBase((b) => b - valBase);
    addTransaction(`${t('sentTo')} ${recipient || '—'}`, -val, 'expense', currency, category);
    buzz('success');
    setSendModalVisible(false);
  };

  const handleRequestMoney = (amount, senderName) => {
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) return Alert.alert('Error', 'Invalid amount');
    setBalanceBase((b) => b + convertToEuro(val));
    addTransaction(`${t('receivedFrom')} ${senderName || '—'}`, val, 'income', currency, 'income');
    buzz('success');
    setRequestModalVisible(false);
  };

  const handleTopUp = (amount) => {
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) return Alert.alert('Error', 'Invalid amount');
    setBalanceBase((b) => b + convertToEuro(val));
    addTransaction(t('topUpSource'), val, 'income', currency, 'topup');
    buzz('success');
    setTopUpModalVisible(false);
  };

  const handleSwap = (amount, asset, direction) => {
    if (isCardFrozen) {
      buzz('error');
      return Alert.alert('Action Blocked', t('cardFrozenAlert'));
    }
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) return Alert.alert('Error', 'Invalid amount');

    if (direction === 'buy') {
      const fiatBase = convertToEuro(val);
      if (fiatBase > balanceBase) {
        buzz('error');
        return Alert.alert('Error', t('insufficient'));
      }
      const cryptoAmt = fiatBase / prices[asset];
      setBalanceBase((b) => b - fiatBase);
      setCryptoBalances((c) => ({ ...c, [asset]: c[asset] + cryptoAmt }));
      addTransaction(`${t('bought')} ${asset}`, -val, 'expense', currency, 'crypto');
    } else {
      if (val > cryptoBalances[asset]) {
        buzz('error');
        return Alert.alert('Error', t('insufficientCrypto'));
      }
      const fiatBaseGained = val * prices[asset];
      const displayGained = fiatBaseGained * RATES[currency];
      setBalanceBase((b) => b + fiatBaseGained);
      setCryptoBalances((c) => ({ ...c, [asset]: c[asset] - val }));
      addTransaction(`${t('sold')} ${asset}`, displayGained, 'income', currency, 'crypto');
    }
    buzz('success');
    setSwapModalVisible(false);
  };

  const openReceipt = (tx) => {
    setSelectedTx(tx);
    setReceiptModalVisible(true);
  };

  // Handle a scanned QR code → prefill the Send sheet with the payee
  const handleScanResult = (data) => {
    let payee = String(data || '').trim();
    // Supports a simple "gertipay:Name" payload, otherwise uses the raw text
    if (payee.toLowerCase().startsWith('gertipay:')) payee = payee.slice(9);
    payee = payee.split('?')[0] || 'GertiPay user';
    setScanModalVisible(false);
    setScanPrefill(payee);
    buzz('success');
    setSendModalVisible(true);
  };

  // --- SAVINGS GOALS ---
  const createGoal = (name, target) => {
    const tgt = parseFloat(target);
    if (!name.trim() || isNaN(tgt) || tgt <= 0) {
      buzz('error');
      return Alert.alert('Error', 'Invalid amount');
    }
    // target is entered in the active currency → store in EUR base
    setGoals((g) => [{ id: genId(), name: name.trim(), target: convertToEuro(tgt), saved: 0 }, ...g]);
    buzz('success');
  };

  const deleteGoal = (id) => {
    const goal = goals.find((g) => g.id === id);
    if (goal && goal.saved > 0) setBalanceBase((b) => b + goal.saved); // refund saved money
    setGoals((g) => g.filter((x) => x.id !== id));
    buzz('medium');
  };

  // direction: 'add' moves balance -> goal, 'withdraw' moves goal -> balance
  const contributeGoal = (id, displayAmount, direction = 'add') => {
    if (isCardFrozen) {
      buzz('error');
      return Alert.alert('Action Blocked', t('cardFrozenAlert'));
    }
    const val = parseFloat(displayAmount);
    if (isNaN(val) || val <= 0) return Alert.alert('Error', 'Invalid amount');
    const goal = goals.find((g) => g.id === id);
    if (!goal) return;
    let base = convertToEuro(val);

    if (direction === 'add') {
      if (base > balanceBase) {
        buzz('error');
        return Alert.alert('Error', t('insufficient'));
      }
      setBalanceBase((b) => b - base);
      setGoals((gs) => gs.map((g) => (g.id === id ? { ...g, saved: g.saved + base } : g)));
      addTransaction(`${t('movedToGoal')} ${goal.name}`, -val, 'expense', currency, 'topup');
    } else {
      if (base > goal.saved) base = goal.saved; // never withdraw more than saved
      const displayBack = base * RATES[currency];
      setBalanceBase((b) => b + base);
      setGoals((gs) => gs.map((g) => (g.id === id ? { ...g, saved: Math.max(0, g.saved - base) } : g)));
      addTransaction(`${t('movedFromGoal')} ${goal.name}`, displayBack, 'income', currency, 'income');
    }
    buzz('success');
  };

  // --- CSV EXPORT ---
  const exportCsv = async () => {
    if (transactions.length === 0) return Alert.alert('GertiPay', t('nothingExport'));
    const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
    const header = 'Date,Title,Category,Amount,Currency';
    const rows = transactions.map((tx) =>
      [esc(tx.date), esc(tx.title), esc(tx.category), tx.displayAmount.toFixed(2), esc(tx.currencySnapshot)].join(',')
    );
    await Clipboard.setStringAsync([header, ...rows].join('\n'));
    buzz('success');
    Alert.alert('GertiPay', t('exported'));
  };

  // --- BUDGETS (limits stored in EUR base) ---
  const setBudget = (category, displayLimit) => {
    const lim = parseFloat(displayLimit);
    if (isNaN(lim) || lim <= 0) {
      buzz('error');
      return Alert.alert('Error', 'Invalid amount');
    }
    setBudgets((b) => ({ ...b, [category]: convertToEuro(lim) }));
    buzz('success');
  };

  const removeBudget = (category) => {
    setBudgets((b) => {
      const next = { ...b };
      delete next[category];
      return next;
    });
    buzz('medium');
  };

  // --- RECURRING PAYMENTS ---
  const addRecurring = (name, displayAmount, category) => {
    const val = parseFloat(displayAmount);
    if (!name.trim() || isNaN(val) || val <= 0) {
      buzz('error');
      return Alert.alert('Error', 'Invalid amount');
    }
    setRecurring((r) => [
      {
        id: genId(),
        name: name.trim(),
        amountBase: convertToEuro(val),
        category: category || 'bills',
        active: true,
        nextDue: Date.now() + 30 * 86400000, // first charge ~30 days out
      },
      ...r,
    ]);
    buzz('success');
  };

  const toggleRecurring = (id) => {
    setRecurring((r) => r.map((x) => (x.id === id ? { ...x, active: !x.active } : x)));
    buzz('light');
  };

  const deleteRecurring = (id) => {
    setRecurring((r) => r.filter((x) => x.id !== id));
    buzz('medium');
  };

  // Auto-charge subscriptions that fell due while the app was closed (runs once after load)
  useEffect(() => {
    if (!hydrated) return;
    const now = Date.now();
    const period = 30 * 86400000;
    let running = balanceBase;
    let anyDue = false;
    const newTx = [];
    const updated = recurring.map((r) => {
      if (!r.active || r.nextDue > now) return r;
      anyDue = true;
      let due = r.nextDue;
      while (due <= now) {
        if (running >= r.amountBase) {
          running -= r.amountBase;
          newTx.unshift({
            id: genId(),
            title: r.name,
            date: new Date(due).toLocaleString(),
            timestamp: due,
            displayAmount: -(r.amountBase * RATES[currency]),
            amountBase: -r.amountBase,
            currencySnapshot: currency,
            category: r.category || 'bills',
            type: 'expense',
          });
        }
        due += period;
      }
      return { ...r, nextDue: due };
    });
    if (anyDue) {
      if (newTx.length) {
        setBalanceBase(running);
        setTransactions((prev) => [...newTx, ...prev]);
        buzz('medium');
      }
      setRecurring(updated);
    }
  }, [hydrated]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- PIN ---
  const savePin = (code) => { setPin(code); buzz('success'); };
  const clearPin = () => { setPin(null); buzz('medium'); };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    buzz('light');
    setPrices((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        next[k] = Math.max(1, +(prev[k] * (1 + (Math.random() - 0.5) * 0.02)).toFixed(2));
      });
      return next;
    });
    setTimeout(() => setRefreshing(false), 800);
  }, []);

  const confirmLogout = () => {
    Alert.alert('GertiPay', t('logoutConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('logOut'), style: 'destructive', onPress: () => setScreen('Login') },
    ]);
  };

  const confirmReset = () => {
    Alert.alert('GertiPay', t('resetConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('confirm'),
        style: 'destructive',
        onPress: () => {
          setBalanceBase(0);
          setTransactions([]);
          setCryptoBalances({ BTC: 0, ETH: 0 });
          setIsCardFrozen(false);
          setGoals([]);
          setBudgets({});
          setRecurring([]);
          setCardControls({ online: true, contactless: true, dailyLimitBase: 0 });
          setPin(null);
          setNotifSeenAt(0);
          if (AsyncStorage) AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
          buzz('medium');
        },
      },
    ]);
  };

  // --- RENDER ---
  if (screen === 'Login')
    return (
      <LoginScreen
        onLogin={() => {
          buzz('success');
          setScreen('App');
        }}
        colors={colors}
        isDark={isDark}
        pin={pin}
        t={t}
      />
    );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View style={styles.contentContainer}>
        {activeTab === 'Home' && (
          <HomeView
            user={user}
            balance={getDisplayAmount(balanceBase)}
            netWorth={getDisplayAmount(netWorthBase)}
            hasCrypto={cryptoValueBase > 0}
            currency={currency}
            transactions={transactions}
            colors={colors}
            cryptoBalances={cryptoBalances}
            prices={prices}
            priceChange={priceChange}
            showBalance={showBalance}
            toggleShowBalance={() => setShowBalance((s) => !s)}
            refreshing={refreshing}
            onRefresh={onRefresh}
            t={t}
            goals={goals}
            isFrozen={isCardFrozen}
            unreadCount={transactions.filter((tx) => (tx.timestamp || 0) > notifSeenAt).length}
            onSend={() => setSendModalVisible(true)}
            onRequest={() => setRequestModalVisible(true)}
            onTopUp={() => setTopUpModalVisible(true)}
            onSwap={() => setSwapModalVisible(true)}
            onTxPress={openReceipt}
            onManageGoals={() => setGoalsModalVisible(true)}
            onBell={() => { setNotifSeenAt(Date.now()); setNotifVisible(true); }}
          />
        )}
        {activeTab === 'Stats' && (
          <StatsView
            transactions={transactions}
            currency={currency}
            colors={colors}
            t={t}
            budgets={budgets}
            onManageBudgets={() => setBudgetModalVisible(true)}
          />
        )}
        {activeTab === 'Card' && (
          <CardView
            user={user}
            colors={colors}
            t={t}
            currency={currency}
            isFrozen={isCardFrozen}
            toggleFreeze={() => setIsCardFrozen(!isCardFrozen)}
            appLock={appLock}
            cardControls={cardControls}
            setCardControls={setCardControls}
            pin={pin}
            onManagePin={() => setPinModalVisible(true)}
          />
        )}
        {activeTab === 'Settings' && (
          <SettingsView
            user={user}
            onEdit={() => setEditProfileVisible(true)}
            onLogout={confirmLogout}
            onReset={confirmReset}
            currency={currency}
            toggleCurrency={() =>
              setCurrency((curr) => (curr === '€' ? '$' : curr === '$' ? 'L' : '€'))
            }
            isDark={isDark}
            setIsDark={setIsDark}
            lang={lang}
            setLang={setLang}
            appLock={appLock}
            setAppLock={setAppLock}
            onExport={exportCsv}
            onRecurring={() => setRecurringModalVisible(true)}
            colors={colors}
            t={t}
          />
        )}
      </View>

      {/* Navigation */}
      <View style={[styles.bottomNav, { backgroundColor: colors.navBg, shadowColor: isDark ? '#000' : '#ccc' }]}>
        <NavIcon name="home" active={activeTab === 'Home'} onPress={() => setActiveTab('Home')} colors={colors} />
        <NavIcon name="pie-chart" active={activeTab === 'Stats'} onPress={() => setActiveTab('Stats')} colors={colors} />
        <TouchableOpacity style={styles.fab} onPress={() => { buzz('light'); setScanModalVisible(true); }}>
          <Ionicons name="scan" size={28} color="#FFF" />
        </TouchableOpacity>
        <NavIcon name="card" active={activeTab === 'Card'} onPress={() => setActiveTab('Card')} colors={colors} />
        <NavIcon name="settings" active={activeTab === 'Settings'} onPress={() => setActiveTab('Settings')} colors={colors} />
      </View>

      {/* Modals */}
      <TransactionModal visible={sendModalVisible} type="Send" currency={currency} colors={colors} prefillName={scanPrefill} onClose={() => { setSendModalVisible(false); setScanPrefill(''); }} onSubmit={handleSendMoney} t={t} />
      <TransactionModal visible={requestModalVisible} type="Request" currency={currency} colors={colors} onClose={() => setRequestModalVisible(false)} onSubmit={handleRequestMoney} t={t} />
      <TopUpModal visible={topUpModalVisible} currency={currency} colors={colors} onClose={() => setTopUpModalVisible(false)} onSubmit={handleTopUp} t={t} />
      <SwapModal visible={swapModalVisible} currency={currency} colors={colors} prices={prices} cryptoBalances={cryptoBalances} onClose={() => setSwapModalVisible(false)} onSubmit={handleSwap} t={t} />
      <ScannerModal visible={scanModalVisible} onClose={() => setScanModalVisible(false)} onScan={handleScanResult} user={user} colors={colors} t={t} />
      <ReceiptModal visible={receiptModalVisible} tx={selectedTx} onClose={() => setReceiptModalVisible(false)} colors={colors} t={t} />
      <NotificationsModal visible={notifVisible} transactions={transactions} priceChange={priceChange} onClose={() => setNotifVisible(false)} colors={colors} t={t} />
      <GoalsModal visible={goalsModalVisible} goals={goals} currency={currency} colors={colors} onClose={() => setGoalsModalVisible(false)} onCreate={createGoal} onContribute={contributeGoal} onDelete={deleteGoal} t={t} />
      <BudgetModal visible={budgetModalVisible} budgets={budgets} transactions={transactions} currency={currency} colors={colors} onClose={() => setBudgetModalVisible(false)} onSet={setBudget} onRemove={removeBudget} t={t} />
      <RecurringModal visible={recurringModalVisible} recurring={recurring} currency={currency} colors={colors} onClose={() => setRecurringModalVisible(false)} onAdd={addRecurring} onToggle={toggleRecurring} onDelete={deleteRecurring} t={t} />
      <PinModal visible={pinModalVisible} currentPin={pin} colors={colors} onClose={() => setPinModalVisible(false)} onSet={savePin} onRemove={clearPin} t={t} />
      <EditProfileModal visible={editProfileVisible} currentUser={user} colors={colors} onClose={() => setEditProfileVisible(false)} onSave={(n, e) => { setUser({ name: n, email: e }); setEditProfileVisible(false); buzz('success'); }} t={t} />
    </SafeAreaView>
  );
}

// ----------------------
// SCREENS
// ----------------------

const LoginScreen = ({ onLogin, colors, t, pin }) => {
  const [pinVisible, setPinVisible] = useState(false);

  const handleBiometric = async () => {
    buzz('light');
    const res = await authenticate(t('biometricReason'));
    if (res.success) {
      onLogin();
    } else {
      buzz('error');
      Alert.alert('GertiPay', t('bioFailed'));
    }
  };

  return (
    <View style={[styles.loginContainer, { backgroundColor: colors.bg }]}>
      <MaterialCommunityIcons name="integrated-circuit-chip" size={80} color="#6C63FF" style={{ marginBottom: 20 }} />
      <Text style={[styles.loginBrand, { color: colors.text }]}>GertiPay</Text>
      <Text style={styles.loginSub}>The Future of Payments</Text>

      <TouchableOpacity style={styles.loginBtn} onPress={handleBiometric}>
        <Ionicons name="finger-print" size={22} color="#FFF" style={{ marginRight: 8 }} />
        <Text style={styles.loginBtnText}>{t('unlockBio')}</Text>
      </TouchableOpacity>

      {pin ? (
        <TouchableOpacity style={styles.loginSecondaryBtn} onPress={() => setPinVisible(true)}>
          <Ionicons name="keypad-outline" size={20} color="#6C63FF" style={{ marginRight: 8 }} />
          <Text style={styles.loginSecondaryText}>{t('usePin')}</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity style={styles.loginSecondaryBtn} onPress={onLogin}>
          <Ionicons name="log-in-outline" size={20} color="#6C63FF" style={{ marginRight: 8 }} />
          <Text style={styles.loginSecondaryText}>Log In</Text>
        </TouchableOpacity>
      )}

      <Text style={styles.demoHint}>Demo build • no real funds involved</Text>

      <PinModal
        visible={pinVisible}
        mode="verify"
        currentPin={pin}
        colors={colors}
        t={t}
        onClose={() => setPinVisible(false)}
        onVerified={() => { setPinVisible(false); onLogin(); }}
      />
    </View>
  );
};

const HomeView = ({
  user, balance, netWorth, hasCrypto, currency, transactions, cryptoBalances, prices, priceChange,
  showBalance, toggleShowBalance, refreshing, onRefresh, t, colors,
  goals, isFrozen, unreadCount, onSend, onRequest, onTopUp, onSwap, onTxPress, onManageGoals, onBell,
}) => {
  const [query, setQuery] = useState('');
  const guardFrozen = (fn) => () => {
    if (isFrozen) { buzz('error'); return Alert.alert('Action Blocked', t('cardFrozenAlert')); }
    fn();
  };
  const [filter, setFilter] = useState('all');

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (filter === 'income' && tx.amountBase <= 0) return false;
      if (filter === 'expense' && tx.amountBase >= 0) return false;
      if (query.trim() && !tx.title.toLowerCase().includes(query.trim().toLowerCase())) return false;
      return true;
    });
  }, [transactions, filter, query]);

  const unread = unreadCount;

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6C63FF" colors={['#6C63FF']} />}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.brandName, { color: colors.text }]}>GertiPay</Text>
          <Text style={[styles.greeting, { color: colors.subText }]}>{t('greeting')}, {user.name.split(' ')[0]}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity onPress={onBell} style={{ marginRight: 14 }}>
            <Ionicons name="notifications-outline" size={26} color={colors.text} />
            {unread > 0 && (
              <View style={styles.badge}><Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text></View>
            )}
          </TouchableOpacity>
          <Avatar name={user.name} size={45} ring={2} ringColor={colors.borderColor} />
        </View>
      </View>

      <LinearGradient colors={['#6C63FF', '#3B3591']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={styles.cardTop}>
          <Text style={styles.cardLabel}>{t('totalBalance')}</Text>
          <TouchableOpacity onPress={toggleShowBalance} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name={showBalance ? 'eye-outline' : 'eye-off-outline'} size={20} color="rgba(255,255,255,0.8)" />
          </TouchableOpacity>
        </View>
        <Text style={styles.balance}>{showBalance ? `${currency}${fmt(balance)}` : '••••••'}</Text>
        {hasCrypto && showBalance && (
          <Text style={styles.netWorth}>{t('netWorth')}: {currency}{fmt(netWorth)}</Text>
        )}
        <View style={styles.cardBottom}>
          <Text style={styles.cardNum}>**** **** **** 8888</Text>
          <Text style={styles.cardExp}>12/28</Text>
        </View>
      </LinearGradient>

      {isFrozen && (
        <View style={styles.frozenBanner}>
          <Ionicons name="snow-outline" size={18} color="#FF4757" style={{ marginRight: 8 }} />
          <Text style={styles.frozenBannerText}>{t('frozenBanner')}</Text>
        </View>
      )}

      <View style={styles.actions}>
        <ActionButton icon="arrow-up" label={t('send')} color="#FF4757" onPress={guardFrozen(onSend)} colors={colors} dimmed={isFrozen} />
        <ActionButton icon="arrow-down" label={t('receive')} color="#2ED573" onPress={onRequest} colors={colors} />
        <ActionButton icon="swap-horizontal" label={t('swap')} color="#FFA502" onPress={guardFrozen(onSwap)} colors={colors} dimmed={isFrozen} />
        <ActionButton icon="wallet-outline" label={t('topUp')} color="#5352ED" onPress={onTopUp} colors={colors} />
      </View>

      {/* Portfolio */}
      {hasCrypto && (
        <View style={{ marginBottom: 10 }}>
          <View style={styles.sectionHeader}><Text style={[styles.sectionTitle, { color: colors.text }]}>{t('portfolio')}</Text></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ overflow: 'visible' }}>
            {Object.keys(cryptoBalances).filter((k) => cryptoBalances[k] > 0).map((k) => (
              <View key={k} style={[styles.coinCard, { backgroundColor: colors.cardBg }]}>
                <View style={[styles.coinIconWrapper, { backgroundColor: (k === 'BTC' ? '#f7931a' : '#627eea') + '20' }]}>
                  <MaterialCommunityIcons name={k === 'BTC' ? 'bitcoin' : 'ethereum'} size={24} color={k === 'BTC' ? '#f7931a' : '#627eea'} />
                </View>
                <View>
                  <Text style={[styles.coinSymbol, { color: colors.subText }]}>{k}</Text>
                  <Text style={[styles.coinName, { color: colors.text }]}>{cryptoBalances[k].toFixed(6)}</Text>
                </View>
                <Text style={{ color: colors.subText, fontSize: 13, fontWeight: '600' }}>
                  ≈ {currency}{fmt(cryptoBalances[k] * prices[k] * RATES[currency])}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Savings Goals */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('savingsGoals')}</Text>
        <TouchableOpacity onPress={onManageGoals} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={{ color: '#6C63FF', fontWeight: '700' }}>{t('manageGoals')}</Text>
        </TouchableOpacity>
      </View>
      {(!goals || goals.length === 0) ? (
        <TouchableOpacity onPress={onManageGoals} style={[styles.transactionList, { backgroundColor: colors.cardBg, padding: 18, marginBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }]}>
          <Ionicons name="add-circle-outline" size={20} color={colors.subText} style={{ marginRight: 8 }} />
          <Text style={{ color: colors.subText }}>{t('noGoals')}</Text>
        </TouchableOpacity>
      ) : (
        <View style={[styles.transactionList, { backgroundColor: colors.cardBg, padding: 18, marginBottom: 20 }]}>
          {goals.map((g) => {
            const savedDisp = g.saved * RATES[currency];
            const targetDisp = g.target * RATES[currency];
            const pct = Math.min(100, (g.saved / g.target) * 100);
            const done = g.saved >= g.target;
            return (
              <View key={g.id} style={{ marginBottom: 16 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <Ionicons name={done ? 'checkmark-circle' : 'flag'} size={16} color={done ? '#2ED573' : '#6C63FF'} style={{ marginRight: 8 }} />
                    <Text style={{ color: colors.text, fontWeight: '600' }} numberOfLines={1}>{g.name}</Text>
                  </View>
                  <Text style={{ color: colors.subText, fontWeight: '600', fontSize: 13 }}>
                    {currency}{fmt(savedDisp)} / {currency}{fmt(targetDisp)}
                  </Text>
                </View>
                <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.inputBg, overflow: 'hidden' }}>
                  <View style={{ width: `${pct}%`, height: '100%', backgroundColor: done ? '#2ED573' : '#6C63FF', borderRadius: 4 }} />
                </View>
                {done && <Text style={{ color: '#2ED573', fontSize: 12, marginTop: 4, fontWeight: '600' }}>{t('goalReached')} 🎉</Text>}
              </View>
            );
          })}
        </View>
      )}

      {/* Live Market */}
      <View style={styles.sectionHeader}><Text style={[styles.sectionTitle, { color: colors.text }]}>{t('market')}</Text></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ overflow: 'visible', marginBottom: 20 }}>
        {['BTC', 'ETH'].map((k) => {
          const up = priceChange[k] >= 0;
          return (
            <View key={k} style={[styles.coinCard, { backgroundColor: colors.cardBg, width: 150 }]}>
              <View style={[styles.coinIconWrapper, { backgroundColor: (k === 'BTC' ? '#f7931a' : '#627eea') + '20' }]}>
                <MaterialCommunityIcons name={k === 'BTC' ? 'bitcoin' : 'ethereum'} size={24} color={k === 'BTC' ? '#f7931a' : '#627eea'} />
              </View>
              <View>
                <Text style={[styles.coinSymbol, { color: colors.subText }]}>{k}</Text>
                <Text style={[styles.coinName, { color: colors.text }]}>{k === 'BTC' ? 'Bitcoin' : 'Ethereum'}</Text>
              </View>
              <View>
                <Text style={{ color: colors.text, fontWeight: 'bold' }}>€{prices[k].toLocaleString()}</Text>
                <Text style={{ color: up ? '#2ED573' : '#FF4757', fontSize: 12, fontWeight: '700', marginTop: 2 }}>
                  {up ? '▲' : '▼'} {Math.abs(priceChange[k]).toFixed(2)}%
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Transactions */}
      <View style={styles.sectionHeader}><Text style={[styles.sectionTitle, { color: colors.text }]}>{t('transactions')}</Text></View>

      {transactions.length > 0 && (
        <>
          <View style={[styles.searchBar, { backgroundColor: colors.cardBg }]}>
            <Ionicons name="search" size={18} color={colors.subText} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder={t('search')}
              placeholderTextColor={colors.subText}
              value={query}
              onChangeText={setQuery}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')}><Ionicons name="close-circle" size={18} color={colors.subText} /></TouchableOpacity>
            )}
          </View>
          <View style={styles.filterRow}>
            {[['all', t('all')], ['income', t('income')], ['expense', t('expense')]].map(([key, label]) => (
              <TouchableOpacity
                key={key}
                onPress={() => setFilter(key)}
                style={[styles.filterChip, { backgroundColor: filter === key ? '#6C63FF' : colors.cardBg }]}
              >
                <Text style={{ color: filter === key ? '#FFF' : colors.subText, fontWeight: '600', fontSize: 13 }}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}

      {transactions.length === 0 ? (
        <Text style={{ color: colors.subText, textAlign: 'center', marginTop: 20 }}>{t('noTrans')}</Text>
      ) : (
        <View style={[styles.transactionList, { backgroundColor: colors.cardBg }]}>
          {filtered.map((tx) => {
            const cat = CATEGORIES[tx.category] || CATEGORIES.transfer;
            return (
              <TouchableOpacity key={tx.id} style={[styles.transactionItem, { borderBottomColor: colors.borderColor }]} onPress={() => onTxPress(tx)}>
                <View style={[styles.tIcon, { backgroundColor: cat.color + '20' }]}>
                  <Ionicons name={cat.icon} size={22} color={cat.color} />
                </View>
                <View style={styles.tInfo}>
                  <Text style={[styles.tTitle, { color: colors.text }]} numberOfLines={1}>{tx.title}</Text>
                  <Text style={styles.tDate}>{tx.date}</Text>
                </View>
                <Text style={[styles.tAmount, { color: tx.displayAmount > 0 ? '#2ED573' : colors.text }]}>
                  {tx.displayAmount > 0 ? '+' : ''}{tx.currencySnapshot}{Math.abs(tx.displayAmount).toFixed(2)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
      <View style={{ height: 100 }} />
    </ScrollView>
  );
};

const StatsView = ({ transactions, currency, colors, t, budgets, onManageBudgets }) => {
  const rate = RATES[currency];

  const totalIncome = transactions.filter((x) => x.amountBase > 0).reduce((s, x) => s + x.amountBase, 0) * rate;
  const totalExpense = transactions.filter((x) => x.amountBase < 0).reduce((s, x) => s + Math.abs(x.amountBase), 0) * rate;

  // Spending per category for the current calendar month (EUR base)
  const monthSpentBase = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const map = {};
    transactions.forEach((tx) => {
      if (tx.amountBase < 0 && (tx.timestamp || 0) >= start) {
        const c = tx.category || 'transfer';
        map[c] = (map[c] || 0) + Math.abs(tx.amountBase);
      }
    });
    return map;
  }, [transactions]);
  const budgetKeys = Object.keys(budgets || {});

  const weekly = useMemo(() => {
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      d.setHours(0, 0, 0, 0);
      days.push({ label: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][d.getDay()], start: d.getTime(), total: 0 });
    }
    transactions.forEach((tx) => {
      if (tx.amountBase < 0 && tx.timestamp) {
        const day = days.find((dd) => tx.timestamp >= dd.start && tx.timestamp < dd.start + 86400000);
        if (day) day.total += Math.abs(tx.amountBase) * rate;
      }
    });
    return days;
  }, [transactions, rate]);

  const maxWeekly = Math.max(...weekly.map((d) => d.total), 1);

  const categories = useMemo(() => {
    const map = {};
    transactions.forEach((tx) => {
      if (tx.amountBase < 0) {
        const c = tx.category || 'transfer';
        map[c] = (map[c] || 0) + Math.abs(tx.amountBase) * rate;
      }
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [transactions, rate]);
  const catTotal = categories.reduce((s, [, v]) => s + v, 0) || 1;

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <Text style={[styles.pageTitle, { color: colors.text }]}>{t('analytics')}</Text>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 }}>
        <View style={[styles.summaryCard, { backgroundColor: colors.cardBg }]}>
          <Ionicons name="arrow-down-circle" size={22} color="#2ED573" />
          <Text style={[styles.summaryLabel, { color: colors.subText }]}>{t('totalIncome')}</Text>
          <Text style={[styles.summaryValue, { color: colors.text }]}>{currency}{fmt(totalIncome)}</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: colors.cardBg }]}>
          <Ionicons name="arrow-up-circle" size={22} color="#FF4757" />
          <Text style={[styles.summaryLabel, { color: colors.subText }]}>{t('totalExpense')}</Text>
          <Text style={[styles.summaryValue, { color: colors.text }]}>{currency}{fmt(totalExpense)}</Text>
        </View>
      </View>

      <View style={[styles.chartContainer, { backgroundColor: colors.cardBg }]}>
        <Text style={[styles.chartTitle, { color: colors.subText }]}>{t('weeklyActivity')}</Text>
        <View style={styles.chartBars}>
          {weekly.map((d, i) => (
            <View key={i} style={styles.barWrapper}>
              <View style={[styles.bar, { height: Math.max(4, (d.total / maxWeekly) * 100), backgroundColor: d.total > 0 ? '#6C63FF' : colors.inputBg }]} />
              <Text style={[styles.barLabel, { color: colors.subText }]}>{d.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Budgets */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('budgets')}</Text>
        <TouchableOpacity onPress={onManageBudgets} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={{ color: '#6C63FF', fontWeight: '700' }}>{t('setBudget')}</Text>
        </TouchableOpacity>
      </View>
      {budgetKeys.length === 0 ? (
        <TouchableOpacity onPress={onManageBudgets} style={[styles.transactionList, { backgroundColor: colors.cardBg, padding: 18, marginBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }]}>
          <Ionicons name="add-circle-outline" size={20} color={colors.subText} style={{ marginRight: 8 }} />
          <Text style={{ color: colors.subText }}>{t('noBudgets')}</Text>
        </TouchableOpacity>
      ) : (
        <View style={[styles.transactionList, { backgroundColor: colors.cardBg, padding: 18, marginBottom: 20 }]}>
          {budgetKeys.map((key) => {
            const cat = CATEGORIES[key] || CATEGORIES.transfer;
            const limitDisp = budgets[key] * rate;
            const spentDisp = (monthSpentBase[key] || 0) * rate;
            const pct = Math.min(100, (spentDisp / limitDisp) * 100);
            const over = spentDisp > limitDisp;
            const warn = pct >= 80;
            const barColor = over ? '#FF4757' : warn ? '#FFA502' : '#2ED573';
            const remaining = limitDisp - spentDisp;
            return (
              <View key={key} style={{ marginBottom: 16 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name={cat.icon} size={16} color={cat.color} style={{ marginRight: 8 }} />
                    <Text style={{ color: colors.text, fontWeight: '600' }}>{t(cat.tkey)}</Text>
                  </View>
                  <Text style={{ color: colors.subText, fontWeight: '600', fontSize: 13 }}>
                    {currency}{fmt(spentDisp)} / {currency}{fmt(limitDisp)}
                  </Text>
                </View>
                <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.inputBg, overflow: 'hidden' }}>
                  <View style={{ width: `${pct}%`, height: '100%', backgroundColor: barColor, borderRadius: 4 }} />
                </View>
                <Text style={{ color: over ? '#FF4757' : colors.subText, fontSize: 12, marginTop: 4, fontWeight: '600' }}>
                  {over ? t('budgetOver') : `${currency}${fmt(Math.max(0, remaining))} ${t('budgetLeft')}`}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.sectionHeader}><Text style={[styles.sectionTitle, { color: colors.text }]}>{t('spendingByCategory')}</Text></View>
      {categories.length === 0 ? (
        <Text style={{ color: colors.subText, textAlign: 'center', marginTop: 10 }}>{t('noData')}</Text>
      ) : (
        <View style={[styles.transactionList, { backgroundColor: colors.cardBg, padding: 18 }]}>
          {categories.map(([key, value]) => {
            const cat = CATEGORIES[key] || CATEGORIES.transfer;
            const pct = (value / catTotal) * 100;
            return (
              <View key={key} style={{ marginBottom: 16 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name={cat.icon} size={16} color={cat.color} style={{ marginRight: 8 }} />
                    <Text style={{ color: colors.text, fontWeight: '600' }}>{t(cat.tkey)}</Text>
                  </View>
                  <Text style={{ color: colors.text, fontWeight: '600' }}>{currency}{fmt(value)}</Text>
                </View>
                <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.inputBg, overflow: 'hidden' }}>
                  <View style={{ width: `${pct}%`, height: '100%', backgroundColor: cat.color, borderRadius: 4 }} />
                </View>
              </View>
            );
          })}
        </View>
      )}
      <View style={{ height: 100 }} />
    </ScrollView>
  );
};

const LIMIT_PRESETS = [0, 100, 250, 500, 1000]; // EUR base; 0 = no limit

const CardView = ({ user, colors, t, currency, isFrozen, toggleFreeze, appLock, cardControls, setCardControls, pin, onManagePin }) => {
  const [showDetails, setShowDetails] = useState(false);
  const [pinPromptVisible, setPinPromptVisible] = useState(false);
  const fullCardNumber = '4111 2222 3333 8888';
  const cvv = '123';
  const rate = RATES[currency];

  const cycleLimit = () => {
    const idx = LIMIT_PRESETS.indexOf(cardControls.dailyLimitBase);
    const next = LIMIT_PRESETS[(idx + 1) % LIMIT_PRESETS.length];
    setCardControls({ ...cardControls, dailyLimitBase: next });
    buzz('light');
  };
  const setControl = (key, v) => { setCardControls({ ...cardControls, [key]: v }); buzz('light'); };

  // When "App Lock" is on, unlock the card with the PIN (if set) or biometrics.
  const handleToggleDetails = async (val) => {
    if (!val) { setShowDetails(false); return; }
    if (appLock || pin) {
      if (pin) { setPinPromptVisible(true); return; } // verify with the PIN keypad
      const res = await authenticate(t('biometricReason'));
      if (!res.success) {
        buzz('error');
        return Alert.alert('GertiPay', t('bioFailed'));
      }
    }
    buzz('light');
    setShowDetails(true);
  };

  const handleCopy = async () => {
    await Clipboard.setStringAsync(fullCardNumber.replace(/\s/g, ''));
    buzz('success');
    Alert.alert('GertiPay', t('copied'));
  };

  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <Text style={[styles.pageTitle, { color: colors.text }]}>{t('myCard')}</Text>
      
      {/* Visual Card Representation */}
      <View style={{ opacity: isFrozen ? 0.6 : 1 }}>
        <LinearGradient colors={['#2f3542', '#000000']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, { height: 230, flexDirection: 'column', justifyContent: 'space-between', borderColor: isFrozen ? '#FF4757' : '#6C63FF', borderWidth: 1 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <CardChip />
            <Text style={{ color: '#FFF', fontSize: 20, fontWeight: 'bold', fontStyle: 'italic' }}>GertiPay</Text>
          </View>
          
          {isFrozen && (
            <View style={{ position: 'absolute', top: '40%', left: 0, right: 0, alignItems: 'center', zIndex: 10 }}>
              <Ionicons name="lock-closed" size={50} color="rgba(255, 71, 87, 0.8)" />
            </View>
          )}

          <View>
            <Text style={{ color: '#FFF', fontSize: 26, letterSpacing: 4, marginBottom: 20, textAlign: 'center' }}>
              {showDetails ? fullCardNumber : '**** **** **** 8888'}
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View>
                <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>HOLDER</Text>
                <Text style={{ color: '#FFF', fontSize: 16, fontWeight: 'bold' }}>{user.name.toUpperCase()}</Text>
              </View>
              <View>
                <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>EXP</Text>
                <Text style={{ color: '#FFF', fontSize: 16, fontWeight: 'bold' }}>12/28</Text>
              </View>
              <View>
                <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>{t('cvv')}</Text>
                <Text style={{ color: '#FFF', fontSize: 16, fontWeight: 'bold' }}>{showDetails ? cvv : '***'}</Text>
              </View>
            </View>
          </View>
        </LinearGradient>
      </View>

      {/* Card Management Controls */}
      <View style={[styles.settingsGroup, { backgroundColor: colors.cardBg, marginTop: 20 }]}>
        <View style={[styles.settingItem, { borderBottomColor: colors.borderColor }]}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconBox, { backgroundColor: isFrozen ? '#FF475720' : colors.inputBg }]}>
              <Ionicons name={isFrozen ? "lock-closed" : "lock-open"} size={20} color={isFrozen ? "#FF4757" : "#54a0ff"} />
            </View>
            <Text style={[styles.settingItemText, { color: colors.text }]}>{t('freezeCard')}</Text>
          </View>
          <Switch trackColor={{ false: '#767577', true: '#FF4757' }} value={isFrozen} onValueChange={() => { buzz('medium'); toggleFreeze(); }} />
        </View>

        <View style={[styles.settingItem, { borderBottomColor: colors.borderColor }]}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconBox, { backgroundColor: colors.inputBg }]}>
              <Ionicons name={showDetails ? "eye-off" : "eye"} size={20} color="#2ED573" />
            </View>
            <Text style={[styles.settingItemText, { color: colors.text }]}>{t('showDetails')}</Text>
          </View>
          <Switch trackColor={{ false: '#767577', true: '#6C63FF' }} value={showDetails} onValueChange={handleToggleDetails} />
        </View>

        <TouchableOpacity style={[styles.settingItem, { borderBottomWidth: 0 }]} onPress={handleCopy}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconBox, { backgroundColor: colors.inputBg }]}>
              <Ionicons name="copy" size={20} color="#FFA502" />
            </View>
            <Text style={[styles.settingItemText, { color: colors.text }]}>{t('copyNumber')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.subText} />
        </TouchableOpacity>
      </View>

      {/* Card Controls + PIN */}
      <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 12 }]}>{t('cardControls')}</Text>
      <View style={[styles.settingsGroup, { backgroundColor: colors.cardBg }]}>
        <View style={[styles.settingItem, { borderBottomColor: colors.borderColor }]}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconBox, { backgroundColor: colors.inputBg }]}>
              <Ionicons name="globe-outline" size={20} color="#54a0ff" />
            </View>
            <Text style={[styles.settingItemText, { color: colors.text }]}>{t('onlinePayments')}</Text>
          </View>
          <Switch trackColor={{ false: '#767577', true: '#2ED573' }} value={cardControls.online} onValueChange={(v) => setControl('online', v)} />
        </View>

        <View style={[styles.settingItem, { borderBottomColor: colors.borderColor }]}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconBox, { backgroundColor: colors.inputBg }]}>
              <Ionicons name="wifi" size={20} color="#6C63FF" />
            </View>
            <Text style={[styles.settingItemText, { color: colors.text }]}>{t('contactless')}</Text>
          </View>
          <Switch trackColor={{ false: '#767577', true: '#6C63FF' }} value={cardControls.contactless} onValueChange={(v) => setControl('contactless', v)} />
        </View>

        <TouchableOpacity style={[styles.settingItem, { borderBottomColor: colors.borderColor }]} onPress={cycleLimit}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconBox, { backgroundColor: colors.inputBg }]}>
              <Ionicons name="speedometer-outline" size={20} color="#FFA502" />
            </View>
            <Text style={[styles.settingItemText, { color: colors.text }]}>{t('dailyLimit')}</Text>
          </View>
          <Text style={{ color: '#6C63FF', fontWeight: 'bold' }}>
            {cardControls.dailyLimitBase === 0 ? t('noLimit') : `${currency}${fmt(cardControls.dailyLimitBase * rate)}`}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.settingItem, { borderBottomWidth: 0 }]} onPress={onManagePin}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconBox, { backgroundColor: pin ? '#2ED57320' : colors.inputBg }]}>
              <Ionicons name="keypad-outline" size={20} color={pin ? '#2ED573' : colors.subText} />
            </View>
            <Text style={[styles.settingItemText, { color: colors.text }]}>{pin ? t('changePin') : t('setPin')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.subText} />
        </TouchableOpacity>
      </View>
      <View style={{ height: 100 }} />

      <PinModal
        visible={pinPromptVisible}
        mode="verify"
        currentPin={pin}
        colors={colors}
        t={t}
        onClose={() => setPinPromptVisible(false)}
        onVerified={() => { setPinPromptVisible(false); buzz('success'); setShowDetails(true); }}
      />
    </ScrollView>
  );
};

const SettingsView = ({ user, onEdit, onLogout, onReset, currency, toggleCurrency, isDark, setIsDark, lang, setLang, appLock, setAppLock, onExport, onRecurring, colors, t }) => (
  <ScrollView contentContainerStyle={styles.scrollContent}>
    <Text style={[styles.pageTitle, { color: colors.text }]}>{t('settings')}</Text>
    <View style={styles.profileHeader}>
      <Avatar name={user.name} size={100} ring={3} ringColor="#6C63FF" style={{ marginBottom: 15 }} />
      <Text style={[styles.bigUsername, { color: colors.text }]}>{user.name}</Text>
      <Text style={[styles.subUsername, { color: colors.subText }]}>{user.email}</Text>
      <TouchableOpacity style={[styles.editProfileBtn, { backgroundColor: colors.inputBg }]} onPress={onEdit}><Text style={[styles.editProfileText, { color: colors.text }]}>{t('editProfile')}</Text></TouchableOpacity>
    </View>

    <View style={[styles.settingsGroup, { backgroundColor: colors.cardBg }]}>
      <TouchableOpacity style={[styles.settingItem, { borderBottomColor: colors.borderColor }]} onPress={toggleCurrency}>
        <View style={styles.settingLeft}><View style={[styles.iconBox, { backgroundColor: colors.inputBg }]}><Ionicons name="cash-outline" size={20} color={colors.text} /></View><Text style={[styles.settingItemText, { color: colors.text }]}>{t('currency')}: <Text style={{ fontWeight: 'bold', color: '#6C63FF' }}>{currency}</Text></Text></View>
        <Ionicons name="swap-horizontal" size={20} color={colors.subText} />
      </TouchableOpacity>

      <View style={[styles.settingItem, { borderBottomColor: colors.borderColor }]}>
        <View style={styles.settingLeft}><View style={[styles.iconBox, { backgroundColor: colors.inputBg }]}><Ionicons name="moon" size={20} color={colors.text} /></View><Text style={[styles.settingItemText, { color: colors.text }]}>{t('darkMode')}</Text></View>
        <Switch trackColor={{ false: '#767577', true: '#6C63FF' }} value={isDark} onValueChange={() => setIsDark(!isDark)} />
      </View>

      <View style={[styles.settingItem, { borderBottomColor: colors.borderColor }]}>
        <View style={styles.settingLeft}><View style={[styles.iconBox, { backgroundColor: colors.inputBg }]}><Ionicons name="language" size={20} color={colors.text} /></View><Text style={[styles.settingItemText, { color: colors.text }]}>{t('language')}</Text></View>
        <View style={{ flexDirection: 'row' }}>
          <TouchableOpacity onPress={() => setLang('en')} style={{ marginRight: 10 }}><Text style={{ fontWeight: lang === 'en' ? 'bold' : 'normal', color: lang === 'en' ? '#6C63FF' : colors.subText }}>EN</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setLang('sq')}><Text style={{ fontWeight: lang === 'sq' ? 'bold' : 'normal', color: lang === 'sq' ? '#6C63FF' : colors.subText }}>SQ</Text></TouchableOpacity>
        </View>
      </View>

      <View style={[styles.settingItem, { borderBottomColor: colors.borderColor }]}>
        <View style={styles.settingLeft}><View style={[styles.iconBox, { backgroundColor: colors.inputBg }]}><Ionicons name="finger-print" size={20} color="#2ED573" /></View><Text style={[styles.settingItemText, { color: colors.text }]}>{t('appLock')}</Text></View>
        <Switch trackColor={{ false: '#767577', true: '#2ED573' }} value={appLock} onValueChange={() => { buzz('light'); setAppLock(!appLock); }} />
      </View>

      <TouchableOpacity style={[styles.settingItem, { borderBottomColor: colors.borderColor }]} onPress={onRecurring}>
        <View style={styles.settingLeft}><View style={[styles.iconBox, { backgroundColor: colors.inputBg }]}><Ionicons name="repeat" size={20} color="#6C63FF" /></View><Text style={[styles.settingItemText, { color: colors.text }]}>{t('recurring')}</Text></View>
        <Ionicons name="chevron-forward" size={20} color={colors.subText} />
      </TouchableOpacity>

      <TouchableOpacity style={[styles.settingItem, { borderBottomColor: colors.borderColor }]} onPress={onExport}>
        <View style={styles.settingLeft}><View style={[styles.iconBox, { backgroundColor: colors.inputBg }]}><Ionicons name="download-outline" size={20} color="#54a0ff" /></View><Text style={[styles.settingItemText, { color: colors.text }]}>{t('exportCsv')}</Text></View>
        <Ionicons name="chevron-forward" size={20} color={colors.subText} />
      </TouchableOpacity>

      <TouchableOpacity style={[styles.settingItem, { borderBottomWidth: 0 }]} onPress={onReset}>
        <View style={styles.settingLeft}><View style={[styles.iconBox, { backgroundColor: colors.inputBg }]}><Ionicons name="refresh" size={20} color="#FFA502" /></View><Text style={[styles.settingItemText, { color: colors.text }]}>{t('resetData')}</Text></View>
        <Ionicons name="chevron-forward" size={20} color={colors.subText} />
      </TouchableOpacity>
    </View>

    <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}><Text style={styles.logoutText}>{t('logOut')}</Text></TouchableOpacity>
    <View style={{ height: 100 }} />
  </ScrollView>
);

// --- MODALS ---

const QuickAmounts = ({ values, currency, onPick, colors }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
    {values.map((v) => (
      <TouchableOpacity key={v} onPress={() => onPick(String(v))} style={[styles.quickChip, { backgroundColor: colors.inputBg }]}>
        <Text style={{ color: colors.text, fontWeight: '600' }}>{currency}{v}</Text>
      </TouchableOpacity>
    ))}
  </View>
);

const ScannerModal = ({ visible, onClose, onScan, user, colors, t }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState('scan'); // 'scan' | 'mycode'
  const lockedRef = useRef(false);

  // Reset the one-shot scan lock and view each time the modal opens
  useEffect(() => {
    if (visible) { lockedRef.current = false; setMode('scan'); }
  }, [visible]);

  const onBarcode = ({ data }) => {
    if (lockedRef.current) return;
    lockedRef.current = true;
    onScan(data);
  };

  const myCodeValue = `gertipay:${user?.name || 'GertiPay user'}`;

  return (
    <Modal animationType="slide" visible={visible} onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
        <View style={{ padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: '#FFF', fontSize: 20, fontWeight: 'bold' }}>{mode === 'scan' ? t('scanTitle') : t('myCode')}</Text>
          <TouchableOpacity onPress={onClose}><Ionicons name="close" size={30} color="#FFF" /></TouchableOpacity>
        </View>

        {mode === 'scan' ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            {!permission ? (
              <Text style={{ color: 'rgba(255,255,255,0.6)' }}>…</Text>
            ) : !permission.granted ? (
              <View style={{ alignItems: 'center', paddingHorizontal: 30 }}>
                <Ionicons name="camera-outline" size={60} color="#6C63FF" style={{ marginBottom: 16 }} />
                <Text style={{ color: 'rgba(255,255,255,0.8)', textAlign: 'center', marginBottom: 20 }}>{t('requestCam')}</Text>
                <TouchableOpacity style={[styles.sendBtn, { marginTop: 0 }]} onPress={requestPermission}>
                  <Text style={styles.sendBtnText}>{t('grantCam')}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={{ width: 260, height: 260, borderRadius: 24, overflow: 'hidden', borderWidth: 2, borderColor: '#6C63FF' }}>
                  <CameraView
                    style={{ flex: 1 }}
                    facing="back"
                    barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                    onBarcodeScanned={onBarcode}
                  />
                </View>
                <Text style={{ color: 'rgba(255,255,255,0.6)', marginTop: 24 }}>{t('scanHint')}</Text>
              </>
            )}
            <TouchableOpacity style={{ marginTop: 40, flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1E2C', paddingVertical: 14, paddingHorizontal: 24, borderRadius: 15 }} onPress={() => setMode('mycode')}>
              <Ionicons name="qr-code" size={20} color="#FFF" style={{ marginRight: 8 }} />
              <Text style={{ color: '#FFF', fontWeight: 'bold' }}>{t('myCode')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <View style={{ backgroundColor: '#FFF', padding: 24, borderRadius: 24 }}>
              <QRCode value={myCodeValue} size={220} />
            </View>
            <Text style={{ color: '#FFF', fontSize: 18, fontWeight: 'bold', marginTop: 20 }}>{user?.name}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.6)', marginTop: 4 }}>{t('payTo')} {user?.name}</Text>
            <TouchableOpacity style={{ marginTop: 40, flexDirection: 'row', alignItems: 'center', backgroundColor: '#6C63FF', paddingVertical: 14, paddingHorizontal: 24, borderRadius: 15 }} onPress={() => setMode('scan')}>
              <Ionicons name="scan" size={20} color="#FFF" style={{ marginRight: 8 }} />
              <Text style={{ color: '#FFF', fontWeight: 'bold' }}>{t('scan')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
};

const NotificationsModal = ({ visible, transactions, priceChange, onClose, colors, t }) => {
  const items = [];
  Object.keys(priceChange).forEach((k) => {
    if (Math.abs(priceChange[k]) > 0.5) {
      items.push({
        id: 'price-' + k,
        icon: k === 'BTC' ? 'bitcoin' : 'ethereum',
        color: k === 'BTC' ? '#f7931a' : '#627eea',
        text: `${k} ${priceChange[k] >= 0 ? t('priceUp') : t('priceDown')} (${Math.abs(priceChange[k]).toFixed(2)}%)`,
      });
    }
  });
  transactions.slice(0, 8).forEach((tx) => {
    const cat = CATEGORIES[tx.category] || CATEGORIES.transfer;
    items.push({ id: tx.id, icon: cat.icon, color: cat.color, ion: true, text: tx.title, date: tx.date });
  });

  return (
    <Modal animationType="slide" transparent visible={visible}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.cardBg }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t('notifications')}</Text>
            <TouchableOpacity onPress={onClose}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
          </View>
          <ScrollView style={{ maxHeight: 360 }}>
            {items.length === 0 ? (
              <Text style={{ color: colors.subText, textAlign: 'center', marginTop: 20 }}>{t('noNotifications')}</Text>
            ) : (
              items.map((it) => (
                <View key={it.id} style={[styles.notifRow, { borderBottomColor: colors.borderColor }]}>
                  <View style={[styles.tIcon, { backgroundColor: it.color + '20', width: 40, height: 40 }]}>
                    {it.ion ? <Ionicons name={it.icon} size={20} color={it.color} /> : <MaterialCommunityIcons name={it.icon} size={20} color={it.color} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontWeight: '500' }} numberOfLines={1}>{it.text}</Text>
                    {it.date && <Text style={{ color: colors.subText, fontSize: 12, marginTop: 2 }}>{it.date}</Text>}
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const ReceiptModal = ({ visible, tx, onClose, colors, t }) => (
  <Modal animationType="fade" transparent visible={visible}>
    <View style={styles.modalCenterOverlay}>
      <View style={[styles.modalCenterContent, { backgroundColor: colors.cardBg, alignItems: 'center' }]}>
        <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: tx?.displayAmount > 0 ? '#2ED57320' : '#FF475720', justifyContent: 'center', alignItems: 'center', marginBottom: 20 }}>
          <Ionicons name={tx?.displayAmount > 0 ? 'arrow-down' : 'arrow-up'} size={30} color={tx?.displayAmount > 0 ? '#2ED573' : '#FF4757'} />
        </View>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: 'bold' }}>{tx?.title}</Text>
        <Text style={{ color: tx?.displayAmount > 0 ? '#2ED573' : colors.text, fontSize: 32, fontWeight: 'bold', marginVertical: 10 }}>
          {tx?.displayAmount > 0 ? '+' : ''}{tx?.currencySnapshot}{Math.abs(tx?.displayAmount || 0).toFixed(2)}
        </Text>
        <Text style={{ color: colors.subText, marginBottom: 20 }}>{tx?.date}</Text>

        <View style={{ width: '100%', borderTopWidth: 1, borderColor: colors.borderColor, paddingVertical: 15 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={{ color: colors.subText }}>{t('category')}</Text>
            <Text style={{ color: colors.text, fontWeight: '600' }}>{t((CATEGORIES[tx?.category] || CATEGORIES.transfer).tkey)}</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={{ color: colors.subText }}>{t('status')}</Text>
            <Text style={{ color: '#2ED573', fontWeight: 'bold' }}>{t('completed')}</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: colors.subText }}>{t('transId')}</Text>
            <Text style={{ color: colors.text }}>{tx?.id}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.sendBtn} onPress={onClose}><Text style={styles.sendBtnText}>{t('close')}</Text></TouchableOpacity>
      </View>
    </View>
  </Modal>
);

const TransactionModal = ({ visible, type, currency, onClose, onSubmit, colors, t, prefillName }) => {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('transfer');
  const isSend = type === 'Send';

  // Prefill the recipient when opened from a scanned QR code
  useEffect(() => {
    if (visible && prefillName) setName(prefillName);
  }, [visible, prefillName]);

  const reset = () => { setName(''); setAmount(''); setCategory('transfer'); };

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
        <ScrollView style={[styles.modalContent, { backgroundColor: colors.cardBg }]} keyboardShouldPersistTaps="handled">
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{isSend ? t('send') : t('receive')}</Text>
            <TouchableOpacity onPress={() => { reset(); onClose(); }}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
          </View>
          <Text style={styles.inputLabel}>{isSend ? t('sentTo') : t('receivedFrom')} ({t('name')})</Text>
          <TextInput style={[styles.input, { backgroundColor: colors.inputBg, color: colors.text }]} placeholder={t('name')} placeholderTextColor={colors.subText} value={name} onChangeText={setName} />
          <Text style={styles.inputLabel}>{t('amount')} ({currency})</Text>
          <TextInput style={[styles.input, { backgroundColor: colors.inputBg, color: colors.text }]} placeholder="0.00" placeholderTextColor={colors.subText} keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
          <QuickAmounts values={[10, 25, 50, 100]} currency={currency} onPick={setAmount} colors={colors} />

          {isSend && (
            <>
              <Text style={styles.inputLabel}>{t('category')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                {['transfer', 'shopping', 'food', 'bills'].map((c) => {
                  const cat = CATEGORIES[c];
                  const active = category === c;
                  return (
                    <TouchableOpacity key={c} onPress={() => setCategory(c)} style={[styles.catChip, { backgroundColor: active ? cat.color + '25' : colors.inputBg, borderColor: active ? cat.color : 'transparent' }]}>
                      <Ionicons name={cat.icon} size={16} color={cat.color} />
                      <Text style={{ color: colors.text, marginLeft: 6, fontSize: 13 }}>{t(cat.tkey)}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </>
          )}

          <TouchableOpacity style={styles.sendBtn} onPress={() => { onSubmit(amount, name, category); reset(); }}>
            <Text style={styles.sendBtnText}>{isSend ? t('send') : t('receive')}</Text>
          </TouchableOpacity>
          <View style={{ height: 30 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const TopUpModal = ({ visible, currency, onClose, onSubmit, colors, t }) => {
  const [amount, setAmount] = useState('');
  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.cardBg }]}>
          <View style={styles.modalHeader}><Text style={[styles.modalTitle, { color: colors.text }]}>{t('topUp')}</Text><TouchableOpacity onPress={onClose}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity></View>
          <Text style={styles.inputLabel}>{t('amount')} ({currency})</Text>
          <TextInput style={[styles.input, { backgroundColor: colors.inputBg, color: colors.text }]} placeholder="0.00" placeholderTextColor={colors.subText} keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
          <QuickAmounts values={[50, 100, 250, 500]} currency={currency} onPick={setAmount} colors={colors} />
          <TouchableOpacity style={styles.sendBtn} onPress={() => { onSubmit(amount); setAmount(''); }}><Text style={styles.sendBtnText}>{t('topUp')}</Text></TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const SwapModal = ({ visible, currency, prices, cryptoBalances, onClose, onSubmit, colors, t }) => {
  const [amount, setAmount] = useState('');
  const [asset, setAsset] = useState('BTC');
  const [direction, setDirection] = useState('buy');

  const val = parseFloat(amount) || 0;
  const estimate =
    direction === 'buy'
      ? `${(val / RATES[currency] / prices[asset]).toFixed(6)} ${asset}`
      : `${currency}${fmt(val * prices[asset] * RATES[currency])}`;

  const reset = () => { setAmount(''); };

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.cardBg }]}>
          <View style={styles.modalHeader}><Text style={[styles.modalTitle, { color: colors.text }]}>{t('swap')}</Text><TouchableOpacity onPress={() => { reset(); onClose(); }}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity></View>

          {/* Buy / Sell toggle */}
          <View style={[styles.segment, { backgroundColor: colors.inputBg }]}>
            {['buy', 'sell'].map((d) => (
              <TouchableOpacity key={d} onPress={() => { setDirection(d); reset(); }} style={[styles.segmentBtn, direction === d && { backgroundColor: '#6C63FF' }]}>
                <Text style={{ color: direction === d ? '#FFF' : colors.subText, fontWeight: '700' }}>{d === 'buy' ? t('buy') : t('sell')}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
            {['BTC', 'ETH'].map((a) => (
              <TouchableOpacity key={a} onPress={() => setAsset(a)} style={[styles.assetBtn, { borderColor: asset === a ? '#6C63FF' : 'transparent', backgroundColor: colors.inputBg }]}>
                <MaterialCommunityIcons name={a === 'BTC' ? 'bitcoin' : 'ethereum'} size={24} color={a === 'BTC' ? '#f7931a' : '#627eea'} />
                <Text style={{ color: colors.text, marginTop: 5 }}>{a}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {direction === 'sell' && (
            <Text style={{ color: colors.subText, marginBottom: 8 }}>{t('available')}: {cryptoBalances[asset].toFixed(6)} {asset}</Text>
          )}

          <Text style={styles.inputLabel}>{direction === 'buy' ? `${t('amount')} (${currency})` : `${t('amount')} (${asset})`}</Text>
          <TextInput style={[styles.input, { backgroundColor: colors.inputBg, color: colors.text }]} placeholder={direction === 'buy' ? '0.00' : '0.000000'} placeholderTextColor={colors.subText} keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />

          {val > 0 && (
            <Text style={{ color: colors.subText, marginTop: 4 }}>{t('youGet')}: <Text style={{ color: '#6C63FF', fontWeight: '700' }}>{estimate}</Text></Text>
          )}

          <TouchableOpacity style={styles.sendBtn} onPress={() => { onSubmit(amount, asset, direction); reset(); }}><Text style={styles.sendBtnText}>{direction === 'buy' ? t('buy') : t('sell')}</Text></TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const EditProfileModal = ({ visible, currentUser, onClose, onSave, colors, t }) => {
  const [name, setName] = useState(currentUser.name);
  const [email, setEmail] = useState(currentUser.email);

  useEffect(() => {
    if (visible) {
      setName(currentUser.name);
      setEmail(currentUser.email);
    }
  }, [visible, currentUser]);

  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalCenterOverlay}>
        <View style={[styles.modalCenterContent, { backgroundColor: colors.cardBg }]}>
          <Text style={[styles.modalTitle, { color: colors.text }]}>{t('editProfile')}</Text>
          <TextInput style={[styles.input, { backgroundColor: colors.inputBg, color: colors.text }]} value={name} onChangeText={setName} placeholder={t('name')} placeholderTextColor={colors.subText} />
          <TextInput style={[styles.input, { backgroundColor: colors.inputBg, color: colors.text }]} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <TouchableOpacity style={styles.sendBtn} onPress={() => onSave(name, email)}><Text style={styles.sendBtnText}>{t('save')}</Text></TouchableOpacity>
          <TouchableOpacity style={{ marginTop: 15, alignItems: 'center' }} onPress={onClose}><Text style={{ color: colors.subText }}>{t('close')}</Text></TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const GoalsModal = ({ visible, goals, currency, onClose, onCreate, onContribute, onDelete, colors, t }) => {
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [amounts, setAmounts] = useState({}); // per-goal amount input, keyed by goal id

  const setAmt = (id, v) => setAmounts((a) => ({ ...a, [id]: v }));

  const submitCreate = () => {
    onCreate(name, target);
    setName('');
    setTarget('');
  };

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
        <ScrollView style={[styles.modalContent, { backgroundColor: colors.cardBg }]} keyboardShouldPersistTaps="handled">
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t('savingsGoals')}</Text>
            <TouchableOpacity onPress={onClose}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
          </View>

          {/* Create a new goal */}
          <TextInput style={[styles.input, { backgroundColor: colors.inputBg, color: colors.text }]} placeholder={t('goalName')} placeholderTextColor={colors.subText} value={name} onChangeText={setName} />
          <TextInput style={[styles.input, { backgroundColor: colors.inputBg, color: colors.text }]} placeholder={`${t('target')} (${currency})`} placeholderTextColor={colors.subText} keyboardType="decimal-pad" value={target} onChangeText={setTarget} />
          <TouchableOpacity style={[styles.sendBtn, { marginTop: 6 }]} onPress={submitCreate}>
            <Text style={styles.sendBtnText}>{t('createGoal')}</Text>
          </TouchableOpacity>

          {/* Existing goals */}
          {(!goals || goals.length === 0) ? (
            <Text style={{ color: colors.subText, textAlign: 'center', marginTop: 20 }}>{t('noGoals')}</Text>
          ) : (
            goals.map((g) => {
              const savedDisp = g.saved * RATES[currency];
              const targetDisp = g.target * RATES[currency];
              const pct = Math.min(100, (g.saved / g.target) * 100);
              const done = g.saved >= g.target;
              return (
                <View key={g.id} style={{ borderTopWidth: 1, borderColor: colors.borderColor, paddingTop: 14, marginTop: 14 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16, flex: 1 }} numberOfLines={1}>{g.name}</Text>
                    <TouchableOpacity onPress={() => onDelete(g.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Ionicons name="trash-outline" size={20} color="#FF4757" />
                    </TouchableOpacity>
                  </View>
                  <Text style={{ color: colors.subText, marginBottom: 8 }}>
                    {t('saved')}: {currency}{fmt(savedDisp)} / {currency}{fmt(targetDisp)}{done ? `  ·  ${t('goalReached')} 🎉` : ''}
                  </Text>
                  <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.inputBg, overflow: 'hidden', marginBottom: 10 }}>
                    <View style={{ width: `${pct}%`, height: '100%', backgroundColor: done ? '#2ED573' : '#6C63FF', borderRadius: 4 }} />
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.inputBg, color: colors.text, flex: 1, marginBottom: 0, marginRight: 10 }]}
                      placeholder={`${t('goalAmount')} (${currency})`}
                      placeholderTextColor={colors.subText}
                      keyboardType="decimal-pad"
                      value={amounts[g.id] || ''}
                      onChangeText={(v) => setAmt(g.id, v)}
                    />
                    <TouchableOpacity style={styles.goalActionBtn} onPress={() => { onContribute(g.id, amounts[g.id], 'add'); setAmt(g.id, ''); }} accessibilityLabel={t('addFunds')}>
                      <Ionicons name="arrow-up" size={18} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.goalActionBtn, { backgroundColor: '#FFA502' }]} onPress={() => { onContribute(g.id, amounts[g.id], 'withdraw'); setAmt(g.id, ''); }} accessibilityLabel={t('withdraw')}>
                      <Ionicons name="arrow-down" size={18} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const BudgetModal = ({ visible, budgets, currency, colors, onClose, onSet, onRemove, t }) => {
  const [cat, setCat] = useState('food');
  const [limit, setLimit] = useState('');
  const cats = ['food', 'shopping', 'bills', 'transfer'];
  const submit = () => { onSet(cat, limit); setLimit(''); };

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
        <ScrollView style={[styles.modalContent, { backgroundColor: colors.cardBg }]} keyboardShouldPersistTaps="handled">
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t('setBudget')}</Text>
            <TouchableOpacity onPress={onClose}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
          </View>
          <Text style={styles.inputLabel}>{t('selectCategory')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            {cats.map((c) => {
              const cc = CATEGORIES[c];
              const active = cat === c;
              return (
                <TouchableOpacity key={c} onPress={() => setCat(c)} style={[styles.catChip, { backgroundColor: active ? cc.color + '25' : colors.inputBg, borderColor: active ? cc.color : 'transparent' }]}>
                  <Ionicons name={cc.icon} size={16} color={cc.color} />
                  <Text style={{ color: colors.text, marginLeft: 6, fontSize: 13 }}>{t(cc.tkey)}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <Text style={styles.inputLabel}>{t('monthlyLimit')} ({currency})</Text>
          <TextInput style={[styles.input, { backgroundColor: colors.inputBg, color: colors.text }]} placeholder="0.00" placeholderTextColor={colors.subText} keyboardType="decimal-pad" value={limit} onChangeText={setLimit} />
          <TouchableOpacity style={styles.sendBtn} onPress={submit}><Text style={styles.sendBtnText}>{t('save')}</Text></TouchableOpacity>

          {Object.keys(budgets || {}).map((key) => {
            const cc = CATEGORIES[key] || CATEGORIES.transfer;
            return (
              <View key={key} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderColor: colors.borderColor, paddingTop: 14, marginTop: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <Ionicons name={cc.icon} size={18} color={cc.color} style={{ marginRight: 10 }} />
                  <Text style={{ color: colors.text, fontWeight: '600' }}>{t(cc.tkey)}</Text>
                  <Text style={{ color: colors.subText, marginLeft: 10 }}>{currency}{fmt(budgets[key] * RATES[currency])}</Text>
                </View>
                <TouchableOpacity onPress={() => onRemove(key)}><Text style={{ color: '#FF4757', fontWeight: '600' }}>{t('removeBudget')}</Text></TouchableOpacity>
              </View>
            );
          })}
          <View style={{ height: 30 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const RecurringModal = ({ visible, recurring, currency, colors, onClose, onAdd, onToggle, onDelete, t }) => {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [cat, setCat] = useState('bills');
  const cats = ['bills', 'food', 'shopping', 'transfer'];
  const submit = () => { onAdd(name, amount, cat); setName(''); setAmount(''); };

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
        <ScrollView style={[styles.modalContent, { backgroundColor: colors.cardBg }]} keyboardShouldPersistTaps="handled">
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t('recurring')}</Text>
            <TouchableOpacity onPress={onClose}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
          </View>
          <TextInput style={[styles.input, { backgroundColor: colors.inputBg, color: colors.text }]} placeholder={t('merchant')} placeholderTextColor={colors.subText} value={name} onChangeText={setName} />
          <TextInput style={[styles.input, { backgroundColor: colors.inputBg, color: colors.text }]} placeholder={`${t('amount')} (${currency})`} placeholderTextColor={colors.subText} keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            {cats.map((c) => {
              const cc = CATEGORIES[c];
              const active = cat === c;
              return (
                <TouchableOpacity key={c} onPress={() => setCat(c)} style={[styles.catChip, { backgroundColor: active ? cc.color + '25' : colors.inputBg, borderColor: active ? cc.color : 'transparent' }]}>
                  <Ionicons name={cc.icon} size={16} color={cc.color} />
                  <Text style={{ color: colors.text, marginLeft: 6, fontSize: 13 }}>{t(cc.tkey)}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <TouchableOpacity style={[styles.sendBtn, { marginTop: 6 }]} onPress={submit}><Text style={styles.sendBtnText}>{t('addRecurring')}</Text></TouchableOpacity>

          {(!recurring || recurring.length === 0) ? (
            <Text style={{ color: colors.subText, textAlign: 'center', marginTop: 20 }}>{t('noRecurring')}</Text>
          ) : (
            recurring.map((r) => {
              const cc = CATEGORIES[r.category] || CATEGORIES.bills;
              return (
                <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderColor: colors.borderColor, paddingTop: 14, marginTop: 14, opacity: r.active ? 1 : 0.5 }}>
                  <View style={[styles.tIcon, { backgroundColor: cc.color + '20', width: 42, height: 42 }]}>
                    <Ionicons name={cc.icon} size={20} color={cc.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontWeight: '600' }} numberOfLines={1}>{r.name}</Text>
                    <Text style={{ color: colors.subText, fontSize: 12, marginTop: 2 }}>
                      {currency}{fmt(r.amountBase * RATES[currency])} · {t('everyMonth')} · {t('nextDue')} {new Date(r.nextDue).toLocaleDateString()}
                    </Text>
                  </View>
                  <Switch trackColor={{ false: '#767577', true: '#6C63FF' }} value={r.active} onValueChange={() => onToggle(r.id)} />
                  <TouchableOpacity onPress={() => onDelete(r.id)} style={{ marginLeft: 8 }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name="trash-outline" size={20} color="#FF4757" />
                  </TouchableOpacity>
                </View>
              );
            })
          )}
          <View style={{ height: 30 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// mode: 'set' (create/confirm a new PIN) or 'verify' (check against currentPin)
const PinModal = ({ visible, currentPin, colors, onClose, onSet, onRemove, onVerified, mode = 'set', t }) => {
  const [step, setStep] = useState('enter');
  const [first, setFirst] = useState('');
  const [entry, setEntry] = useState('');

  useEffect(() => {
    if (visible) { setStep('enter'); setFirst(''); setEntry(''); }
  }, [visible]);

  const press = (d) => {
    if (entry.length >= 4) return;
    const next = entry + d;
    setEntry(next);
    buzz('light');
    if (next.length === 4) {
      setTimeout(() => {
        if (mode === 'verify') {
          if (next === currentPin) { buzz('success'); onVerified && onVerified(); }
          else { buzz('error'); Alert.alert('GertiPay', t('pinWrong')); setEntry(''); }
        } else if (step === 'enter') {
          setFirst(next); setEntry(''); setStep('confirm');
        } else {
          if (next === first) { onSet(next); Alert.alert('GertiPay', t('pinSet')); onClose(); }
          else { buzz('error'); Alert.alert('GertiPay', t('pinMismatch')); setEntry(''); setFirst(''); setStep('enter'); }
        }
      }, 120);
    }
  };
  const back = () => setEntry((e) => e.slice(0, -1));

  const label = mode === 'verify' ? t('enterPin') : step === 'enter' ? t('createPin') : t('confirmPin');
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'];

  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.modalCenterOverlay}>
        <View style={[styles.modalCenterContent, { backgroundColor: colors.cardBg, alignItems: 'center' }]}>
          <Text style={[styles.modalTitle, { color: colors.text }]}>{label}</Text>
          <View style={{ flexDirection: 'row', marginVertical: 20 }}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={{ width: 16, height: 16, borderRadius: 8, marginHorizontal: 8, backgroundColor: i < entry.length ? '#6C63FF' : colors.inputBg }} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: 240, justifyContent: 'center' }}>
            {keys.map((k, idx) => {
              if (k === '') return <View key={idx} style={styles.pinKey} />;
              if (k === 'back') return (
                <TouchableOpacity key={idx} style={styles.pinKey} onPress={back}><Ionicons name="backspace-outline" size={26} color={colors.text} /></TouchableOpacity>
              );
              return (
                <TouchableOpacity key={idx} style={[styles.pinKey, { backgroundColor: colors.inputBg }]} onPress={() => press(k)}>
                  <Text style={{ color: colors.text, fontSize: 24, fontWeight: '600' }}>{k}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {mode === 'set' && currentPin ? (
            <TouchableOpacity style={{ marginTop: 16 }} onPress={() => { onRemove(); onClose(); }}><Text style={{ color: '#FF4757', fontWeight: '600' }}>{t('removePin')}</Text></TouchableOpacity>
          ) : null}
          <TouchableOpacity style={{ marginTop: 12 }} onPress={onClose}><Text style={{ color: colors.subText }}>{t('close')}</Text></TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

// --- COMPONENTS ---
// Crisp, offline avatar: gradient circle with the user's initials (vector — sharp at any size)
const Avatar = ({ name, size = 45, ring = 0, ringColor = 'transparent', style }) => {
  const initials = (name || 'GertiPay')
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <LinearGradient
      colors={['#7B74FF', '#4B43C9']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ width: size, height: size, borderRadius: size / 2, justifyContent: 'center', alignItems: 'center', borderWidth: ring, borderColor: ringColor }, style]}
    >
      <Text style={{ color: '#FFF', fontWeight: '800', fontSize: size * 0.4, letterSpacing: 0.5 }}>{initials}</Text>
    </LinearGradient>
  );
};

// Gold EMV-style card chip, drawn with gradients + views (no network, stays crisp)
const CardChip = () => (
  <LinearGradient colors={['#FCE9A8', '#E7C15A', '#B8860B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chip}>
    <View style={styles.chipGrid}>
      <View style={styles.chipHLine} />
      <View style={styles.chipVLine} />
      <View style={styles.chipCenter} />
    </View>
  </LinearGradient>
);

const ActionButton = ({ icon, label, color, onPress, colors, dimmed }) => (
  <TouchableOpacity style={[styles.actionBtn, dimmed && { opacity: 0.4 }]} onPress={() => { buzz('light'); onPress(); }} accessibilityRole="button" accessibilityLabel={label}>
    <View style={[styles.actionIcon, { backgroundColor: color + '20' }]}>
      <Ionicons name={icon} size={22} color={color} />
    </View>
    <Text style={[styles.actionLabel, { color: colors.subText }]}>{label}</Text>
  </TouchableOpacity>
);

const NavIcon = ({ name, active, onPress, colors }) => (
  <TouchableOpacity onPress={() => { buzz('light'); onPress(); }} style={styles.navItem}>
    <Ionicons name={name} size={24} color={active ? '#6C63FF' : colors.subText} />
    {active && <View style={styles.activeDot} />}
  </TouchableOpacity>
);

// --- STYLES ---
const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: Constants.statusBarHeight },
  contentContainer: { flex: 1 },
  scrollContent: { padding: 20 },
  loginContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  loginBrand: { fontSize: 40, fontWeight: 'bold', marginBottom: 5 },
  loginSub: { color: '#a4b0be', fontSize: 16, marginBottom: 50 },
  loginBtn: { backgroundColor: '#6C63FF', padding: 18, borderRadius: 15, width: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  loginBtnText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  loginSecondaryBtn: { padding: 16, borderRadius: 15, width: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 12, borderWidth: 1.5, borderColor: '#6C63FF' },
  loginSecondaryText: { color: '#6C63FF', fontSize: 16, fontWeight: 'bold' },
  demoHint: { color: '#a4b0be', fontSize: 12, marginTop: 24 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  brandName: { fontSize: 26, fontWeight: 'bold', letterSpacing: 1 },
  greeting: { fontSize: 14, marginTop: 4 },
  profileImg: { width: 45, height: 45, borderRadius: 22.5, borderWidth: 2 },
  chip: { width: 48, height: 36, borderRadius: 8, padding: 4 },
  chipGrid: { flex: 1, borderRadius: 4, borderWidth: 1, borderColor: 'rgba(90,60,0,0.35)', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  chipHLine: { position: 'absolute', left: -1, right: -1, height: 1, backgroundColor: 'rgba(90,60,0,0.35)' },
  chipVLine: { position: 'absolute', top: -1, bottom: -1, width: 1, backgroundColor: 'rgba(90,60,0,0.35)' },
  chipCenter: { width: 16, height: 13, borderRadius: 3, borderWidth: 1, borderColor: 'rgba(90,60,0,0.45)', backgroundColor: 'rgba(255,255,255,0.18)' },
  badge: { position: 'absolute', top: -4, right: -6, backgroundColor: '#FF4757', borderRadius: 9, minWidth: 18, height: 18, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#FFF', fontSize: 10, fontWeight: 'bold' },
  card: { width: '100%', height: 200, borderRadius: 25, padding: 25, justifyContent: 'space-between', shadowColor: '#6C63FF', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 10, marginBottom: 25 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 16 },
  balance: { color: '#FFF', fontSize: 36, fontWeight: 'bold' },
  netWorth: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 2 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardNum: { color: 'rgba(255,255,255,0.8)', fontSize: 16, letterSpacing: 2 },
  cardExp: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  frozenBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FF475720', borderColor: '#FF4757', borderWidth: 1, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, marginBottom: 18 },
  frozenBannerText: { color: '#FF4757', fontWeight: '700', fontSize: 13 },
  actionBtn: { alignItems: 'center' },
  actionIcon: { width: 55, height: 55, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  actionLabel: { fontSize: 12, fontWeight: '600' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, marginBottom: 15 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold' },
  coinCard: { width: 150, height: 160, borderRadius: 20, padding: 15, marginRight: 15, justifyContent: 'space-between' },
  coinIconWrapper: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  coinSymbol: { fontSize: 12, fontWeight: 'bold' },
  coinName: { fontSize: 16, fontWeight: 'bold' },
  searchBar: { flexDirection: 'row', alignItems: 'center', borderRadius: 15, paddingHorizontal: 15, height: 46, marginBottom: 12 },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 15 },
  filterRow: { flexDirection: 'row', marginBottom: 15 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginRight: 10 },
  transactionList: { borderRadius: 25, padding: 10 },
  transactionItem: { flexDirection: 'row', alignItems: 'center', padding: 15, borderBottomWidth: 1 },
  tIcon: { width: 45, height: 45, borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  tInfo: { flex: 1 },
  tTitle: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  tDate: { color: '#a4b0be', fontSize: 12 },
  tAmount: { fontSize: 16, fontWeight: 'bold' },
  pageTitle: { fontSize: 30, fontWeight: 'bold', marginBottom: 20 },
  summaryCard: { width: '48%', borderRadius: 20, padding: 18 },
  summaryLabel: { fontSize: 13, marginTop: 8 },
  summaryValue: { fontSize: 20, fontWeight: 'bold', marginTop: 4 },
  chartContainer: { borderRadius: 25, padding: 20, alignItems: 'center', marginBottom: 20 },
  chartTitle: { marginBottom: 20, alignSelf: 'flex-start' },
  chartBars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', width: '100%', height: 110 },
  barWrapper: { alignItems: 'center', flex: 1 },
  bar: { width: 14, borderRadius: 7, marginBottom: 8 },
  barLabel: { fontSize: 12 },
  profileHeader: { alignItems: 'center', marginBottom: 30 },
  bigProfileImg: { width: 100, height: 100, borderRadius: 50, marginBottom: 15 },
  bigUsername: { fontSize: 24, fontWeight: 'bold' },
  subUsername: { fontSize: 14, marginBottom: 15 },
  editProfileBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  editProfileText: { fontWeight: '600' },
  settingsGroup: { borderRadius: 25, padding: 10, marginBottom: 25 },
  settingItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15, borderBottomWidth: 1 },
  settingLeft: { flexDirection: 'row', alignItems: 'center' },
  iconBox: { width: 35, height: 35, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  settingItemText: { fontSize: 16 },
  logoutBtn: { width: '100%', padding: 15, borderRadius: 20, borderWidth: 1, borderColor: '#FF4757', alignItems: 'center' },
  logoutText: { color: '#FF4757', fontWeight: 'bold', fontSize: 16 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, maxHeight: '88%' },
  modalCenterOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
  modalCenterContent: { borderRadius: 25, padding: 25, width: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 15 },
  inputLabel: { color: '#a4b0be', fontSize: 14, marginBottom: 10, marginTop: 10 },
  input: { padding: 15, borderRadius: 15, fontSize: 16, marginBottom: 10 },
  quickChip: { paddingVertical: 10, borderRadius: 12, alignItems: 'center', width: '23%' },
  catChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, marginRight: 10, borderWidth: 1.5 },
  segment: { flexDirection: 'row', borderRadius: 14, padding: 4, marginBottom: 18 },
  segmentBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  notifRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1 },
  sendBtn: { backgroundColor: '#6C63FF', padding: 18, borderRadius: 20, alignItems: 'center', marginTop: 20 },
  sendBtnText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  assetBtn: { width: '48%', padding: 15, borderRadius: 15, borderWidth: 2, alignItems: 'center' },
  goalActionBtn: { width: 46, height: 46, borderRadius: 14, backgroundColor: '#6C63FF', justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
  pinKey: { width: 64, height: 64, borderRadius: 32, margin: 8, justifyContent: 'center', alignItems: 'center' },
  bottomNav: { position: 'absolute', bottom: 25, left: 20, right: 20, height: 70, borderRadius: 35, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.5, shadowRadius: 20, elevation: 10 },
  navItem: { alignItems: 'center', justifyContent: 'center', height: '100%' },
  activeDot: { position: 'absolute', bottom: 10, width: 4, height: 4, borderRadius: 2, backgroundColor: '#6C63FF' },
  fab: { width: 60, height: 60, backgroundColor: '#6C63FF', borderRadius: 30, justifyContent: 'center', alignItems: 'center', top: -15, shadowColor: '#6C63FF', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 10, elevation: 10 },
});