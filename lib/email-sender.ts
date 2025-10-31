/**
 * Email Sending Utility
 * Sends welcome emails with login credentials to new users
 */

import nodemailer from 'nodemailer';

interface WelcomeEmailData {
  to: string;
  fullName: string;
  email: string;
  password: string;
  userType: 'fellow' | 'staff' | 'guest';
  role: 'admin' | 'moderator' | 'super_admin' | null;
}

/**
 * Format the welcome email HTML template
 */
function getWelcomeEmailHTML(data: WelcomeEmailData): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Community Hub</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f4; padding: 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 28px;">Welcome to Community Hub</h1>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              <p style="color: #333333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                Hello <strong>${data.fullName}</strong>,
              </p>
              
              <p style="color: #333333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                Your account has been created on Community Hub! You can now access the platform and connect with fellow members.
              </p>
              
              <!-- Credentials Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8f9fa; border-radius: 6px; padding: 20px; margin: 30px 0;">
                <tr>
                  <td>
                    <p style="color: #666; font-size: 14px; margin: 0 0 15px 0; font-weight: bold;">Your Login Credentials:</p>
                    
                    <p style="color: #333; font-size: 14px; margin: 10px 0;">
                      <strong>Email:</strong><br>
                      <span style="background-color: #ffffff; padding: 8px 12px; display: inline-block; border-radius: 4px; margin-top: 5px; font-family: monospace;">${data.email}</span>
                    </p>
                    
                    <p style="color: #333; font-size: 14px; margin: 10px 0;">
                      <strong>Password:</strong><br>
                      <span style="background-color: #ffffff; padding: 8px 12px; display: inline-block; border-radius: 4px; margin-top: 5px; font-family: monospace; letter-spacing: 1px;">${data.password}</span>
                    </p>
                    
                    <p style="color: #666; font-size: 14px; margin: 10px 0;">
                      <strong>User Type:</strong> <span style="text-transform: capitalize;">${data.userType}</span>
                    </p>
                    ${data.role ? `
                    <p style="color: #666; font-size: 14px; margin: 10px 0;">
                      <strong>Additional Role:</strong> <span style="text-transform: capitalize;">${data.role.replace('_', ' ')}</span>
                    </p>
                    ` : ''}
                  </td>
                </tr>
              </table>
              
              <!-- Login Button -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 30px 0;">
                <tr>
                  <td align="center">
                    <a href="${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/auth/login" 
                       style="background-color: #667eea; color: #ffffff; padding: 14px 40px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                      Login to Community Hub
                    </a>
                  </td>
                </tr>
              </table>
              
              <!-- Security Notice -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
                <tr>
                  <td>
                    <p style="color: #856404; font-size: 13px; margin: 0; line-height: 1.5;">
                      <strong>⚠️ Security Tip:</strong> For your security, we recommend changing your password after your first login. Keep your password safe and never share it with anyone.
                    </p>
                  </td>
                </tr>
              </table>
              
              <p style="color: #666666; font-size: 14px; line-height: 1.6; margin-top: 20px;">
                If you have any questions or need assistance, please don't hesitate to reach out to our support team.
              </p>
              
              <p style="color: #666666; font-size: 14px; line-height: 1.6; margin-top: 20px;">
                Best regards,<br>
                <strong>The Community Hub Team</strong>
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f8f9fa; padding: 20px 30px; text-align: center; border-top: 1px solid #e0e0e0;">
              <p style="color: #999999; font-size: 12px; margin: 0; line-height: 1.5;">
                This email was sent to ${data.email} because an account was created for you on Community Hub.
              </p>
              <p style="color: #999999; font-size: 12px; margin: 10px 0 0 0;">
                © ${new Date().getFullYear()} Community Hub. All rights reserved.
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

/**
 * Get plain text version of the email
 */
function getWelcomeEmailText(data: WelcomeEmailData): string {
  return `
Welcome to Community Hub!

Hello ${data.fullName},

Your account has been created on Community Hub! You can now access the platform and connect with fellow members.

Your Login Credentials:
------------------------
Email: ${data.email}
Password: ${data.password}
User Type: ${data.userType}${data.role ? `\nAdditional Role: ${data.role.replace('_', ' ')}` : ''}

Login URL: ${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/auth/login

SECURITY TIP: For your security, we recommend changing your password after your first login. Keep your password safe and never share it with anyone.

If you have any questions or need assistance, please don't hesitate to reach out to our support team.

Best regards,
The Community Hub Team

---
This email was sent to ${data.email} because an account was created for you on Community Hub.
© ${new Date().getFullYear()} Community Hub. All rights reserved.
  `.trim();
}

/**
 * Send welcome email using a custom SMTP service
 * This is a placeholder - you'll need to implement your preferred email service
 */
