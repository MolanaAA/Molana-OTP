import { MolanaOTP } from '../src/index';

// Basic usage example
console.log('=== Molana OTP Basic Usage Example ===\n');

// Create an OTP instance
const otp = new MolanaOTP('my-secret-key');

// Generate an OTP token
console.log('1. Generating OTP token...');
const token = otp.generate({
  expiryMinutes: 5,
  issuer: 'example-app',
  subject: 'user@example.com'
});

console.log('Generated token:', token);

// Get token information
console.log('\n2. Extracting token information...');
const tokenInfo = otp.getTokenInfo(token);
if (tokenInfo) {
  console.log('OTP Code:', tokenInfo.code);
  console.log('Issued at:', new Date(tokenInfo.issuedAt).toISOString());
  console.log('Expires at:', new Date(tokenInfo.expiresAt).toISOString());
  console.log('Issuer:', tokenInfo.issuer);
  console.log('Subject:', tokenInfo.subject);
}

// Verify the OTP
console.log('\n3. Verifying OTP...');
const verificationResult = otp.verify(token, tokenInfo!.code);
console.log('Verification result:', verificationResult);

// Test with wrong code
console.log('\n4. Testing with wrong code...');
const wrongCodeResult = otp.verify(token, '999999');
console.log('Wrong code result:', wrongCodeResult);

// Check if token is expired
console.log('\n5. Checking token expiry...');
console.log('Is expired:', otp.isExpired(token));

console.log('\n=== Example completed ===');
