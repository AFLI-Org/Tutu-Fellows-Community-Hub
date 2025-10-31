import { sendWelcomeEmail } from './lib/email-sender';

async function testEmail() {
  console.log('🚀 Starting email test...');
  
  const testData = {
    to: 'recipient@example.com', // Replace with your test email
    fullName: 'Test User',
    email: 'test@example.com',
    password: 'TestPass123!',
    userType: 'fellow',
    role: null
  };

  console.log('📧 Sending test email to:', testData.to);
  
  try {
    const result = await sendWelcomeEmail(testData);
    if (result) {
      console.log('✅ Email sent successfully!');
    } else {
      console.log('❌ Failed to send email. Check the logs above for details.');
    }
  } catch (error) {
    console.error('❌ Error sending test email:', error);
  }
}

testEmail();
