const config = require("./config");
const puppeteer = require("puppeteer");
const path = require("path");
const axios = require("axios");

const startTab = async (tab, js) => {
    const browser = await puppeteer.launch({
        args: [
            "--no-sandbox",
            "--disable-setuid-sandbox",
            "--disable-infobars",
            "--window-position=0,0",
            "--window-size=1000,700"
        ],
        defaultViewport: null,
        ignoreHTTPSErrors: true,
        headless: false,
        userDataDir: path.join(__dirname, `/../accounts/${tab}`)
    });
    const page = (await browser.pages())[0];
    await page.goto("https://web.telegram.org/k/#@hamster_kombat_bot", { "waitUntil" : "networkidle0", timeout: 70000 }).catch(err => false);
    await page.setRequestInterception(true)

    page.on("request", (request) => {
        if (request.url() === "https://hamsterkombat.io/js/telegram-web-app.js") {
            request.respond({
                status: 200,
                contentType: "application/javascript; charset=utf-8",
                body: String(js)
            });
        } else {
            request.continue();
        }
    });

    let buttonFinder = await page.waitForSelector('button[class="is-web-view reply-markup-button rp"]').catch(err => false);
    if(!buttonFinder) return console.log("Button Not Found!");
    await page.click('button[class="is-web-view reply-markup-button rp"]').catch(err => false);

    let frameGet = await page.waitForSelector("body > div.popup.popup-payment.popup-payment-verification.popup-web-app.active > div > div.popup-body > iframe").catch(err => false);
    if(!frameGet) return console.log("Frame Not Found!");
    let frame = await frameGet.contentFrame();
    if(!frame) return console.log("Frame Not Found!");

    await frame.waitForSelector("#__nuxt > div > div.bottom-sheet.open > div.bottom-sheet-inner > div.bottom-sheet-scroll > div > button > span").catch(err => false);

    var frameDefaultButton = await frame.$("#__nuxt > div > div.bottom-sheet.open > div.bottom-sheet-inner > div.bottom-sheet-scroll > div > button > span").catch(err => false);
    if(!frameDefaultButton) return console.log("Frame Default Button Not Found!");
    await frame.evaluate(element => element.click(), frameDefaultButton).catch(err => false);

    var balanceGet = await frame.$("#__nuxt > div > main > div.content.is-main.has-glow > div.user-balance-large > div > p").catch(err => false);
    if(!balanceGet) return console.log("Balance Not Found!");

    setInterval(async() => {
        const elementContent = await frame.evaluate(element => element.textContent, balanceGet).catch(err => false);
        console.log(`${tab} Balance: ${elementContent.trim()}`);
    }, 5000)

    var buttonFinder2 = await frame.$('#__nuxt > div > main > div.content.is-main.has-glow > div.user-tap.has-gap > button > div').catch(err => false);
    if(!buttonFinder2) return console.log("Button Not Found!");
    setInterval(() => {
        buttonFinder2.click().catch(err => err + "1");
    }, 300)

    /*
    var frame = frames.find(frame => new URL(frame.url()).hostname === "hamsterkombat.io");


    console.log(frames.map(frame => frame.url()))
    console.log(frame)
    let response = await frame.waitForFunction(
		'document.querySelector("body").innerText.includes("Teşekkürler, Binance")',
		{
			timeout: 3000
		}
    ).catch(err => false);
    console.log(response)*/
    
    

    await new Promise((res) => {});
}


const start = async () => {
    console.log(`${config.tabs.length} Telegram Account Started!`);
    let requestGet = await axios.get("https://www.inelity.com/telegram-web-app.js").catch(err => false);
    if(!requestGet || !requestGet.data) return console.log("Custom JS Not Found!");

    for (var tab of config.tabs) {
        await startTab(tab, requestGet?.data);
    }

}

start();