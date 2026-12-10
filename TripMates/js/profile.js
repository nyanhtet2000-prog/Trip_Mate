import { supabase } from './supabase.js';

const form = document.getElementById('profileForm');
const message = document.getElementById('profileMessage');
const saveButton =
  document.getElementById('saveProfileButton');

let currentUser = null;


async function loadProfile() {

  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !user) {
    window.location.replace('index.html');
    return;
  }

  currentUser = user;

  document.getElementById('profileEmail').value =
    user.email || '';


  const { data: profile, error } = await supabase
    .from('profiles')
    .select(`
      name,
      birthday,
      gender,
      phone,
      hobbies,
      interests,
      favorite_teams
    `)
    .eq('id', user.id)
    .maybeSingle();


  if (error) {
    console.error('Profile load error:', error);

    message.textContent =
      'Could not load your profile.';

    return;
  }


  // 3. HTML input ထဲမှာ ပြမယ်
  document.getElementById('profileName').value =
    profile?.name || user.user_metadata?.name || '';

  document.getElementById('profileBirthday').value =
    profile?.birthday || user.user_metadata?.birthday || '';

  document.getElementById('profileGender').value =
    profile?.gender || user.user_metadata?.gender || '';

  document.getElementById('profilePhone').value =
    profile?.phone || user.user_metadata?.phone || '';

  document.getElementById('profileHobbies').value =
    profile?.hobbies || '';

  document.getElementById('profileInterests').value =
    profile?.interests || '';

  document.getElementById('profileTeams').value =
    profile?.favorite_teams || '';
}


// 4. Save Profile
form.addEventListener('submit', async (event) => {

  event.preventDefault();

  if (!currentUser) return;

  message.textContent = '';

  saveButton.disabled = true;
  saveButton.textContent = 'SAVING...';


  const profileData = {

    id: currentUser.id,

    name: document
      .getElementById('profileName')
      .value.trim(),

    birthday: document
      .getElementById('profileBirthday')
      .value || null,

    gender: document
      .getElementById('profileGender')
      .value || null,

    phone: document
      .getElementById('profilePhone')
      .value.trim() || null,

    hobbies: document
      .getElementById('profileHobbies')
      .value.trim() || null,

    interests: document
      .getElementById('profileInterests')
      .value.trim() || null,

    favorite_teams: document
      .getElementById('profileTeams')
      .value.trim() || null

  };


  try {

    // ကိုယ့် User ID နဲ့ပဲ Update လုပ်မယ်
    const { error } = await supabase
      .from('profiles')
      .upsert(profileData, {
        onConflict: 'id'
      });

    if (error) throw error;


    // Auth user metadata ကိုလည်း update လုပ်မယ်
    const { error: metadataError } =
      await supabase.auth.updateUser({
        data: {
          name: profileData.name,
          birthday: profileData.birthday,
          gender: profileData.gender,
          phone: profileData.phone
        }
      });

    if (metadataError) throw metadataError;


    message.textContent =
      'Your profile has been saved successfully.';

  } catch (error) {

    console.error('Profile save error:', error);

    message.textContent =
      error.message || 'Could not save your profile.';

  } finally {

    saveButton.disabled = false;

    saveButton.innerHTML =
      'SAVE PROFILE <span>→</span>';

  }

});


// Page ဖွင့်တာနဲ့ Profile ကို load လုပ်မယ်
loadProfile();
