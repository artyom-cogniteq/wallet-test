# Mobile Wallet

A React Native mobile wallet application that securely signs payment transactions locally using Android Keystore. The private key never leaves the device's secure storage, and all cryptographic operations are performed in the native layer.

## Features

- **Secure Key Management**: Private keys stored in Android Keystore (hardware-backed when available)
- **Local Transaction Signing**: All signing operations performed natively
- **Biometric Authentication**: User authentication required for key generation and transaction signing
- **Replay Protection**: Strictly increasing nonce with atomic validation
- **Mock Backend**: Simulated backend for transaction processing

## Requirements

- Node.js >= 20
- React Native 0.83.1
- Android SDK (for Android development)
- Device with screen lock enabled (PIN, pattern, or password)

## Installation

1. Install dependencies:
```bash
npm install
```

2. For Android, ensure you have Android Studio and SDK configured.

## Running the Application

### Android

1. Start Metro bundler:
```bash
npm start
```

2. In a new terminal, run:
```bash
npm run android
```

**Note**: Ensure your Android device or emulator has a screen lock (PIN, pattern, or password) enabled before running the app.

## How It Works

### Key Generation

1. Tap "Generate Key Pair"
2. Authenticate using biometrics or device PIN/password
3. A cryptographic key pair is generated in Android Keystore
4. The public key is displayed; the private key never leaves secure storage

### Transaction Signing

1. Enter transaction details:
   - **Amount**: Transaction amount (e.g., "100.50")
   - **Currency**: Currency code (e.g., "USD")
   - **Nonce**: Automatically managed (read-only)

2. Tap "Sign & Send Transaction"
3. Authenticate using biometrics or device PIN/password
4. The transaction is signed natively using the private key
5. Only the signature is returned to the JavaScript layer
6. The signed transaction is sent to the mock backend

### Security Architecture

- **Private Key**: Stored exclusively in Android Keystore, never exposed to JavaScript
- **Signing**: Performed in native Kotlin layer using ECDSA (secp256r1, SHA256)
- **Authentication**: Required for both key generation and transaction signing
- **Nonce Management**: Stored in EncryptedSharedPreferences with atomic validation
- **Replay Protection**: Backend validates nonce uniqueness

## Project Structure

```
src/
  ├── components/
  │   └── WalletApp.tsx      # Main UI component
  ├── services/
  │   └── mockBackend.ts     # Mock backend service
  ├── __tests__/
  │   ├── wallet.test.ts     # Wallet service tests
  │   └── mockBackend.test.ts # Mock backend tests
  ├── wallet.ts              # Wallet service (JS bridge)
  └── types.ts               # TypeScript type definitions

android/app/src/
  ├── main/java/com/wallettest/wallet/
  │   ├── WalletModule.kt        # React Native bridge
  │   ├── WalletKeyManager.kt    # Key management (Android Keystore)
  │   ├── TransactionSigner.kt   # Transaction signing logic
  │   └── WalletException.kt     # Custom exception handling
  └── test/java/com/wallettest/wallet/
      ├── WalletKeyManagerTest.kt    # Key manager tests
      └── TransactionSignerTest.kt   # Transaction signer tests

docs/
  ├── THREAT_MODEL.md        # Security threat analysis
  ├── TRADE_OFFS.md          # Design decisions
  └── PRODUCTION.md          # Production considerations
```

## Testing

The project includes comprehensive unit tests for both native and JavaScript layers.

### Running Tests

#### React Native (Jest)
```bash
npm test
```

Tests cover:
- `wallet.ts`: Service wrapper validation, error handling, biometric integration
- `mockBackend.ts`: Transaction validation, replay protection, error scenarios

#### Android (JUnit)
```bash
cd android
./gradlew test
```

Tests cover:
- `WalletKeyManager`: Key generation, retrieval, existence checks
- `TransactionSigner`: Transaction signing, nonce validation, canonical format, amount validation

### Test Coverage

- ✅ **Unit Tests**: Native modules (Android), JavaScript services
- ✅ **Error Handling**: Key invalidation, authentication failures, invalid inputs
- ✅ **Replay Protection**: Nonce validation, duplicate detection
- ✅ **Validation**: Amount format, transaction structure, signature verification

## Documentation

- [Threat Model](docs/THREAT_MODEL.md) - Security threats and mitigations
- [Trade-offs](docs/TRADE_OFFS.md) - Design decisions and trade-offs
- [Production](docs/PRODUCTION.md) - Production deployment considerations
