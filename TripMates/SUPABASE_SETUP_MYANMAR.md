# Trip Mate - Supabase Setup (မြန်မာလို)

## 1. Project URL နှင့် Publishable key ထည့်ရန်

Supabase Dashboard > Project Settings > API (သို့မဟုတ် API Keys) ကိုဖွင့်ပါ။
`Project URL` နှင့် `publishable` key (သို့မဟုတ် legacy `anon` key) ကိုကူးယူပြီး `js/supabase.js` ထဲက
`YOUR_SUPABASE_PROJECT_URL` နှင့် `YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY` နေရာမှာ အစားထိုးပါ။

`service_role` / `secret` key ကို browser JavaScript ထဲ လုံးဝမထည့်ပါနှင့်။

## 2. profiles အလိုအလျောက်ဖန်တီးရန် SQL

Supabase > SQL Editor မှာ အောက်ပါ SQL ကို Run လုပ်ပါ။ Auth user အသစ်ဖန်တီးတဲ့အခါ profiles row ကို database က အလိုအလျောက်ဖန်တီးပေးပါမယ်။

```sql
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, birthday, gender, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    nullif(new.raw_user_meta_data ->> 'birthday', '')::date,
    nullif(new.raw_user_meta_data ->> 'gender', ''),
    nullif(new.raw_user_meta_data ->> 'phone', '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();
```

သတိပြုရန် - `profiles` table တွင် id, name, birthday, gender, phone columns ရှိရပါမည်။ အရင်က trigger ရှိပြီးသားဆိုရင် SQL က အဲဒီ trigger ကို အစားထိုးပါမယ်။

## 3. Email confirmation

Supabase Dashboard > Authentication > URL Configuration တွင် Site URL ကို local development အတွက် အသုံးပြုနေသော URL (ဥပမာ `http://127.0.0.1:5500`) သတ်မှတ်ပါ။ Email confirmation ဖွင့်ထားပါက Register ပြီးနောက် Email ကိုစစ်ပြီး Confirm လုပ်ရပါမယ်။

## 4. စမ်းသပ်ရန်

Live Server ဖြင့် project ကိုဖွင့်ပါ။ `create-account.html` မှာ account အသစ်ဖန်တီးပါ။ Authentication > Users တွင် user အသစ်ပေါ်လာပြီး Table Editor > profiles တွင် ထို user id နဲ့ profile row ပေါ်လာရပါမယ်။

မှတ်ချက် - `profiles` table ရဲ့ RLS policies မှာ SELECT, INSERT, UPDATE ကို authenticated user အတွက် `auth.uid() = id` စစ်ဆေးထားပါ။ Signup trigger သည် database အတွင်းက အလုပ်လုပ်သောကြောင့် email confirmation မပြီးမီလည်း profile ကို ဖန်တီးနိုင်ပါတယ်။
