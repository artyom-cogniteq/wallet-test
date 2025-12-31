package com.wallettest.wallet

import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import androidx.test.core.app.ApplicationProvider
import org.junit.After
import org.junit.Before
import org.junit.Test
import org.junit.Assert.*
import org.json.JSONObject

class TransactionSignerTest {
    private lateinit var context: Context
    private lateinit var keyManager: WalletKeyManager
    private lateinit var transactionSigner: TransactionSigner

    @Before
    fun setUp() {
        context = ApplicationProvider.getApplicationContext()
        keyManager = WalletKeyManager(context)
        transactionSigner = TransactionSigner(context, keyManager)
        
        try {
            keyManager.generateKeyPair()
        } catch (e: Exception) {
        }
        
        clearEncryptedPreferences()
    }

    @After
    fun tearDown() {
        clearEncryptedPreferences()
    }

    private fun clearEncryptedPreferences() {
        try {
            val masterKey = MasterKey.Builder(context)
                .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
                .build()

            val prefs = EncryptedSharedPreferences.create(
                context,
                "wallet_prefs",
                masterKey,
                EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
                EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
            )
            prefs.edit().clear().commit()
        } catch (e: Exception) {
        }
    }

    @Test
    fun testSignTransaction_ValidTransaction_ReturnsSignature() {
        val transaction = JSONObject().apply {
            put("amount", "100.50")
            put("currency", "USD")
            put("nonce", 1L)
        }

        val signature = transactionSigner.signTransaction(transaction.toString())
        
        assertNotNull("Signature should not be null", signature)
        assertTrue("Signature should not be empty", signature.isNotEmpty())
        assertTrue("Signature should be valid Base64", signature.length >= 64)
    }

    @Test
    fun testSignTransaction_DifferentAmounts_ProduceDifferentSignatures() {
        val transaction1 = JSONObject().apply {
            put("amount", "50.25")
            put("currency", "EUR")
            put("nonce", 2L)
        }
        
        val signature1 = transactionSigner.signTransaction(transaction1.toString())
        
        val transaction2 = JSONObject().apply {
            put("amount", "50.26")
            put("currency", "EUR")
            put("nonce", 3L)
        }
        
        val signature2 = transactionSigner.signTransaction(transaction2.toString())
        
        assertNotEquals("Different amounts should produce different signatures", signature1, signature2)
    }

    @Test(expected = WalletException::class)
    fun testSignTransaction_MissingAmount_ThrowsException() {
        val transaction = JSONObject().apply {
            put("currency", "USD")
            put("nonce", 1L)
        }

        transactionSigner.signTransaction(transaction.toString())
    }

    @Test(expected = WalletException::class)
    fun testSignTransaction_MissingCurrency_ThrowsException() {
        val transaction = JSONObject().apply {
            put("amount", "100.50")
            put("nonce", 1L)
        }

        transactionSigner.signTransaction(transaction.toString())
    }

    @Test(expected = WalletException::class)
    fun testSignTransaction_MissingNonce_ThrowsException() {
        val transaction = JSONObject().apply {
            put("amount", "100.50")
            put("currency", "USD")
        }

        transactionSigner.signTransaction(transaction.toString())
    }

    @Test(expected = WalletException::class)
    fun testSignTransaction_InvalidAmount_Negative_ThrowsException() {
        val transaction = JSONObject().apply {
            put("amount", "-100.50")
            put("currency", "USD")
            put("nonce", 1L)
        }

        transactionSigner.signTransaction(transaction.toString())
    }

    @Test(expected = WalletException::class)
    fun testSignTransaction_InvalidAmount_Zero_ThrowsException() {
        val transaction = JSONObject().apply {
            put("amount", "0")
            put("currency", "USD")
            put("nonce", 1L)
        }

        transactionSigner.signTransaction(transaction.toString())
    }

    @Test(expected = WalletException::class)
    fun testSignTransaction_InvalidAmount_TooManyDecimals_ThrowsException() {
        val transaction = JSONObject().apply {
            put("amount", "100.1234567890123456789")
            put("currency", "USD")
            put("nonce", 1L)
        }

        transactionSigner.signTransaction(transaction.toString())
    }

    @Test(expected = WalletException::class)
    fun testSignTransaction_InvalidNonce_Duplicate_ThrowsException() {
        val transaction1 = JSONObject().apply {
            put("amount", "100.50")
            put("currency", "USD")
            put("nonce", 1L)
        }

        transactionSigner.signTransaction(transaction1.toString())

        val transaction2 = JSONObject().apply {
            put("amount", "200.50")
            put("currency", "USD")
            put("nonce", 1L)
        }

        transactionSigner.signTransaction(transaction2.toString())
    }

    @Test(expected = WalletException::class)
    fun testSignTransaction_InvalidNonce_LowerThanLast_ThrowsException() {
        val transaction1 = JSONObject().apply {
            put("amount", "100.50")
            put("currency", "USD")
            put("nonce", 5L)
        }

        transactionSigner.signTransaction(transaction1.toString())

        val transaction2 = JSONObject().apply {
            put("amount", "200.50")
            put("currency", "USD")
            put("nonce", 3L)
        }

        transactionSigner.signTransaction(transaction2.toString())
    }

    @Test
    fun testSignTransaction_IncreasingNonce_Succeeds() {
        val transaction1 = JSONObject().apply {
            put("amount", "100.50")
            put("currency", "USD")
            put("nonce", 1L)
        }

        val signature1 = transactionSigner.signTransaction(transaction1.toString())
        assertNotNull(signature1)

        val transaction2 = JSONObject().apply {
            put("amount", "200.50")
            put("currency", "USD")
            put("nonce", 2L)
        }

        val signature2 = transactionSigner.signTransaction(transaction2.toString())
        assertNotNull(signature2)
        assertNotEquals("Different transactions should produce different signatures", signature1, signature2)
    }

    @Test
    fun testGetLastNonce_AfterSigning_ReturnsLastNonce() {
        val transaction = JSONObject().apply {
            put("amount", "100.50")
            put("currency", "USD")
            put("nonce", 5L)
        }

        transactionSigner.signTransaction(transaction.toString())
        
        val lastNonce = transactionSigner.getLastNonce()
        assertEquals("Last nonce should be 5", 5L, lastNonce)
    }

    @Test
    fun testGetNextNonce_AfterSigning_ReturnsIncrementedNonce() {
        val transaction = JSONObject().apply {
            put("amount", "100.50")
            put("currency", "USD")
            put("nonce", 10L)
        }

        transactionSigner.signTransaction(transaction.toString())
        
        val nextNonce = transactionSigner.getNextNonce()
        assertEquals("Next nonce should be 11", 11L, nextNonce)
    }

    @Test
    fun testGetNextNonce_InitialState_ReturnsOne() {
        val nextNonce = transactionSigner.getNextNonce()
        assertEquals("Initial next nonce should be 1", 1L, nextNonce)
    }
}

