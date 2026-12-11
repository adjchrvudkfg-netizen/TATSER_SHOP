const express = require('express');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const config = require('./config');

const app = express();
app.use(express.json());

const TOKEN = config.TELEGRAM_BOT_TOKEN;
const TELEGRAM_API = `https://api.telegram.org/bot${TOKEN}`;
// Do admins ki list: pehla pehle wala admin, dusra naya admin ID (numeric)
const ADMIN_IDS = [
  8805135936,
  Number(process.env.SECOND_ADMIN_ID || config.SECOND_ADMIN_ID || 0)
].filter((id) => Number.isInteger(id) && id > 0);

function isAdmin(userId) {
  return ADMIN_IDS.includes(Number(userId));
}

async function notifyAdmins(payloadBuilder) {
  for (const adminId of ADMIN_IDS) {
    try {
      const payload = typeof payloadBuilder === 'function' ? payloadBuilder(adminId) : payloadBuilder;
      await axios.post(`${TELEGRAM_API}/sendMessage`, {
        chat_id: adminId,
        ...payload
      });
    } catch (e) {}
  }
}
const UPI_ID = "9694421148@fam";
const SUPPORT_CHANNEL = "https://t.me/adityachoudhary5";
const WEBSITE_URL = process.env.WEBSITE_URL || config.WEBSITE_URL || "https://website-22c4.onrender.com";
const CURRENCY_RATE = config.CURRENCY_RATE || 84;

const CATEGORIES = {
  nonroot: "📱 NON ROOT",
  root: "⚙️ ROOT",
  ios: "🍎 IOS",
  pc: "💻 PC"
};

const CATEGORY_REMOVE_COMMANDS = {
  '/removenonroot': 'nonroot',
  '/removeroot': 'root',
  '/removeios': 'ios',
  '/removepc': 'pc'
};

// Local JSON file storage path (no MongoDB)
const dbFilePath = path.join(__dirname, 'shop_db.json');
let shopDb = {
  categories: {
    drake: "nonroot",
    myth: "nonroot",
    primehook: "root",
    phantom: "ios",
    aimhack: "pc",
    dripclient: "nonroot",
    xreg: "nonroot"
  },
  products: {
    drake: "🔥 Drake Panel",
    myth: "⚡ Myth Mod",
    primehook: "🍏 PRIME HOOK",
    phantom: "☠️ PHANTOM Android+ IOS 🔴",
    aimhack: "🎯 AIM HACK",
    dripclient: "👾 DRIP CLIENT APK MOD",
    xreg: "🎴 X - REG FF { MAIN ID SAFE } 🔴"
  },
  maintenance: {
    drake: false,
    myth: false,
    primehook: false,
    phantom: false,
    aimhack: false,
    dripclient: false,
    xreg: false
  },
  links: {
    primehook: { apk: "https://t.me/+T33Htf73m6VhZDc1", demo: "https://youtu.be/sample" },
    drake: { apk: "", demo: "" },
    myth: { apk: "", demo: "" },
    phantom: { apk: "", demo: "" },
    aimhack: { apk: "", demo: "" },
    dripclient: { apk: "", demo: "" },
    xreg: { apk: "", demo: "" }
  },
  prices: {
    drake: { "1h": 9, "3h": 35, "6h": 65 },
    myth: { "1h": 14, "3h": 39, "6h": 72 },
    primehook: { "1h": 49, "3h": 129, "6h": 249 },
    phantom: { "1h": 49, "3h": 129, "6h": 249 },
    aimhack: { "1h": 49, "3h": 129, "6h": 249 },
    dripclient: { "1h": 49, "3h": 129, "6h": 249 },
    xreg: { "1h": 49, "3h": 129, "6h": 249 }
  },
  stock: {
    drake: { "1h": [], "3h": [], "6h": [] },
    myth: { "1h": [], "3h": [], "6h": [] },
    primehook: { "1h": [], "3h": [], "6h": [] },
    phantom: { "1h": [], "3h": [], "6h": [] },
    aimhack: { "1h": [], "3h": [], "6h": [] },
    dripclient: { "1h": [], "3h": [], "6h": [] },
    xreg: { "1h": [], "3h": [], "6h": [] }
  },
  users: {},
  processedOrders: {}
};
// =====================================
// AUTOMATIC BUTTON COLOR SYSTEM
// =====================================

axios.interceptors.request.use((request) => {
  try {
    const data = request.data;

    if (
      data &&
      typeof data === "object" &&
      data.reply_markup &&
      Array.isArray(data.reply_markup.inline_keyboard)
    ) {
      data.reply_markup.inline_keyboard =
        data.reply_markup.inline_keyboard.map((row) =>
          row.map((button) => {
            const callback = button.callback_data || "";
            let style = "success";

            if (button.text === "🛍️ Shop" || button.url) {
              style = "primary";
            } else if (callback.startsWith("cat_")) {
              style = "primary";
            } else if (callback.startsWith("panel_")) {
              const productKey = callback.slice(6);
              if (shopDb.maintenance[productKey] === true) {
                style = "danger";
              }
            } else if (callback.startsWith("notify_")) {
              style = "danger";
            }

            return { ...button, style };
          })
        );
    }
  } catch (error) {
    console.log("Button color error:", error.message);
  }

  return request;
});
// Load saved data safely with deep merging
try {
  if (fs.existsSync(dbFilePath)) {
    const raw = fs.readFileSync(dbFilePath, 'utf8');
    if (raw && raw.trim().length > 0) {
      const parsed = JSON.parse(raw);
      if (parsed.categories) shopDb.categories = { ...shopDb.categories, ...parsed.categories };
      if (parsed.products) shopDb.products = { ...shopDb.products, ...parsed.products };
      if (parsed.maintenance) shopDb.maintenance = { ...shopDb.maintenance, ...parsed.maintenance };
      if (parsed.links) shopDb.links = { ...shopDb.links, ...parsed.links };
      if (parsed.prices) shopDb.prices = { ...shopDb.prices, ...parsed.prices };
      if (parsed.stock) shopDb.stock = { ...shopDb.stock, ...parsed.stock };
      if (parsed.users) shopDb.users = parsed.users;
      if (parsed.processedOrders) shopDb.processedOrders = parsed.processedOrders;
      console.log("✅ Database loaded successfully from shop_db.json!");
    }
  } else {
    saveData();
  }
} catch (e) {
  console.log("⚠️ Error loading database, using default:", e.message);
}

