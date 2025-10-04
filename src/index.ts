/**
 * Interface for OTP token payload
 */
export interface OTPPayload {
  code: string;
  issuedAt: number;
  expiresAt: number;
  issuer?: string;
  subject?: string;
}

/**
 * Interface for OTP generation options
 */
export interface OTPOptions {
  expiryMinutes?: number;
  issuer?: string;
  subject?: string;
  secret?: string;
}

/**
 * Interface for OTP verification result
 */
export interface OTPVerificationResult {
  valid: boolean;
  expired: boolean;
  invalidCode: boolean;
  error?: string;
}

/**
 * Molana OTP - A secure OTP generator with JWT-like expiry functionality
 */
export class MolanaOTP {
  private readonly defaultExpiryMinutes: number = 5;
  private readonly codeLength: number = 6;
  private readonly secret: string;

  constructor(secret?: string) {
    this.secret = secret || this.generateSecret();
  }

  /**
   * Generate a new OTP token
   * @param options - OTP generation options
   * @returns Base64 encoded OTP token
   */
  public generate(options: OTPOptions = {}): string {
    const {
      expiryMinutes = this.defaultExpiryMinutes,
      issuer = 'molana-otp',
      subject = 'user'
    } = options;

    const code = this.generateCode();
    const now = Date.now();
    const expiresAt = now + (expiryMinutes * 60 * 1000);

    const payload: OTPPayload = {
      code,
      issuedAt: now,
      expiresAt,
      issuer,
      subject
    };

    return this.encodeToken(payload);
  }

  /**
   * Verify an OTP token
   * @param token - Base64 encoded OTP token
   * @param providedCode - The code provided by the user
   * @returns Verification result
   */
  public verify(token: string, providedCode: string): OTPVerificationResult {
    try {
      const payload = this.decodeToken(token);
      
      if (!payload) {
        return {
          valid: false,
          expired: false,
          invalidCode: true,
          error: 'Invalid token format'
        };
      }

      const now = Date.now();
      const isExpired = now > payload.expiresAt;
      const isCodeValid = payload.code === providedCode;

      if (isExpired) {
        return {
          valid: false,
          expired: true,
          invalidCode: false,
          error: 'Token has expired'
        };
      }

      if (!isCodeValid) {
        return {
          valid: false,
          expired: false,
          invalidCode: true,
          error: 'Invalid code'
        };
      }

      return {
        valid: true,
        expired: false,
        invalidCode: false
      };
    } catch (error) {
      return {
        valid: false,
        expired: false,
        invalidCode: true,
        error: 'Token verification failed'
      };
    }
  }

  /**
   * Get token information without verification
   * @param token - Base64 encoded OTP token
   * @returns Token payload or null if invalid
   */
  public getTokenInfo(token: string): OTPPayload | null {
    try {
      return this.decodeToken(token);
    } catch {
      return null;
    }
  }

  /**
   * Check if a token is expired
   * @param token - Base64 encoded OTP token
   * @returns True if expired, false otherwise
   */
  public isExpired(token: string): boolean {
    const payload = this.getTokenInfo(token);
    if (!payload) return true;
    return Date.now() > payload.expiresAt;
  }

  /**
   * Generate a 6-digit random code
   * @returns 6-digit code as string
   */
  private generateCode(): string {
    const min = 100000;
    const max = 999999;
    const code = Math.floor(Math.random() * (max - min + 1)) + min;
    return code.toString();
  }

  /**
   * Generate a random secret key
   * @returns Random secret string
   */
  private generateSecret(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 32; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Encode payload to Base64 token
   * @param payload - OTP payload
   * @returns Base64 encoded token
   */
  private encodeToken(payload: OTPPayload): string {
    const jsonPayload = JSON.stringify(payload);
    const encodedPayload = Buffer.from(jsonPayload).toString('base64');
    
    // Simple signature using secret (in production, use proper HMAC)
    const signature = this.createSignature(encodedPayload);
    
    return `${encodedPayload}.${signature}`;
  }

  /**
   * Decode Base64 token to payload
   * @param token - Base64 encoded token
   * @returns Decoded payload or null if invalid
   */
  private decodeToken(token: string): OTPPayload | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 2) {
        throw new Error('Invalid token format');
      }

      const [encodedPayload, signature] = parts;
      
      // Verify signature
      const expectedSignature = this.createSignature(encodedPayload);
      if (signature !== expectedSignature) {
        throw new Error('Invalid signature');
      }

      const jsonPayload = Buffer.from(encodedPayload, 'base64').toString('utf-8');
      return JSON.parse(jsonPayload) as OTPPayload;
    } catch {
      return null;
    }
  }

  /**
   * Create a simple signature for the token
   * @param payload - Base64 encoded payload
   * @returns Signature string
   */
  private createSignature(payload: string): string {
    // Simple hash-based signature (in production, use HMAC-SHA256)
    const crypto = require('crypto');
    const hash = crypto.createHash('sha256');
    hash.update(payload + this.secret);
    return hash.digest('hex').substring(0, 16);
  }
}

// Export default instance
export default MolanaOTP;
