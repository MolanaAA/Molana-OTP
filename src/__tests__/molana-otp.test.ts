import { MolanaOTP, OTPPayload, OTPOptions, OTPVerificationResult } from '../index';

describe('MolanaOTP', () => {
  let otp: MolanaOTP;

  beforeEach(() => {
    otp = new MolanaOTP('test-secret-key');
  });

  describe('generate', () => {
    it('should generate a valid OTP token', () => {
      const token = otp.generate();
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(2);
    });

    it('should generate a 6-digit code', () => {
      const token = otp.generate();
      const payload = otp.getTokenInfo(token);
      expect(payload).toBeDefined();
      expect(payload!.code).toMatch(/^\d{6}$/);
    });

    it('should use default expiry of 5 minutes', () => {
      const token = otp.generate();
      const payload = otp.getTokenInfo(token);
      const now = Date.now();
      const expectedExpiry = now + (5 * 60 * 1000);
      
      expect(payload).toBeDefined();
      expect(payload!.expiresAt).toBeGreaterThan(now);
      expect(payload!.expiresAt).toBeLessThanOrEqual(expectedExpiry + 1000); // Allow 1 second tolerance
    });

    it('should use custom expiry time', () => {
      const customExpiryMinutes = 10;
      const token = otp.generate({ expiryMinutes: customExpiryMinutes });
      const payload = otp.getTokenInfo(token);
      const now = Date.now();
      const expectedExpiry = now + (customExpiryMinutes * 60 * 1000);
      
      expect(payload).toBeDefined();
      expect(payload!.expiresAt).toBeGreaterThan(now);
      expect(payload!.expiresAt).toBeLessThanOrEqual(expectedExpiry + 1000);
    });

    it('should include custom issuer and subject', () => {
      const options: OTPOptions = {
        issuer: 'test-app',
        subject: 'user123'
      };
      const token = otp.generate(options);
      const payload = otp.getTokenInfo(token);
      
      expect(payload).toBeDefined();
      expect(payload!.issuer).toBe('test-app');
      expect(payload!.subject).toBe('user123');
    });

    it('should generate different codes for multiple calls', () => {
      const token1 = otp.generate();
      const token2 = otp.generate();
      const payload1 = otp.getTokenInfo(token1);
      const payload2 = otp.getTokenInfo(token2);
      
      expect(payload1!.code).not.toBe(payload2!.code);
    });
  });

  describe('verify', () => {
    it('should verify a valid token and code', () => {
      const token = otp.generate();
      const payload = otp.getTokenInfo(token);
      const result = otp.verify(token, payload!.code);
      
      expect(result.valid).toBe(true);
      expect(result.expired).toBe(false);
      expect(result.invalidCode).toBe(false);
      expect(result.error).toBeUndefined();
    });

    it('should reject invalid code', () => {
      const token = otp.generate();
      const result = otp.verify(token, '123456');
      
      expect(result.valid).toBe(false);
      expect(result.expired).toBe(false);
      expect(result.invalidCode).toBe(true);
      expect(result.error).toBe('Invalid code');
    });

    it('should reject expired token', (done) => {
      const token = otp.generate({ expiryMinutes: 0.001 }); // 0.06 seconds
      
      setTimeout(() => {
        const payload = otp.getTokenInfo(token);
        const result = otp.verify(token, payload!.code);
        
        expect(result.valid).toBe(false);
        expect(result.expired).toBe(true);
        expect(result.invalidCode).toBe(false);
        expect(result.error).toBe('Token has expired');
        done();
      }, 100);
    });

    it('should reject malformed token', () => {
      const result = otp.verify('invalid.token', '123456');
      
      expect(result.valid).toBe(false);
      expect(result.expired).toBe(false);
      expect(result.invalidCode).toBe(true);
      expect(result.error).toBe('Invalid token format');
    });

    it('should reject token with invalid signature', () => {
      const token = otp.generate();
      const parts = token.split('.');
      const invalidToken = parts[0] + '.invalid-signature';
      
      const result = otp.verify(invalidToken, '123456');
      
      expect(result.valid).toBe(false);
      expect(result.expired).toBe(false);
      expect(result.invalidCode).toBe(true);
      expect(result.error).toBe('Invalid token format');
    });
  });

  describe('getTokenInfo', () => {
    it('should return token payload for valid token', () => {
      const token = otp.generate();
      const payload = otp.getTokenInfo(token);
      
      expect(payload).toBeDefined();
      expect(payload!.code).toMatch(/^\d{6}$/);
      expect(typeof payload!.issuedAt).toBe('number');
      expect(typeof payload!.expiresAt).toBe('number');
      expect(payload!.expiresAt).toBeGreaterThan(payload!.issuedAt);
    });

    it('should return null for invalid token', () => {
      const payload = otp.getTokenInfo('invalid.token');
      expect(payload).toBeNull();
    });

    it('should return null for malformed token', () => {
      const payload = otp.getTokenInfo('not-a-token');
      expect(payload).toBeNull();
    });
  });

  describe('isExpired', () => {
    it('should return false for non-expired token', () => {
      const token = otp.generate();
      expect(otp.isExpired(token)).toBe(false);
    });

    it('should return true for expired token', (done) => {
      const token = otp.generate({ expiryMinutes: 0.001 }); // 0.06 seconds
      
      setTimeout(() => {
        expect(otp.isExpired(token)).toBe(true);
        done();
      }, 100);
    });

    it('should return true for invalid token', () => {
      expect(otp.isExpired('invalid.token')).toBe(true);
    });
  });

  describe('constructor', () => {
    it('should use provided secret', () => {
      const customSecret = 'my-custom-secret';
      const customOTP = new MolanaOTP(customSecret);
      
      const token = customOTP.generate();
      expect(token).toBeDefined();
    });

    it('should generate random secret if none provided', () => {
      const otp1 = new MolanaOTP();
      const otp2 = new MolanaOTP();
      
      const token1 = otp1.generate();
      const token2 = otp2.generate();
      
      // Tokens should be different due to different secrets
      expect(token1).not.toBe(token2);
    });
  });

  describe('edge cases', () => {
    it('should handle very short expiry times', () => {
      const token = otp.generate({ expiryMinutes: 0.001 });
      const payload = otp.getTokenInfo(token);
      
      expect(payload).toBeDefined();
      expect(payload!.expiresAt).toBeGreaterThan(payload!.issuedAt);
    });

    it('should handle very long expiry times', () => {
      const token = otp.generate({ expiryMinutes: 1440 }); // 24 hours
      const payload = otp.getTokenInfo(token);
      
      expect(payload).toBeDefined();
      expect(payload!.expiresAt).toBeGreaterThan(payload!.issuedAt);
    });

    it('should handle empty string as code', () => {
      const token = otp.generate();
      const result = otp.verify(token, '');
      
      expect(result.valid).toBe(false);
      expect(result.invalidCode).toBe(true);
    });

    it('should handle special characters in issuer and subject', () => {
      const options: OTPOptions = {
        issuer: 'test-app@domain.com',
        subject: 'user@example.com'
      };
      const token = otp.generate(options);
      const payload = otp.getTokenInfo(token);
      
      expect(payload).toBeDefined();
      expect(payload!.issuer).toBe('test-app@domain.com');
      expect(payload!.subject).toBe('user@example.com');
    });
  });
});