// Save data function with immediate sync
function saveData() {
  try {
    fs.writeFileSync(dbFilePath, JSON.stringify(shopDb, null, 2), 'utf8');
  } catch (e) {
    console.log("❌ Error saving database:", e.message);
  }
}

function removeProductByKey(productKey) {
  const key = (productKey || "").toLowerCase().trim();
  if (!key) return false;
  const existed = Boolean(shopDb.products && shopDb.products[key]);
  delete shopDb.products[key];
  if (shopDb.categories) delete shopDb.categories[key];
  if (shopDb.maintenance) delete shopDb.maintenance[key];
  if (shopDb.prices) delete shopDb.prices[key];
  if (shopDb.stock) delete shopDb.stock[key];
  if (shopDb.links) delete shopDb.links[key];
  saveData();
  return existed;
}
function getProductLabel(productKey, withMaintenanceHammer = false) {
  const baseName = (shopDb.products && shopDb.products[productKey])
    ? shopDb.products[productKey]
    : productKey.toUpperCase();
  const cleanName = baseName.replace(/\s*🛠️\s*/g, "").trim();
  const isMaint = Boolean(shopDb.maintenance && shopDb.maintenance[productKey]);
  return (withMaintenanceHammer && isMaint) ? `${cleanName} 🛠️` : cleanName;
}

function getUser(userId, firstName) {
  if (!shopDb.users[userId]) {
    shopDb.users[userId] = {
      id: userId,
      name: firstName || "User",
      balance: 0.00,
      totalReferrals: 0,
      lifeTimeEarned: 0.00,
      totalPurchases: 0,
      totalSpent: 0.00,
      customInput: "0",
      lastSpinTime: 0
    };
    saveData();
  }
  return shopDb.users[userId];
}

function getMainMenuMarkup(user) {
  const usdBal = (user.balance / CURRENCY_RATE).toFixed(2);

  const welcomeText =
`🌸 - <b>TATSER PANEL SHOP</b> - 🌸

👤 Hello, <code>${user.name}</code> !

🔑 <b>Premium digital keys, instant delivery.</b>

➖ 🛒 <b>Wide product catalog</b>
➖ ⚡ <b>Instant key delivery</b>
➖ 💲 <b>Multiple payment gateways</b>
➖ ☘️ <b>Referrals & spin-to-win</b>
➖ 🆔 <b>24/7 admin support</b>

──────────────────────
👤 <b>User ID:</b> ${user.id}
💰 <b>Wallet Balance:</b> ₹${user.balance.toFixed(2)} (~$${usdBal})
──────────────────────

<i>Tap any button below to begin.</i>`;

  const reply_markup = {
    inline_keyboard: [
      [{ text: "🛍️ Shop", callback_data: "shop" }],
      [{ text: "🌐 Website", url: WEBSITE_URL }],
      [{ text: "💳 Add Balance", callback_data: "add_balance" }, { text: "📦 My Orders", callback_data: "my_orders" }],
      [{ text: "👤 My Profile", callback_data: "profile" }, { text: "🔗 Referral", callback_data: "referral" }],
      [{ text: "🎡 Daily Spin", callback_data: "daily_spin" }, { text: "📞 Support", callback_data: "support" }]
    ]
  };

  return { resText: welcomeText, reply_markup };
}

function buildKeypadText(user) {
  const numVal = parseFloat(user.customInput) || 0;
  const usdVal = (numVal / CURRENCY_RATE).toFixed(2);
  return (
`🏦 <b>Custom Amount</b>

──────────────────────
Method: 🟢 <b>UPI (FamPay / Direct)</b>
Min: ₹1 | Max: ₹5,000
──────────────────────

Apna amount enter karo aur payment complete karke balance add karwao.

🔻 <b>Amount:</b> ₹${user.customInput} (~$${usdVal})

<i>Amount type karo — buttons se:</i>`
  );
}

const KEYPAD_MARKUP = {
  inline_keyboard: [
    [{ text: "💰 1", callback_data: "num_1" }, { text: "💰 2", callback_data: "num_2" }, { text: "💰 3", callback_data: "num_3" }],
    [{ text: "💰 4", callback_data: "num_4" }, { text: "💰 5", callback_data: "num_5" }, { text: "💰 6", callback_data: "num_6" }],
    [{ text: "💰 7", callback_data: "num_7" }, { text: "💰 8", callback_data: "num_8" }, { text: "💰 9", callback_data: "num_9" }],
    [{ text: "❌ Delete", callback_data: "num_del" }, { text: "💰 0", callback_data: "num_0" }, { text: "✅ Confirm", callback_data: "num_confirm" }],
    [{ text: "🔙 Back", callback_data: "main_menu" }]
  ]
};