export async function sendWelcomeEmail(data: WelcomeEmailData): Promise<boolean> {
  try {
    // Option 0: Use SMTP (Gmail, Outlook, etc.)
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      console.log('📧 [EMAIL] Attempting to send via SMTP...');
      console.log('📧 [EMAIL] SMTP Host:', process.env.SMTP_HOST);
      console.log('📧 [EMAIL] SMTP User:', process.env.SMTP_USER);
      console.log('📧 [EMAIL] FROM address:', process.env.EMAIL_FROM || process.env.SMTP_USER);
      console.log('📧 [EMAIL] TO address:', data.to);

      // Create transporter
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      // Send email
      const info = await transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.SMTP_USER,
        to: data.to,
        subject: 'Welcome to Community Hub - Your Login Credentials',
        text: getWelcomeEmailText(data),
        html: getWelcomeEmailHTML(data),
      });

      console.log('✅ Welcome email sent to', data.to, 'via SMTP');
      console.log('📧 Message ID:', info.messageId);
      return true;
    }

    // Option 1: Use Resend API (recommended)
    if (process.env.RESEND_API_KEY) {
      console.log('📧 [EMAIL DEBUG] Attempting to send via Resend...');
      console.log('📧 [EMAIL DEBUG] API Key exists:', !!process.env.RESEND_API_KEY);
      console.log('📧 [EMAIL DEBUG] API Key starts with re_:', process.env.RESEND_API_KEY?.startsWith('re_'));
      console.log('📧 [EMAIL DEBUG] FROM address:', process.env.EMAIL_FROM || 'Community Hub <noreply@communityhub.com>');
      console.log('📧 [EMAIL DEBUG] TO address:', data.to);
      
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || 'Community Hub <noreply@communityhub.com>',
          to: data.to,
          subject: 'Welcome to Community Hub - Your Login Credentials',
          html: getWelcomeEmailHTML(data),
          text: getWelcomeEmailText(data),
        }),
      });

      console.log('📧 [EMAIL DEBUG] Response status:', response.status);
      console.log('📧 [EMAIL DEBUG] Response statusText:', response.statusText);

      if (!response.ok) {
        const errorBody = await response.text();
        console.log('📧 [EMAIL DEBUG] Error response body:', errorBody);
        throw new Error(`Resend API error: ${response.statusText}`);
      }

      console.log(`✅ Welcome email sent to ${data.to} via Resend`);
      return true;
    }

    // Option 2: Use SendGrid API
    if (process.env.SENDGRID_API_KEY) {
      const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.SENDGRID_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{
            to: [{ email: data.to }],
          }],
          from: {
            email: process.env.EMAIL_FROM || 'noreply@communityhub.com',
            name: 'Community Hub',
          },
          subject: 'Welcome to Community Hub - Your Login Credentials',
          content: [
            { type: 'text/plain', value: getWelcomeEmailText(data) },
            { type: 'text/html', value: getWelcomeEmailHTML(data) },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(`SendGrid API error: ${response.statusText}`);
      }

      console.log(`✅ Welcome email sent to ${data.to} via SendGrid`);
      return true;
    }

    // Option 3: Development mode - log to console
    console.log('📧 ============================================');
    console.log('📧 WELCOME EMAIL (Development Mode)');
    console.log('📧 ============================================');
    console.log(`📧 To: ${data.to}`);
    console.log(`📧 Name: ${data.fullName}`);
    console.log(`📧 Email: ${data.email}`);
    console.log(`📧 Password: ${data.password}`);
    console.log(`📧 User Type: ${data.userType}`);
    if (data.role) console.log(`📧 Additional Role: ${data.role}`);
    console.log('📧 ============================================');
    console.log('⚠️  No email service configured. Email logged to console.');
    console.log('⚠️  To enable email sending, add RESEND_API_KEY or SENDGRID_API_KEY to .env.local');
    console.log('📧 ============================================');

    return true; // Return true in development mode so the flow continues

  } catch (error) {
    console.error('❌ Error sending welcome email:', error);
    // Log the credentials so they're not lost
    console.error('🔑 User credentials (save these):', {
      email: data.email,
      password: data.password,
      userType: data.userType,
      role: data.role,
    });
    return false;
  }
}

/**
 * Send bulk welcome emails
 */
export async function sendBulkWelcomeEmails(users: WelcomeEmailData[]): Promise<{
  successful: number;
  failed: number;
  results: Array<{ email: string; success: boolean; error?: string }>;
}> {
  const results = await Promise.allSettled(
    users.map(user => sendWelcomeEmail(user))
  );

  const emailResults = results.map((result, index) => ({
    email: users[index].to,
    success: result.status === 'fulfilled' && result.value === true,
    error: result.status === 'rejected' ? String(result.reason) : undefined,
  }));

  return {
    successful: emailResults.filter(r => r.success).length,
    failed: emailResults.filter(r => !r.success).length,
    results: emailResults,
  };
}
