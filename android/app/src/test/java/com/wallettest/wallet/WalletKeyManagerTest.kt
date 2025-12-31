package com.wallettest.wallet

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import org.junit.After
import org.junit.Before
import org.junit.Test
import org.junit.Assert.*
import java.security.KeyStore

class WalletKeyManagerTest {
    private lateinit var context: Context
    private lateinit var keyManager: WalletKeyManager

    @Before
    fun setUp() {
        context = ApplicationProvider.getApplicationContext()
        keyManager = WalletKeyManager(context)
    }

    @After
    fun tearDown() {
        try {
            val keyStore = KeyStore.getInstance("AndroidKeyStore")
            keyStore.load(null)
            if (keyStore.containsAlias("wallet_private_key")) {
                keyStore.deleteEntry("wallet_private_key")
            }
        } catch (e: Exception) {
        }
    }

    @Test
    fun testGenerateKeyPair_FirstTime_Succeeds() {
        val publicKey = keyManager.generateKeyPair()
        
        assertNotNull("Public key should not be null", publicKey)
        assertEquals("Algorithm should be EC", "EC", publicKey.algorithm)
    }

    @Test
    fun testGenerateKeyPair_OverwritesExistingKey() {
        val publicKey1 = keyManager.generateKeyPair()
        val publicKey2 = keyManager.generateKeyPair()
        
        assertNotNull("First public key should not be null", publicKey1)
        assertNotNull("Second public key should not be null", publicKey2)
        assertNotEquals("New key should be different", publicKey1, publicKey2)
    }

    @Test
    fun testGetPublicKey_AfterGeneration_ReturnsPublicKey() {
        keyManager.generateKeyPair()
        
        val publicKey = keyManager.getPublicKey()
        
        assertNotNull("Public key should not be null", publicKey)
        assertEquals("Algorithm should be EC", "EC", publicKey.algorithm)
    }

    @Test(expected = WalletException::class)
    fun testGetPublicKey_WithoutGeneration_ThrowsException() {
        keyManager.getPublicKey()
    }

    @Test
    fun testKeyExists_BeforeGeneration_ReturnsFalse() {
        val exists = keyManager.keyExists()
        assertFalse("Key should not exist before generation", exists)
    }

    @Test
    fun testKeyExists_AfterGeneration_ReturnsTrue() {
        keyManager.generateKeyPair()
        
        val exists = keyManager.keyExists()
        assertTrue("Key should exist after generation", exists)
    }

    @Test
    fun testGetPublicKey_ConsistentAfterGeneration() {
        keyManager.generateKeyPair()
        
        val publicKey1 = keyManager.getPublicKey()
        val publicKey2 = keyManager.getPublicKey()
        
        assertEquals("Public key should be consistent", publicKey1, publicKey2)
    }

    @Test
    fun testPublicKeyFormat_IsValid() {
        keyManager.generateKeyPair()
        
        val publicKey = keyManager.getPublicKey()
        val encoded = publicKey.encoded
        
        assertNotNull("Public key should have encoded format", encoded)
        assertTrue("Encoded key should not be empty", encoded.isNotEmpty())
        assertTrue("Key should be in valid format", encoded.size > 0)
    }
}