async function sendKeypadMenu(chatId, user) {
  await axios.post(`${TELEGRAM_API}/sendMessage`, {
    chat_id: chatId,
    text: buildKeypadText(user),
    parse_mode: "HTML",
    reply_markup: KEYPAD_MARKUP
  });
}

async function updateKeypadMenu(chatId, messageId, user) {
  try {
    await axios.post(`${TELEGRAM_API}/editMessageText`, {
      chat_id: chatId,
      message_id: messageId,
      text: buildKeypadText(user),
      parse_mode: "HTML",
      reply_markup: KEYPAD_MARKUP
    });
  } catch (e) {}
}
// Health check route
app.get('/', (req, res) => {
  res.status(200).send('Bot server is running.');
});

// Telegram Webhook Route
app.post('/webhook', async (req, res) => {
  res.sendStatus(200);
  const update = req.body;

  try {
    if (update.message) {
      const chatId = update.message.chat.id;
      const text = update.message.text || "";
      const from = update.message.from;
      const user = getUser(from.id, from.first_name);
      const firstWord = (text.trim().split(/\s+/)[0] || "").toLowerCase();

      if (text.startsWith('/start')) {
        const menu = getMainMenuMarkup(user);
        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: menu.resText,
          parse_mode: "HTML",
          reply_markup: menu.reply_markup
        });
      }
      else if (text.startsWith('/setlinks')) {
        if (!isAdmin(from.id)) return;
        const parts = text.split(" ");
        if (parts.length < 4) {
          await axios.post(`${TELEGRAM_API}/sendMessage`, {
            chat_id: chatId,
            text: "⚠️ Use: <code>/setlinks panel apk_url demo_url</code>",
            parse_mode: "HTML"
          });
          return;
        }
        const panel = parts[1].toLowerCase();
        const apkUrl = parts[2];
        const demoUrl = parts[3];

        if (!shopDb.links) shopDb.links = {};
        shopDb.links[panel] = { apk: apkUrl, demo: demoUrl };
        saveData();

        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: `✅ Links updated successfully for <b>${panel.toUpperCase()}</b>!`,
          parse_mode: "HTML"
        });
      }
      else if (
        firstWord === '/nonrootproduct' ||
        firstWord === '/rootproduct' ||
        firstWord === '/iosproduct' ||
        firstWord === '/pcproduct'
      ) {
        if (!isAdmin(from.id)) return;

        const parts = text.trim().split(/\s+/);
        const productKey = (parts[1] || "").toLowerCase();
        const productDisplayName = parts.slice(2).join(" ").trim();

        const catMap = {
          '/nonrootproduct': 'nonroot',
          '/rootproduct': 'root',
          '/iosproduct': 'ios',
          '/pcproduct': 'pc'
        };
        const catKey = catMap[firstWord];

        if (!productKey || !productDisplayName) {
          await axios.post(`${TELEGRAM_API}/sendMessage`, {
            chat_id: chatId,
            text: `⚠️ Use: <code>${firstWord} key Product Name</code>\nExample: <code>${firstWord} aimhack AIM HACK</code>`,
            parse_mode: "HTML"
          });
          return;
        }

        const cleanName = productDisplayName.replace(/\s*🛠️\s*/g, "").trim();

        shopDb.products[productKey] = cleanName;
        if (!shopDb.categories) shopDb.categories = {};
        shopDb.categories[productKey] = catKey;
        if (shopDb.maintenance[productKey] === undefined) shopDb.maintenance[productKey] = false;
        if (!shopDb.stock[productKey]) shopDb.stock[productKey] = { "1h": [], "3h": [], "6h": [] };
        if (!shopDb.prices[productKey]) shopDb.prices[productKey] = { "1h": 10, "3h": 30, "6h": 60 };
        if (!shopDb.links[productKey]) shopDb.links[productKey] = { apk: "", demo: "" };
        saveData();

        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: `✅ <b>Product Added!</b>\n📂 Category: <b>${CATEGORIES[catKey]}</b>\n🆔 Key: <code>${productKey}</code>\n🏷️ Name: <b>${cleanName}</b>`,
          parse_mode: "HTML"
        });
      }
      else if (CATEGORY_REMOVE_COMMANDS[firstWord]) {
        if (!isAdmin(from.id)) return;

        const expectedCat = CATEGORY_REMOVE_COMMANDS[firstWord];
        const parts = text.trim().split(/\s+/);
        const productKey = (parts[1] || "").toLowerCase();

        if (!productKey) {
          await axios.post(`${TELEGRAM_API}/sendMessage`, {
            chat_id: chatId,
            text: `⚠️ Use: <code>${firstWord} key</code>\nExample: <code>${firstWord} drake</code>`,
            parse_mode: "HTML"
          });
          return;
        }

        const currentCat = (shopDb.categories && shopDb.categories[productKey])
          ? shopDb.categories[productKey]
          : "nonroot";

        if (!shopDb.products[productKey]) {
          await axios.post(`${TELEGRAM_API}/sendMessage`, {
            chat_id: chatId,
            text: `⚠️ Product <code>${productKey}</code> not found!`,
            parse_mode: "HTML"
          });
          return;
        }

        if (currentCat !== expectedCat) {
          await axios.post(`${TELEGRAM_API}/sendMessage`, {
            chat_id: chatId,
            text: `⚠️ Product <code>${productKey}</code> is in <b>${CATEGORIES[currentCat] || currentCat}</b>, not <b>${CATEGORIES[expectedCat]}</b>.`,
            parse_mode: "HTML"
          });
          return;
        }

        removeProductByKey(productKey);

        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: `🗑️ Removed <code>${productKey}</code> from <b>${CATEGORIES[expectedCat]}</b>!`,
          parse_mode: "HTML"
        });
      }
      else if (text.startsWith('/addproduct')) {
        if (!isAdmin(from.id)) return;
        const parts = text.split(" ");
        if (parts.length < 3) return;
        const productKey = parts[1].toLowerCase();
        let catKey = "nonroot";
        let nameParts = parts.slice(2);

        if (CATEGORIES[nameParts[0]?.toLowerCase()]) {
          catKey = nameParts[0].toLowerCase();
          nameParts = nameParts.slice(1);
        }
        if (nameParts.length === 0) return;

        const productDisplayName = nameParts.join(" ").replace(/\s*🛠️\s*/g, "").trim();

        shopDb.products[productKey] = productDisplayName;
        if (!shopDb.categories) shopDb.categories = {};
        shopDb.categories[productKey] = catKey;
        if (shopDb.maintenance[productKey] === undefined) shopDb.maintenance[productKey] = false;
        if (!shopDb.stock[productKey]) shopDb.stock[productKey] = { "1h": [], "3h": [], "6h": [] };
        if (!shopDb.prices[productKey]) shopDb.prices[productKey] = { "1h": 10, "3h": 30, "6h": 60 };
        if (!shopDb.links[productKey]) shopDb.links[productKey] = { apk: "", demo: "" };
        saveData();

        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: `✅ <b>Product Added & Saved!</b>\n🆔 Key: <code>${productKey}</code>\n🏷️ Name: <b>${productDisplayName}</b>\n📂 Category: <b>${CATEGORIES[catKey]}</b>`,
          parse_mode: "HTML"
        });
      }
      else if (text.startsWith('/removeproduct')) {
        if (!isAdmin(from.id)) return;
        const parts = text.trim().split(/\s+/);
        if (parts.length < 2) {
          await axios.post(`${TELEGRAM_API}/sendMessage`, {
            chat_id: chatId,
            text: "⚠️ Use: <code>/removeproduct key</code>",
            parse_mode: "HTML"
          });
          return;
        }
        const productKey = parts[1].toLowerCase();
        removeProductByKey(productKey);

        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: `🗑️ Product <code>${productKey}</code> removed successfully!`,
          parse_mode: "HTML"
        });
      }
      else if (text.startsWith('/addbulk')) {
        if (!isAdmin(from.id)) return;
        const lines = text.split('\n');
        const firstLineParts = lines[0].split(' ');
        if (firstLineParts.length < 3) return;

        const panel = firstLineParts[1].toLowerCase();
        const duration = firstLineParts[2].toLowerCase();

        if (!shopDb.products[panel]) {
          shopDb.products[panel] = panel.toUpperCase();
          if (!shopDb.categories) shopDb.categories = {};
          if (!shopDb.categories[panel]) shopDb.categories[panel] = "nonroot";
          if (shopDb.maintenance[panel] === undefined) shopDb.maintenance[panel] = false;
          if (!shopDb.links[panel]) shopDb.links[panel] = { apk: "", demo: "" };
        }

        if (!shopDb.stock[panel]) shopDb.stock[panel] = {};
        if (!shopDb.stock[panel][duration]) shopDb.stock[panel][duration] = [];
        if (!shopDb.prices[panel]) shopDb.prices[panel] = { "1h": 49, "3h": 129, "6h": 249 };

        const newKeys = lines.slice(1).map(k => k.trim()).filter(k => k.length > 0);
        if (newKeys.length === 0) return;

        shopDb.stock[panel][duration].push(...newKeys);
        saveData();

        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: `✅ <b>Bulk Keys Added Successfully!</b>\n\n📦 Panel: <b>${panel.toUpperCase()}</b>\n⏳ Duration: <b>${duration.toUpperCase()}</b>\n➕ Added: <b>${newKeys.length} keys</b>\n📊 Total Stock: <b>${shopDb.stock[panel][duration].length} keys</b>`,
          parse_mode: "HTML"
        });
      }
      else if (text.startsWith('/addkey')) {
        if (!isAdmin(from.id)) return;
        const parts = text.split(" ");
        if (parts.length < 4) return;
        const panel = parts[1].toLowerCase();
        const duration = parts[2].toLowerCase();
        const newKey = parts.slice(3).join(" ");

        if (!shopDb.products[panel]) {
          shopDb.products[panel] = panel.toUpperCase();
          if (!shopDb.categories) shopDb.categories = {};
          if (!shopDb.categories[panel]) shopDb.categories[panel] = "nonroot";
          if (shopDb.maintenance[panel] === undefined) shopDb.maintenance[panel] = false;
          if (!shopDb.links[panel]) shopDb.links[panel] = { apk: "", demo: "" };
        }

        if (!shopDb.stock[panel]) shopDb.stock[panel] = {};
        if (!shopDb.stock[panel][duration]) shopDb.stock[panel][duration] = [];

        shopDb.stock[panel][duration].push(newKey);
        saveData();

        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: `✅ <b>Key Added!</b> Total Stock: <b>${shopDb.stock[panel][duration].length}</b>`,
          parse_mode: "HTML"
        });
      }
      else if (text.startsWith('/addprice')) {
        if (!isAdmin(from.id)) return;
        const parts = text.split(" ");
        if (parts.length < 4) return;
        const panel = parts[1].toLowerCase();
        const duration = parts[2].toLowerCase();
        const price = parseInt(parts[3], 10);
        if (Number.isNaN(price) || price <= 0) return;

        if (!shopDb.prices[panel]) shopDb.prices[panel] = {};
        shopDb.prices[panel][duration] = price;
        saveData();
        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: `✅ Price updated for ${panel} (${duration}) to ₹${price}`
        });
      }
      else if (text.startsWith('/maintenance')) {
        if (!isAdmin(from.id)) return;
        const parts = text.split(" ");
        if (parts.length < 2) return;
        const productKey = parts[1].toLowerCase();

        shopDb.maintenance[productKey] = !shopDb.maintenance[productKey];
        saveData();

        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: `🔧 Maintenance status for <b>${productKey}</b> is now: <b>${shopDb.maintenance[productKey]}</b>`,
          parse_mode: "HTML"
        });
      }
      else if (text.startsWith('/addupdate')) {
        if (!isAdmin(from.id)) return;
        const updateMsg = text.replace('/addupdate', '').trim();
        for (const uid in shopDb.users) {
          try {
            await axios.post(`${TELEGRAM_API}/sendMessage`, {
              chat_id: uid,
              text: `📢 <b>SHOP UPDATE</b>\n\n${updateMsg}`,
              parse_mode: "HTML"
            });
          } catch (e) {}
        }
        await axios.post(`${TELEGRAM_API}/sendMessage`, { chat_id: chatId, text: "✅ Broadcast sent!" });
      }
      else if (text === '/stock') {
        if (!isAdmin(from.id)) return;
        let stockText = `📊 <b>CURRENT STOCK STATUS</b>\n\n`;
        for (const p in shopDb.stock) {
          stockText += `🔥 <b>${p.toUpperCase()}</b> ${shopDb.maintenance[p] ? "(⚠️ MAINTENANCE)" : ""}:\n`;
          for (const d in shopDb.stock[p]) {
            stockText += `  - ${d}: <b>${shopDb.stock[p][d].length} keys left</b>\n`;
          }
        }
        await axios.post(`${TELEGRAM_API}/sendMessage`, { chat_id: chatId, text: stockText, parse_mode: "HTML" });
      }
    }
    else if (update.callback_query) {
      const cq = update.callback_query;
      const chatId = cq.message.chat.id;
      const messageId = cq.message.message_id;
      const data = cq.data;
      const from = cq.from;
      const user = getUser(from.id, from.first_name);

      const deletePrevMessage = async () => {
        try {
          await axios.post(`${TELEGRAM_API}/deleteMessage`, { chat_id: chatId, message_id: messageId });
        } catch (e) {}
      };

      if (data === "main_menu") {
        await deletePrevMessage();
        const menu = getMainMenuMarkup(user);
        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: menu.resText,
          parse_mode: "HTML",
          reply_markup: menu.reply_markup
        });
      }
      else if (data === "shop") {
        await deletePrevMessage();
        const shopText =
`🛒 <b>SHOP CATEGORIES</b>

📱 <b>NON ROOT</b>  |  ⚙️ <b>ROOT</b>
🍎 <b>IOS</b>       |  💻 <b>PC</b>

<i>Choose a category to browse products:</i>`;

        const categoryButtons = [
          [{ text: CATEGORIES.nonroot, callback_data: "cat_nonroot" }],
          [{ text: CATEGORIES.root, callback_data: "cat_root" }],
          [{ text: CATEGORIES.ios, callback_data: "cat_ios" }],
          [{ text: CATEGORIES.pc, callback_data: "cat_pc" }],
          [{ text: "🔙 Main Menu", callback_data: "main_menu" }]
        ];

        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: shopText,
          parse_mode: "HTML",
          reply_markup: { inline_keyboard: categoryButtons }
        });
      }
      else if (data.startsWith("cat_")) {
        const catKey = data.replace("cat_", "");
        const catLabel = CATEGORIES[catKey] || catKey.toUpperCase();
        await deletePrevMessage();

        const catText = `${catLabel}\n\n<b>Choose a product:</b>`;
        const productButtons = [];

        for (const key in shopDb.products) {
          const assignedCat = (shopDb.categories && shopDb.categories[key]) ? shopDb.categories[key] : "nonroot";
          if (assignedCat === catKey) {
            productButtons.push([{ text: getProductLabel(key, true), callback_data: `panel_${key}` }]);
          }
        }

        if (productButtons.length === 0) {
          productButtons.push([{ text: "⚠️ No products in this category yet", callback_data: "shop" }]);
        }

        productButtons.push([{ text: "🔙 Back to Categories", callback_data: "shop" }]);

        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: catText,
          parse_mode: "HTML",
          reply_markup: { inline_keyboard: productButtons }
        });
      }
      else if (data.startsWith("panel_")) {
        const panelKey = data.replace("panel_", "");
        const panelName = getProductLabel(panelKey, true);
        const catKey = (shopDb.categories && shopDb.categories[panelKey]) ? shopDb.categories[panelKey] : "nonroot";
        const catLabel = CATEGORIES[catKey] || catKey.toUpperCase();

        await deletePrevMessage();

        if (shopDb.maintenance && shopDb.maintenance[panelKey]) {
          const maintText = `🔴 <b>${panelName}</b>\n📂 Category: <b>${catLabel}</b>\n\n⚠️ <b>Ye product abhi maintenance mein hai.</b>`;
          const maintMarkup = {
            inline_keyboard: [
              [{ text: "🔔 Notify Me", callback_data: `notify_${panelKey}` }],
              [{ text: "🔙 Back", callback_data: `cat_${catKey}` }]
            ]
          };
          await axios.post(`${TELEGRAM_API}/sendMessage`, {
            chat_id: chatId,
            text: maintText,
            parse_mode: "HTML",
            reply_markup: maintMarkup
          });
          return;
        }

        let panelText = `⚡ <b>${panelName}</b>\n📂 Category: <b>${catLabel}</b>\n\n`;
        const pLinks = shopDb.links && shopDb.links[panelKey] ? shopDb.links[panelKey] : { apk: "", demo: "" };

        if (pLinks.apk) {
          panelText += `📦 <b>APK LINK</b> 🔗\n<a href="${pLinks.apk}">👉 Click Here to Download APK</a>\n\n`;
        }
        panelText += `Select Duration:`;

        if (!shopDb.stock[panelKey]) shopDb.stock[panelKey] = { "1h": [], "3h": [], "6h": [] };
        if (!shopDb.prices[panelKey]) shopDb.prices[panelKey] = {};

        const durationButtons = [];
        const panelPrices = shopDb.prices[panelKey] || {};

        for (const dur in panelPrices) {
          const price = panelPrices[dur];
          const stockCount = shopDb.stock[panelKey] && shopDb.stock[panelKey][dur] ? shopDb.stock[panelKey][dur].length : 0;

          if (stockCount > 0) {
            durationButtons.push([{ text: `⏳ ${dur.toUpperCase()} - ₹${price}`, callback_data: `buy_${panelKey}_${dur}_${price}` }]);
          } else {
            durationButtons.push([{ text: `❌ ${dur.toUpperCase()} (Out of Stock)`, callback_data: "nostock" }]);
          }
        }

        if (pLinks.demo) {
          durationButtons.push([{ text: "▶️ Watch Demo", url: pLinks.demo }]);
        }

        durationButtons.push([{ text: "🔙 Back to Category", callback_data: `cat_${catKey}` }]);

        const markup = { inline_keyboard: durationButtons };
        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: panelText,
          parse_mode: "HTML",
          reply_markup: markup,
          disable_web_page_preview: true
        });
      }
      else if (data.startsWith("notify_")) {
        await axios.post(`${TELEGRAM_API}/answerCallbackQuery`, {
          callback_query_id: cq.id,
          text: "🔔 Notification set!",
          show_alert: true
        });
      }
      else if (data === "nostock") {
        await axios.post(`${TELEGRAM_API}/answerCallbackQuery`, {
          callback_query_id: cq.id,
          text: "❌ Yeh package out of stock hai!",
          show_alert: true
        });
      }
      else if (data.startsWith("buy_")) {
        const parts = data.split("_");
        const panel = parts[1];
        const duration = parts[2];
        const price = parseInt(parts[3], 10);

        if (!shopDb.stock[panel] || !shopDb.stock[panel][duration] || shopDb.stock[panel][duration].length === 0) {
          await axios.post(`${TELEGRAM_API}/answerCallbackQuery`, {
            callback_query_id: cq.id,
            text: "❌ Out of Stock!",
            show_alert: true
          });
          return;
        }

        if (user.balance >= price) {
          user.balance -= price;
          user.totalPurchases = (user.totalPurchases || 0) + 1;
          user.totalSpent = (user.totalSpent || 0) + price;

          await deletePrevMessage();
          const licenseKey = shopDb.stock[panel][duration].shift();
          saveData();

          await axios.post(`${TELEGRAM_API}/sendMessage`, {
            chat_id: chatId,
            text: `✅ <b>Purchase Successful!</b>\n📦 Product: <b>${panel.toUpperCase()} (${duration.toUpperCase()})</b>\n🔑 <b>Key:</b> <code>${licenseKey}</code>`,
            parse_mode: "HTML",
            reply_markup: { inline_keyboard: [[{ text: "🔙 Main Menu", callback_data: "main_menu" }]] }
          });
        } else {
          await deletePrevMessage();
          const orderId = Math.floor(100000 + Math.random() * 900000);
          const upiUri = encodeURIComponent(`upi://pay?pa=${UPI_ID}&pn=TATSER%20SHOP&am=${price}&cu=INR&tn=Order_${orderId}`);
          const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${upiUri}`;

          await axios.post(`${TELEGRAM_API}/sendPhoto`, {
            chat_id: chatId,
            photo: qrUrl,
            caption: `⚠️ <b>Insufficient Balance!</b>\nRequired: ₹${price}\n🆔 Order ID: <code>${orderId}</code>\n📌 UPI ID: <code>${UPI_ID}</code>`,
            parse_mode: "HTML",
            reply_markup: {
              inline_keyboard: [
                [{ text: "🔄 Check Payment", callback_data: `check_prod_${orderId}_${panel}_${duration}_${price}` }],
                [{ text: "🔙 Back", callback_data: "shop" }]
              ]
            }
          });
        }
      }
      else if (data === "add_balance") {
        await deletePrevMessage();
        user.customInput = "0";
        saveData();
        await sendKeypadMenu(chatId, user);
      }
      else if (data.startsWith("num_") && data !== "num_del" && data !== "num_confirm") {
        const digit = data.replace("num_", "");
        if (user.customInput.length < 6) {
          user.customInput = (user.customInput === "0") ? digit : user.customInput + digit;
          saveData();
        }
        await updateKeypadMenu(chatId, messageId, user);
      }
      else if (data === "num_del") {
        user.customInput = (user.customInput.length > 1) ? user.customInput.slice(0, -1) : "0";
        saveData();
        await updateKeypadMenu(chatId, messageId, user);
      }
      else if (data === "num_confirm") {
        const amt = parseInt(user.customInput, 10);
        if (!amt || amt < 1 || amt > 5000) {
          await axios.post(`${TELEGRAM_API}/answerCallbackQuery`, {
            callback_query_id: cq.id,
            text: "⚠️ Amount ₹1 se ₹5,000 ke beech hona chahiye!",
            show_alert: true
          });
          return;
        }
        await deletePrevMessage();
        const orderId = Math.floor(100000 + Math.random() * 900000);
        const upiUri = encodeURIComponent(`upi://pay?pa=${UPI_ID}&pn=TATSER%20SHOP&am=${amt}&cu=INR&tn=Deposit_${orderId}`);
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${upiUri}`;

        await axios.post(`${TELEGRAM_API}/sendPhoto`, {
          chat_id: chatId,
          photo: qrUrl,
          caption: `💳 <b>ADD BALANCE QR</b>\nAmount: ₹${amt}\n🆔 Order ID: <code>${orderId}</code>\n📌 UPI ID: <code>${UPI_ID}</code>`,
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [
              [{ text: "🔄 Check Deposit", callback_data: `check_dep_${orderId}_${amt}` }],
              [{ text: "🔙 Back", callback_data: "add_balance" }]
            ]
          }
        });
      }
      else if (data === "referral") {
        await deletePrevMessage();
        const inviteLink = `https://t.me/T4TSAR_NEW_SHOP_BOT?start=ref_${user.id}`;
        const refText =
`💎 <b>TATSER AFFILIATE PROGRAM</b> 💎

✨ <i>Invite your friends and earn rewards instantly when they join and shop!</i>

🔗 <b>Your Exclusive Invite Link:</b>
<code>${inviteLink}</code>

👥 <b>Total Referrals:</b> <code>${user.totalReferrals || 0}</code>
💰 <b>Total Earned:</b> <code>₹${(user.lifeTimeEarned || 0).toFixed(2)}</code>

<i>Share this link in groups & friends to start earning!</i> 🚀`;

        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: refText,
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [
              [{ text: "📤 Share Invite Link", url: `https://t.me/share/url?url=${encodeURIComponent(inviteLink)}&text=${encodeURIComponent("🔥 Join TATSER SHOP for premium digital keys & instant delivery!")}` }],
              [{ text: "🔙 Main Menu", callback_data: "main_menu" }]
            ]
          }
        });
      }
      else if (data === "support") {
        await deletePrevMessage();
        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: `🤖 <b>TATSER 24/7 SUPPORT CENTER</b>\n\nNeed help with payments, keys, or orders? Click below to chat directly with admin support!`,
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [
              [{ text: "💬 Chat with Support", url: SUPPORT_CHANNEL }],
              [{ text: "🔙 Main Menu", callback_data: "main_menu" }]
            ]
          }
        });
      }
      else if (data === "profile") {
        await deletePrevMessage();
        const profileText =
`👤 <b>USER ACCOUNT PROFILE</b> 👤

──────────────────────
🏷️ <b>Name:</b> <code>${user.name}</code>
🆔 <b>User ID:</b> <code>${user.id}</code>
💰 <b>Wallet Balance:</b> <code>₹${user.balance.toFixed(2)}</code>
──────────────────────
📦 <b>Total Purchases:</b> <code>${user.totalPurchases || 0} orders</code>
💸 <b>Total Spent:</b> <code>₹${(user.totalSpent || 0).toFixed(2)}</code>
👥 <b>Referral Count:</b> <code>${user.totalReferrals || 0} users</code>
──────────────────────

✨ <i>Thank you for using TATSER SHOP!</i>`;

        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: profileText,
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [
              [{ text: "💳 Add Balance", callback_data: "add_balance" }, { text: "📦 My Orders", callback_data: "my_orders" }],
              [{ text: "🔙 Main Menu", callback_data: "main_menu" }]
            ]
          }
        });
      }
      else if (data === "my_orders") {
        await deletePrevMessage();
        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: chatId,
          text: `📦 <b>My Orders History</b>\n\nTotal Purchases: <b>${user.totalPurchases || 0}</b>\nTotal Spent: <b>₹${(user.totalSpent || 0).toFixed(2)}</b>`,
          parse_mode: "HTML",
          reply_markup: { inline_keyboard: [[{ text: "🔙 Main Menu", callback_data: "main_menu" }]] }
        });
      }
      else if (data === "daily_spin") {
        const now = Date.now();
        if (user.lastSpinTime && (now - user.lastSpinTime < 86400000)) {
          await axios.post(`${TELEGRAM_API}/answerCallbackQuery`, {
            callback_query_id: cq.id,
            text: "⏳ 24 ghante mein ek baar spin milta hai!",
            show_alert: true
          });
          return;
        }

        await deletePrevMessage();

        const diceMsg = await axios.post(`${TELEGRAM_API}/sendDice`, {
          chat_id: chatId,
          emoji: "🎲"
        });

        const diceValue = diceMsg.data.result.dice.value;
        const rewardAmount = parseFloat((diceValue * 0.5).toFixed(2));

        user.lastSpinTime = now;
        user.balance += rewardAmount;
        saveData();

        setTimeout(async () => {
          try {
            await axios.post(`${TELEGRAM_API}/sendMessage`, {
              chat_id: chatId,
              text: `🎡 <b>DAILY SPIN RESULT</b> 🎡\n\n🎲 <b>Dice Number:</b> ${diceValue}\n🎉 <b>Congratulations! You won ₹${rewardAmount}</b> added to your wallet!\n\n💰 <b>New Balance:</b> ₹${user.balance.toFixed(2)}`,
              parse_mode: "HTML",
              reply_markup: {
                inline_keyboard: [[{ text: "🔙 Main Menu", callback_data: "main_menu" }]]
              }
            });
          } catch (e) {}
        }, 3000);
      }
      else if (data.startsWith("check_prod_")) {
        const parts = data.split("_");
        await axios.post(`${TELEGRAM_API}/answerCallbackQuery`, {
          callback_query_id: cq.id,
          text: "⏳ Checking payment...",
          show_alert: true
        });
        await notifyAdmins(() => ({
          text: `🔔 <b>NEW PAYMENT</b>\nUser: ${user.name} (<code>${user.id}</code>)\nProduct: ${parts[3].toUpperCase()} (${parts[4]})\nOrder ID: <code>${parts[2]}</code>\nAmount: ₹${parts[5]}`,
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [[
              { text: "✅ Approve", callback_data: `approve_prod_${user.id}_${parts[3]}_${parts[4]}_${parts[5]}_${parts[2]}` },
              { text: "❌ Reject", callback_data: `reject_${user.id}_${parts[2]}` }
            ]]
          }
        }));
      }
      else if (data.startsWith("check_dep_")) {
        const parts = data.split("_");
        await axios.post(`${TELEGRAM_API}/answerCallbackQuery`, {
          callback_query_id: cq.id,
          text: "⏳ Checking deposit...",
          show_alert: true
        });
        await notifyAdmins(() => ({
          text: `🔔 <b>NEW DEPOSIT</b>\nUser: ${user.name} (<code>${user.id}</code>)\nOrder ID: <code>${parts[2]}</code>\nAmount: ₹${parts[3]}`,
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [[
              { text: "✅ Approve", callback_data: `approve_dep_${user.id}_${parts[3]}_${parts[2]}` },
              { text: "❌ Reject", callback_data: `reject_${user.id}_${parts[2]}` }
            ]]
          }
        }));
      }
      else if (data.startsWith("approve_prod_")) {
        if (!isAdmin(from.id)) return;
        const parts = data.split("_");
        if (shopDb.processedOrders[parts[6]]) return;
        shopDb.processedOrders[parts[6]] = true;

        const targetUserId = parts[2];
        const panel = parts[3];
        const duration = parts[4];

        if (!shopDb.stock[panel] || !shopDb.stock[panel][duration] || shopDb.stock[panel][duration].length === 0) {
          await axios.post(`${TELEGRAM_API}/answerCallbackQuery`, {
            callback_query_id: cq.id,
            text: "❌ Stock khatam ho gaya!",
            show_alert: true
          });
          return;
        }

        const licenseKey = shopDb.stock[panel][duration].shift();
        saveData();

        await axios.post(`${TELEGRAM_API}/editMessageText`, {
          chat_id: chatId,
          message_id: messageId,
          text: `✅ Approved! Key: <code>${licenseKey}</code>`,
          parse_mode: "HTML"
        }).catch(() => {});
        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: targetUserId,
          text: `✅ <b>Payment Successful!</b>\nKey: <code>${licenseKey}</code>`,
          parse_mode: "HTML",
          reply_markup: { inline_keyboard: [[{ text: "🔙 Menu", callback_data: "main_menu" }]] }
        }).catch(() => {});
      }
      else if (data.startsWith("approve_dep_")) {
        if (!isAdmin(from.id)) return;
        const parts = data.split("_");
        const targetUserId = parts[2];
        const amount = parseFloat(parts[3]);
        const orderId = parts[4];

        if (shopDb.processedOrders[orderId] || Number.isNaN(amount)) return;
        shopDb.processedOrders[orderId] = true;
        if (!shopDb.users[targetUserId]) {
          getUser(targetUserId, "User");
        }
        shopDb.users[targetUserId].balance += amount;
        saveData();

        await axios.post(`${TELEGRAM_API}/editMessageText`, {
          chat_id: chatId,
          message_id: messageId,
          text: `✅ Deposit Approved! ₹${amount} added.`,
          parse_mode: "HTML"
        }).catch(() => {});
        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: targetUserId,
          text: `✅ <b>₹${amount} Added to Wallet!</b>`,
          parse_mode: "HTML",
          reply_markup: { inline_keyboard: [[{ text: "🔙 Menu", callback_data: "main_menu" }]] }
        }).catch(() => {});
      }
      else if (data.startsWith("reject_")) {
        if (!isAdmin(from.id)) return;
        const parts = data.split("_");
        const targetUserId = parts[1];
        const orderId = parts[2];
        shopDb.processedOrders[orderId] = true;
        saveData();
        await axios.post(`${TELEGRAM_API}/editMessageText`, {
          chat_id: chatId,
          message_id: messageId,
          text: `❌ Rejected`,
          parse_mode: "HTML"
        }).catch(() => {});
        await axios.post(`${TELEGRAM_API}/sendMessage`, {
          chat_id: targetUserId,
          text: `❌ <b>Payment Rejected!</b>`,
          parse_mode: "HTML"
        }).catch(() => {});
      }

      await axios.post(`${TELEGRAM_API}/answerCallbackQuery`, { callback_query_id: cq.id }).catch(() => {});
    }
  } catch (err) {
    console.log("Error:", err.message);
  }
});
async function syncBotCommands() {
  try {
    await axios.post(`${TELEGRAM_API}/setMyCommands`, {
      commands: [
        { command: "start", description: "Start the bot & open main menu" }
      ]
    });
    console.log("✅ Bot command menu set to /start only!");
  } catch (e) {
    console.log("⚠️ Failed to set commands:", e.message);
  }
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`Bot running on port ${PORT}`);
  await syncBotCommands();
  const renderUrl = process.env.RENDER_EXTERNAL_URL;
  if (renderUrl) {
    try {
      await axios.get(`${TELEGRAM_API}/setWebhook`, {
        params: { url: `${renderUrl}/webhook` }
      });
      console.log(`Webhook set successfully!`);
    } catch (e) {}
  }
});
