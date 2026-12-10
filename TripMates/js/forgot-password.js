import { supabase } from './supabase.js';

const form = document.getElementById('forgotPasswordForm');
const emailStep = document.getElementById('emailStep');
const passwordStep = document.getElementById('passwordStep');
const message = document.getElementById('forgotMessage');

const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
const isRecovery = params.get('type') === 'recovery';

if (isRecovery) {
  emailStep.classList.add('hidden');
  passwordStep.classList.remove('hidden');
  message.textContent = 'Enter your new password below.';
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.textContent = '';
  const email = document.getElementById('forgotEmail').value.trim();

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + window.location.pathname
    });
    if (error) throw error;
    message.textContent = 'Password reset link sent. Please check your email.';
  } catch (error) {
    console.error('Password reset error:', error);
    message.textContent = error.message || 'Could not send reset email.';
  }
});

document.getElementById('resetPasswordButton').addEventListener('click', async () => {
  const password = document.getElementById('newPassword').value;
  const confirm = document.getElementById('confirmNewPassword').value;

  if (password.length < 8) {
    message.textContent = 'Password must be at least 8 characters.';
    return;
  }
  if (password !== confirm) {
    message.textContent = 'Passwords do not match.';
    return;
  }

  try {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    message.textContent = 'Password updated successfully. You can now sign in.';
    await supabase.auth.signOut();
    setTimeout(() => { window.location.href = 'index.html'; }, 1200);
  } catch (error) {
    console.error('Password update error:', error);
    message.textContent = error.message || 'Could not update password. Open the reset link again.';
  }
});
