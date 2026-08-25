# نوبت‌دهی آرایشگاه — راهنمای دیپلوی رایگان

این پروژه با Vite + React ساخته شده. هیچ بک‌اندی نداره؛ همه‌چیز (نوبت‌ها، خدمات، هزینه‌ها)
توی حافظه‌ی مرورگر (state) نگه‌داری می‌شه و با هر بار رفرش صفحه ریست می‌شه — چون فقط یه
دمو/فرانت‌اند بدون دیتابیسه.

## تست محلی (اختیاری، قبل از دیپلوی)

```bash
npm install
npm run dev
```

## دیپلوی رایگان روی Vercel (پیشنهادی — ساده‌ترین راه)

1. یه ریپازیتوری جدید توی گیت‌هاب بساز و این پوشه رو داخلش push کن:
   ```bash
   git init
   git add .
   git commit -m "salon booking app"
   git branch -M main
   git remote add origin https://github.com/<username>/<repo-name>.git
   git push -u origin main
   ```
2. برو به vercel.com و با اکانت گیت‌هابت وارد شو (رایگانه، نیاز به کارت اعتباری نیست).
3. روی "Add New Project" بزن و ریپازیتوری رو انتخاب کن.
4. Vercel به‌صورت خودکار تشخیص می‌ده که Vite هست (Build Command: `vite build`,
   Output Directory: `dist`) — نیازی به تغییر تنظیمات نیست.
5. روی Deploy بزن. بعد از ۱-۲ دقیقه یه آدرس مثل `your-app.vercel.app` بهت می‌ده.

با هر push بعدی به شاخه‌ی `main`، سایت خودکار آپدیت می‌شه.

## جایگزین: Netlify

دقیقاً همین مراحل: ریپازیتوری رو به گیت‌هاب push کن، توی netlify.com وارد شو،
"Add new site" → "Import an existing project"، ریپازیتوری رو انتخاب کن.
Build command: `npm run build` — Publish directory: `dist`.

## جایگزین: بدون گیت‌هاب (دیپلوی مستقیم با یک دستور)

اگه نمی‌خوای گیت‌هاب درگیر کنی:

```bash
npm install -g vercel
npm run build
vercel deploy --prod
```

دستور بالا ازت می‌خواد با یه ایمیل/گیت‌هاب لاگین کنی و مستقیماً پوشه‌ی `dist` رو
آپلود و دیپلوی می‌کنه — بدون نیاز به ریپازیتوری.
