import "dotenv/config";
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    type: 'OAuth2',
    user: process.env.EMAIL_USER,
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    refreshToken: process.env.REFRESH_TOKEN,
  },
});

// Verify the connection configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('Error connecting to email server:', error);
  } else {
    console.log('Email server is ready to send messages');
  }
});



// Function to send test email
const sendEmail = async (to, subject, text, html) => {
  try {
    const info = await transporter.sendMail({
      from: `"FinChronicle" <${process.env.EMAIL_USER}>`, // sender address
      to, // list of receivers
      subject, // Subject line
      text, // plain text body
      html, // html body
    });
    
  } catch (error) {
    console.error('Error sending email:', error);
  }
};

const sendRegistrationEmail = async (userEmail, name) => {

    const subject = "Welcome to FinChronicle";
    const text = `Hello ${name},\n\n Thank you for registering at FinChronicle. 
    We are excited to have you onboard!\n\nBest regards,\n The FinChronicle Team`;
    const html = `<p>Hello ${name},</p><p>Thank you for registering at FinChronicle. 
    We are excited to have you onboard!</p><p>Best regards,<br>The FinChronicle Team </p>`;

    await sendEmail(userEmail, subject, text, html);
}

const sendTransactionEmail = async(userEmail, name, amount, receiver) => {
  const subject = "Transaction Successful";
  const text = `Hello ${name},\n\n Your transaction of $${amount} to ${receiver} was successful.\n\nBest regards,\n The FinChronicle Team`;
  const html = `<p>Hello ${name},</p><p>Your transaction of $${amount} to ${receiver} was successful.</p><p>Best regards,<br>The FinChronicle Team </p>`;

  await sendEmail(userEmail, subject, text, html);
}

const sendFailedTransactionEmail = async(userEmail, name, amount, Receiver) => {
  const subject = "Transaction Failed";
  const text = `Hello ${name},\n\n Your transaction of $${amount} to ${Receiver} has failed. Please try again.\n\nBest regards,\n The FinChronicle Team`;
  const html = `<p>Hello ${name},</p><p>Your transaction of $${amount} to ${Receiver} has failed. Please try again.</p><p>Best regards,<br>The FinChronicle Team </p>`;

  await sendEmail(userEmail, subject, text, html);
}

export {sendRegistrationEmail, sendTransactionEmail, sendFailedTransactionEmail};