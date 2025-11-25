import { Resend } from 'resend';
import cron from "node-cron";
import fs from "fs";

const resend = new Resend("re_ea61GHHz_9CTWuvgF9p28vva8DDMjCzod");

// Tarih formatını Date'e çevir
function parseDate(str) {
  const [day, month, year] = str.split("/");
  return new Date(`${year}-${month}-${day}`);
}

// MAİL GÖNDERME FONKSİYONU
async function sendMail(to, subject, html) {
  try {
    await resend.emails.send({
      from: "onboarding@resend.dev",
      to,
      subject,
      html
    });
    console.log("Mail gönderildi:", to);
  } catch (e) {
    console.log("Mail hata:", e);
  }
}

// GÜNLÜK KONTROL
function checkDates() {
  const raw = fs.readFileSync("data.json", "utf8");
  const items = JSON.parse(raw);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  items.forEach(item => {
    const bakimTarihi = parseDate(item.date);
    const diffTime = bakimTarihi - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // 1) TARİH GEÇTİYSE
    if (diffDays < 0) {
      sendMail(
        item.email,
        `${item.name} • Bakım Tarihiniz Gecikmiştir`,
        `
        <h2>${item.name}</h2>
        <p>Bakım tarihiniz <strong>${item.date}</strong> tarihinde idi.</p>
        <p style="color:red;"><strong>Bakım tarihiniz gecikmiştir.</strong></p>
        `
      );
      return;
    }

    // 2) TARİHE 7 GÜNDEN AZ KALDIYSA -> HER GÜN MAIL
    if (diffDays <= 7) {
      sendMail(
        item.email,
        `${item.name} • Bakım Tarihiniz Yaklaşıyor`,
        `
        <h2>${item.name}</h2>
        <p>Bakım tarihiniz: <strong>${item.date}</strong></p>
        <p>Kalan gün: <strong>${diffDays}</strong></p>
        <p>Lütfen bakım hazırlıklarınızı yapınız.</p>
        `
      );
      return;
    }
  });
}

// CRON: Her gün saat 09:00
cron.schedule("0 9 * * *", () => {
  console.log("Günlük bakım kontrolü çalıştı.");
  checkDates();
});

// Sunucu
console.log("Otomatik bakım mail sistemi çalışıyor...");
checkDates();
