import { Resend } from "resend";
import cron from "node-cron";
import fs from "fs";
import express from "express";
import bodyParser from "body-parser";

const app = express();
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(".")); 

app.listen(5501, () => {
  console.log("Web sunucusu çalışıyor: http://127.0.0.1:5501");
});

// Resend
const resend = new Resend("re_PeA7bcXi_Mebc8MLv47pgfkFC3aZLwady");

// ------------------------------
// 📌 FORM POST — MAIL GÖNDERME
// ------------------------------
app.post("/form-gonder", async (req, res) => {
  const { bakim_yapan, onaylayan, firma, saat, tarih } = req.body;

  const html = `
    <div style="font-family:Arial; padding:20px;">
      <h2>Yeni Bakım Onay Formu</h2>
      <p><strong>Bakım Yapan:</strong> ${bakim_yapan}</p>
      <p><strong>Onaylayan:</strong> ${onaylayan}</p>
      <p><strong>Firma:</strong> ${firma}</p>
      <p><strong>Saat:</strong> ${saat}</p>
      <p><strong>Tarih:</strong> ${tarih}</p>
    </div>
  `;

  try {
    await resend.emails.send({
      from: "onboarding@resend.dev",
      to: "akaticaret3@gmail.com",
      subject: "Yeni Bakım Onay Formu",
      html,
    });

    console.log("Form maili gönderildi!");
    res.send("OK");
  } catch (e) {
    console.log("Mail hatası:", e);
    res.send("ERROR");
  }
});

// ------------------------------
// 📌 OTOMATİK BAKIM SİSTEMİ (aynı kaldı)
// ------------------------------

function parseDate(str) {
  const [day, month, year] = str.split("/");
  return new Date(`${year}-${month}-${day}`);
}

async function sendMail(to, subject, html) {
  try {
    await resend.emails.send({
      from: "onboarding@resend.dev",
      to,
      subject,
      html,
    });
    console.log("Mail gönderildi:", to);
  } catch (e) {
    console.log("Mail hatası:", e);
  }
}

function checkDates() {
  const raw = fs.readFileSync("data.json", "utf8");
  const items = JSON.parse(raw);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  items.forEach((item) => {
    const bakimTarihi = parseDate(item.date);
    const diffTime = bakimTarihi - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    const logoUrl = "http://127.0.0.1:5501/assets/images/logomuz.png";

    const htmlContent = `
      <div style="font-family: Arial; padding:20px;">
        <img src="${logoUrl}" style="max-width:120px;" />
        <h2>${item.name}</h2>
        <p>Bakım Tarihi: <strong>${item.date}</strong></p>
        <p>Kalan Gün: <strong>${diffDays}</strong></p>
      </div>
    `;

    if (diffDays < 0) {
      sendMail(item.email, `${item.name} • Bakım Tarihiniz Gecikti`, htmlContent);
      return;
    }

    if (diffDays <= 7) {
      sendMail(item.email, `${item.name} • Bakım Tarihiniz Yaklaşıyor`, htmlContent);
      return;
    }
  });
}

cron.schedule("0 9 * * *", () => {
  console.log("Günlük bakım kontrolü çalıştı.");
  checkDates();
});

console.log("Sistem çalışıyor...");
checkDates();
