<div align="center">

<img src="assets/icon.png" width="96" alt="GertiPay logo" />

# GertiPay

**The future of payments — a sleek fintech wallet built with React Native &amp; Expo.**

[![Expo](https://img.shields.io/badge/Expo-SDK%2054-000020?logo=expo&logoColor=white)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React%20Native-0.81-61DAFB?logo=react&logoColor=white)](https://reactnative.dev)
[![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS-3DDC84)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

</div>

## ✨ Overview

GertiPay is a sleek mobile wallet for sending, receiving, and swapping money and crypto. Track spending with budgets and analytics, hit savings goals, manage a virtual card with freeze and PIN, unlock with Face ID, and scan QR to pay. Fast, secure, offline-ready, in English and Albanian.

> ⚠️ Demo app — no real funds are involved.

## 🚀 Features

### 💸 Payments &amp; money
- Send, receive, top up, and swap money
- Buy / sell crypto (BTC, ETH) against a live-simulated market
- Real **QR scanner** (`expo-camera`) to pay, plus your own **"My Code"** QR
- Transaction history with search, filters, and detailed receipts

### 📊 Insights
- Spending analytics: weekly chart + spending by category
- Monthly **budgets** per category with over-spend alerts
- **Savings goals** with live progress tracking

### 💳 Card &amp; security
- Virtual card with **freeze**, show/hide details, and copy number
- **Card controls**: online payments, contactless, daily spending limit
- **Biometric unlock** (Face ID / fingerprint) and a **4-digit PIN**
- **Recurring payments** / subscriptions that auto-charge when due

### 🎨 Experience
- Light &amp; dark mode
- **English &amp; Albanian** (full i18n)
- Haptic feedback and smooth, native-feeling UI
- **100% offline** — all data stored locally (AsyncStorage), no backend

## 🛠️ Tech stack

- **React Native** 0.81 · **Expo** SDK 54
- `expo-camera`, `expo-local-authentication`, `expo-haptics`, `expo-clipboard`, `expo-linear-gradient`
- `react-native-qrcode-svg` + `react-native-svg`
- `@react-native-async-storage/async-storage` for local persistence
- `@expo/vector-icons`

## 📦 Getting started

```bash
# 1. install dependencies
npm install

# 2. start the dev server
npx expo start
```

Then scan the QR code with **Expo Go** (Android) or the **Camera app** (iOS).

## 🤖 Build an Android APK

```bash
eas login
eas build -p android --profile preview
```

EAS builds in the cloud and returns a downloadable `.apk`. The installed app runs **fully offline**.

## 📁 Project structure

```
gertipay/
├── App.js        # entire app — screens, modals, logic, styles
├── app.json      # Expo config (plugins, permissions)
├── eas.json      # EAS build profiles (APK)
├── assets/       # icons & splash
└── package.json
```

## 📄 License

Released under the [MIT License](LICENSE) © Genc Miftari.
