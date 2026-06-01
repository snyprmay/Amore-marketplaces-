
export class CryptoService {
  private static instance: CryptoService;
  private keyPair: CryptoKeyPair | null = null;
  private publicKeyBase64: string | null = null;

  private constructor() {}

  public static getInstance(): CryptoService {
    if (!CryptoService.instance) {
      CryptoService.instance = new CryptoService();
    }
    return CryptoService.instance;
  }

  async initKeys(userId: number) {
    const storedPrivateKey = localStorage.getItem(`amore_priv_${userId}`);
    const storedPublicKey = localStorage.getItem(`amore_pub_${userId}`);

    if (storedPrivateKey && storedPublicKey) {
      // Reconstitute keys
      try {
        const privBuf = this.base64ToArrayBuffer(storedPrivateKey);
        const pubBuf = this.base64ToArrayBuffer(storedPublicKey);
        
        const privateKey = await window.crypto.subtle.importKey(
          "pkcs8",
          privBuf,
          { name: "RSA-OAEP", hash: "SHA-256" },
          true,
          ["decrypt"]
        );
        
        const publicKey = await window.crypto.subtle.importKey(
          "spki",
          pubBuf,
          { name: "RSA-OAEP", hash: "SHA-256" },
          true,
          ["encrypt"]
        );

        this.keyPair = { publicKey, privateKey };
        this.publicKeyBase64 = storedPublicKey;
        return storedPublicKey;
      } catch (e) {
        console.error("Error importing keys:", e);
      }
    }

    // Generate new keys
    this.keyPair = await window.crypto.subtle.generateKey(
      {
        name: "RSA-OAEP",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["encrypt", "decrypt"]
    );

    const exportedPriv = await window.crypto.subtle.exportKey("pkcs8", this.keyPair.privateKey);
    const exportedPub = await window.crypto.subtle.exportKey("spki", this.keyPair.publicKey);

    const privBase64 = this.arrayBufferToBase64(exportedPriv);
    const pubBase64 = this.arrayBufferToBase64(exportedPub);

    localStorage.setItem(`amore_priv_${userId}`, privBase64);
    localStorage.setItem(`amore_pub_${userId}`, pubBase64);

    this.publicKeyBase64 = pubBase64;
    return pubBase64;
  }

  async encrypt(text: string, otherPublicKeyBase64: string): Promise<string> {
    if (!text) return text;
    try {
      const otherPubBuf = this.base64ToArrayBuffer(otherPublicKeyBase64);
      const otherPublicKey = await window.crypto.subtle.importKey(
        "spki",
        otherPubBuf,
        { name: "RSA-OAEP", hash: "SHA-256" },
        true,
        ["encrypt"]
      );

      const encoded = new TextEncoder().encode(text);
      const encrypted = await window.crypto.subtle.encrypt(
        { name: "RSA-OAEP" },
        otherPublicKey,
        encoded
      );

      return this.arrayBufferToBase64(encrypted);
    } catch (e) {
      console.error("Encryption error:", e);
      return text;
    }
  }

  async decrypt(encryptedBase64: string): Promise<string> {
    if (!this.keyPair?.privateKey || !encryptedBase64) return encryptedBase64;
    try {
      const encryptedBuf = this.base64ToArrayBuffer(encryptedBase64);
      const decrypted = await window.crypto.subtle.decrypt(
        { name: "RSA-OAEP" },
        this.keyPair.privateKey,
        encryptedBuf
      );

      return new TextDecoder().decode(decrypted);
    } catch (e) {
      console.error("Decryption error. Might be an old or unencrypted message.", e);
      return encryptedBase64;
    }
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binaryString = window.atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }
}

export const cryptoService = CryptoService.getInstance();
