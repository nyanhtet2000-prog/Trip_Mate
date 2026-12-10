import { supabase } from './supabase.js';

const form = document.getElementById('createAccountForm');
const message = document.getElementById('createMessage');
const submitButton = form.querySelector('button[type="submit"]');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.textContent = '';

  const name = document.getElementById('name').value.trim();
  const birthday = document.getElementById('birthday').value;
  const gender = document.getElementById('gender').value;
  const email = document.getElementById('email').value.trim().toLowerCase();
  const phone = document.getElementById('phone').value.trim();
  const password = document.getElementById('password').value;
  const confirmPassword =
    document.getElementById('confirmPassword').value;

  if (password.length < 8) {
    message.textContent =
      'Password must be at least 8 characters.';
    return;
  }

  if (password !== confirmPassword) {
    message.textContent = 'Passwords do not match.';
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = 'CREATING ACCOUNT...';

  try {
    // အရင် login session ရှိနေရင် အရင်ထွက်မယ်
    await supabase.auth.signOut();

    const { data, error } = await supabase.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          name: name,
          birthday: birthday,
          gender: gender,
          phone: phone
        }
      }
    });

    if (error) throw error;

    // Email confirmation ပိတ်ထားလို့ session ရလာရင်လည်း
    // Login စာမျက်နှာကိုပြန်သွားဖို့ sign out လုပ်မယ်
    if (data.session) {
      await supabase.auth.signOut();
    }

    sessionStorage.setItem(
      'tripMateRegistrationMessage',
      data.session
        ? 'Account created successfully. Please sign in.'
        : 'Account created. Please confirm your email, then sign in.'
    );

   
    window.location.replace('index.html?registered=1');

  } catch (error) {
    console.error('Sign up error:', error);

    message.textContent =
      error.message || 'Could not create account.';

    submitButton.disabled = false;
    submitButton.innerHTML =
      'CREATE ACCOUNT <span>→</span>';
  }
});
