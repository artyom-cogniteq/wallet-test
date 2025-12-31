/**
 * @format
 */

import { mockBackendService } from '../services/mockBackend';
import type { TransactionRequest } from '../services/mockBackend';

describe('MockBackendService', () => {
  beforeEach(() => {
    mockBackendService.clearProcessedNonces();
  });

  describe('submitTransaction', () => {
    const createValidRequest = (nonce: number = 1): TransactionRequest => ({
      transaction: {
        amount: '100.50',
        currency: 'USD',
        nonce,
      },
      signature: 'MEQCIH...',
      publicKey: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE...',
    });

    it('should successfully process valid transaction', async () => {
      const request = createValidRequest(1);

      const response = await mockBackendService.submitTransaction(request);

      expect(response.success).toBe(true);
      expect(response.transactionId).toBeDefined();
      expect(response.transactionId).toMatch(/^tx_\d+_[a-z0-9]+$/);
      expect(response.message).toBe('Transaction processed successfully');
    });

    it('should reject transaction with missing amount', async () => {
      const request: TransactionRequest = {
        transaction: {
          currency: 'USD',
          nonce: 1,
        } as any,
        signature: 'MEQCIH...',
        publicKey: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE...',
      };

      const response = await mockBackendService.submitTransaction(request);

      expect(response.success).toBe(false);
      expect(response.error).toBe('Invalid transaction structure');
    });

    it('should reject transaction with missing currency', async () => {
      const request: TransactionRequest = {
        transaction: {
          amount: '100.50',
          nonce: 1,
        } as any,
        signature: 'MEQCIH...',
        publicKey: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE...',
      };

      const response = await mockBackendService.submitTransaction(request);

      expect(response.success).toBe(false);
      expect(response.error).toBe('Invalid transaction structure');
    });

    it('should reject transaction with missing nonce', async () => {
      const request: TransactionRequest = {
        transaction: {
          amount: '100.50',
          currency: 'USD',
        } as any,
        signature: 'MEQCIH...',
        publicKey: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE...',
      };

      const response = await mockBackendService.submitTransaction(request);

      expect(response.success).toBe(false);
      expect(response.error).toBe('Invalid transaction structure');
    });

    it('should reject transaction with negative amount', async () => {
      const request: TransactionRequest = {
        transaction: {
          amount: '-100.50',
          currency: 'USD',
          nonce: 1,
        },
        signature: 'MEQCIH...',
        publicKey: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE...',
      };

      const response = await mockBackendService.submitTransaction(request);

      expect(response.success).toBe(false);
      expect(response.error).toBe('Amount must be a positive number');
    });

    it('should reject transaction with zero amount', async () => {
      const request: TransactionRequest = {
        transaction: {
          amount: '0',
          currency: 'USD',
          nonce: 1,
        },
        signature: 'MEQCIH...',
        publicKey: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE...',
      };

      const response = await mockBackendService.submitTransaction(request);

      expect(response.success).toBe(false);
      expect(response.error).toBe('Amount must be a positive number');
    });

    it('should reject transaction with missing signature', async () => {
      const request: TransactionRequest = {
        transaction: {
          amount: '100.50',
          currency: 'USD',
          nonce: 1,
        },
        signature: '',
        publicKey: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE...',
      };

      const response = await mockBackendService.submitTransaction(request);

      expect(response.success).toBe(false);
      expect(response.error).toBe('Signature is required');
    });

    it('should reject transaction with missing public key', async () => {
      const request: TransactionRequest = {
        transaction: {
          amount: '100.50',
          currency: 'USD',
          nonce: 1,
        },
        signature: 'MEQCIH...',
        publicKey: '',
      };

      const response = await mockBackendService.submitTransaction(request);

      expect(response.success).toBe(false);
      expect(response.error).toBe('Public key is required');
    });

    it('should reject duplicate nonce (replay attack)', async () => {
      const request1 = createValidRequest(1);
      const request2 = createValidRequest(1);

      const response1 = await mockBackendService.submitTransaction(request1);
      expect(response1.success).toBe(true);

      const response2 = await mockBackendService.submitTransaction(request2);

      expect(response2.success).toBe(false);
      expect(response2.error).toContain('Nonce 1 has already been used');
      expect(response2.error).toContain('replay attack detected');
    });

    it('should accept different nonces', async () => {
      const request1 = createValidRequest(1);
      const request2 = createValidRequest(2);

      const response1 = await mockBackendService.submitTransaction(request1);
      const response2 = await mockBackendService.submitTransaction(request2);

      expect(response1.success).toBe(true);
      expect(response2.success).toBe(true);
      expect(response1.transactionId).not.toBe(response2.transactionId);
    });

    it('should reject transaction with whitespace-only signature', async () => {
      const request: TransactionRequest = {
        transaction: {
          amount: '100.50',
          currency: 'USD',
          nonce: 1,
        },
        signature: '   ',
        publicKey: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE...',
      };

      const response = await mockBackendService.submitTransaction(request);

      expect(response.success).toBe(false);
      expect(response.error).toBe('Signature cannot be empty');
    });

    it('should simulate network delay', async () => {
      const request = createValidRequest(1);
      const startTime = Date.now();

      await mockBackendService.submitTransaction(request);

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(duration).toBeGreaterThanOrEqual(400);
    });
  });

  describe('clearProcessedNonces', () => {
    it('should clear all processed nonces', async () => {
      const request1 = createValidRequest(1);
      const request2 = createValidRequest(2);

      await mockBackendService.submitTransaction(request1);
      await mockBackendService.submitTransaction(request2);

      expect(mockBackendService.getProcessedNonces()).toHaveLength(2);

      mockBackendService.clearProcessedNonces();

      expect(mockBackendService.getProcessedNonces()).toHaveLength(0);
    });

    it('should allow reusing nonces after clearing', async () => {
      const request = createValidRequest(1);

      const response1 = await mockBackendService.submitTransaction(request);
      expect(response1.success).toBe(true);

      mockBackendService.clearProcessedNonces();

      const response2 = await mockBackendService.submitTransaction(request);
      expect(response2.success).toBe(true);
    });
  });

  describe('getProcessedNonces', () => {
    it('should return empty array initially', () => {
      expect(mockBackendService.getProcessedNonces()).toEqual([]);
    });

    it('should return all processed nonces', async () => {
      await mockBackendService.submitTransaction(createValidRequest(1));
      await mockBackendService.submitTransaction(createValidRequest(2));
      await mockBackendService.submitTransaction(createValidRequest(3));

      const nonces = mockBackendService.getProcessedNonces();
      expect(nonces).toContain(1);
      expect(nonces).toContain(2);
      expect(nonces).toContain(3);
      expect(nonces).toHaveLength(3);
    });
  });
});

