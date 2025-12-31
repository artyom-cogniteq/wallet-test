/**
 * @format
 */

import { walletService } from '../wallet';
import { NativeModules } from 'react-native';
import ReactNativeBiometrics from 'react-native-biometrics';

jest.mock('react-native', () => ({
  NativeModules: {
    WalletModule: {
      generateKeyPair: jest.fn(),
      getPublicKey: jest.fn(),
      signTransaction: jest.fn(),
      keyExists: jest.fn(),
      getNextNonce: jest.fn(),
    },
  },
}));

jest.mock('react-native-biometrics', () => {
  return jest.fn().mockImplementation(() => ({
    simplePrompt: jest.fn().mockResolvedValue({ success: true }),
  }));
});

describe('WalletService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateKeyPair', () => {
    it('should generate key pair after biometric authentication', async () => {
      const mockPublicKey = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE...';
      (NativeModules.WalletModule.generateKeyPair as jest.Mock).mockResolvedValue({
        publicKey: mockPublicKey,
      });

      const result = await walletService.generateKeyPair();

      expect(result.publicKey).toBe(mockPublicKey);
      expect(NativeModules.WalletModule.generateKeyPair).toHaveBeenCalledTimes(1);
    });

    it('should throw error if biometric authentication fails', async () => {
      const rnBiometrics = new ReactNativeBiometrics();
      (rnBiometrics.simplePrompt as jest.Mock).mockResolvedValue({ success: false });

      await expect(walletService.generateKeyPair()).rejects.toThrow(
        'Authentication cancelled or failed',
      );
    });

    it('should throw error if native module fails', async () => {
      (NativeModules.WalletModule.generateKeyPair as jest.Mock).mockRejectedValue(
        new Error('Native error'),
      );

      await expect(walletService.generateKeyPair()).rejects.toThrow();
    });
  });

  describe('getPublicKey', () => {
    it('should return public key from native module', async () => {
      const mockPublicKey = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE...';
      (NativeModules.WalletModule.getPublicKey as jest.Mock).mockResolvedValue(mockPublicKey);

      const result = await walletService.getPublicKey();

      expect(result).toBe(mockPublicKey);
      expect(NativeModules.WalletModule.getPublicKey).toHaveBeenCalledTimes(1);
    });

    it('should throw error if native module fails', async () => {
      (NativeModules.WalletModule.getPublicKey as jest.Mock).mockRejectedValue(
        new Error('Key not found'),
      );

      await expect(walletService.getPublicKey()).rejects.toThrow();
    });
  });

  describe('signTransaction', () => {
    const validTransaction = {
      amount: '100.50',
      currency: 'USD',
      nonce: 1,
    };

    it('should sign transaction after biometric authentication', async () => {
      const mockSignature = 'MEQCIH...';
      (NativeModules.WalletModule.signTransaction as jest.Mock).mockResolvedValue(mockSignature);

      const result = await walletService.signTransaction(validTransaction);

      expect(result).toBe(mockSignature);
      expect(NativeModules.WalletModule.signTransaction).toHaveBeenCalledWith({
        amount: '100.50',
        currency: 'USD',
        nonce: 1,
      });
    });

    it('should throw error if transaction is missing amount', async () => {
      await expect(
        walletService.signTransaction({
          currency: 'USD',
          nonce: 1,
        } as any),
      ).rejects.toThrow('Transaction must have amount');
    });

    it('should throw error if transaction is missing currency', async () => {
      await expect(
        walletService.signTransaction({
          amount: '100.50',
          nonce: 1,
        } as any),
      ).rejects.toThrow('Transaction must have amount');
    });

    it('should throw error if transaction is missing nonce', async () => {
      await expect(
        walletService.signTransaction({
          amount: '100.50',
          currency: 'USD',
        } as any),
      ).rejects.toThrow('Transaction must have amount');
    });

    it('should throw error if amount is not positive', async () => {
      await expect(
        walletService.signTransaction({
          amount: '-100.50',
          currency: 'USD',
          nonce: 1,
        }),
      ).rejects.toThrow('Amount must be a positive number');
    });

    it('should throw error if amount is zero', async () => {
      await expect(
        walletService.signTransaction({
          amount: '0',
          currency: 'USD',
          nonce: 1,
        }),
      ).rejects.toThrow('Amount must be a positive number');
    });

    it('should throw error if amount has more than 18 decimal places', async () => {
      await expect(
        walletService.signTransaction({
          amount: '100.1234567890123456789',
          currency: 'USD',
          nonce: 1,
        }),
      ).rejects.toThrow('Amount cannot have more than 18 decimal places');
    });

    it('should throw error if biometric authentication fails', async () => {
      const rnBiometrics = new ReactNativeBiometrics();
      (rnBiometrics.simplePrompt as jest.Mock).mockResolvedValue({ success: false });

      await expect(walletService.signTransaction(validTransaction)).rejects.toThrow(
        'Authentication cancelled or failed',
      );
    });

    it('should throw error if native module fails', async () => {
      (NativeModules.WalletModule.signTransaction as jest.Mock).mockRejectedValue(
        new Error('Invalid nonce'),
      );

      await expect(walletService.signTransaction(validTransaction)).rejects.toThrow();
    });
  });

  describe('keyExists', () => {
    it('should return true if key exists', async () => {
      (NativeModules.WalletModule.keyExists as jest.Mock).mockResolvedValue(true);

      const result = await walletService.keyExists();

      expect(result).toBe(true);
      expect(NativeModules.WalletModule.keyExists).toHaveBeenCalledTimes(1);
    });

    it('should return false if key does not exist', async () => {
      (NativeModules.WalletModule.keyExists as jest.Mock).mockResolvedValue(false);

      const result = await walletService.keyExists();

      expect(result).toBe(false);
    });
  });

  describe('getNextNonce', () => {
    it('should return next nonce from native module', async () => {
      (NativeModules.WalletModule.getNextNonce as jest.Mock).mockResolvedValue(5);

      const result = await walletService.getNextNonce();

      expect(result).toBe(5);
      expect(NativeModules.WalletModule.getNextNonce).toHaveBeenCalledTimes(1);
    });

    it('should floor nonce value', async () => {
      (NativeModules.WalletModule.getNextNonce as jest.Mock).mockResolvedValue(5.7);

      const result = await walletService.getNextNonce();

      expect(result).toBe(5);
    });
  });
});

