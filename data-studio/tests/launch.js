const puppeteer = require('puppeteer');

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

(async () => {
  const pageDim = 1920;

  // 1. Launch the browser
  const browser = await puppeteer.launch({
    args: [`--window-size=${pageDim},${pageDim}`]
  });

  // 2. Open a new page
  const page = await browser.newPage();
  await page.setViewport({width: pageDim, height: pageDim}); // Must set this for Chrome to figure out the size

  // 3. Navigate to URL
  await page.goto('https://datastudio.google.com/u/0/reporting/1ep5p9Iq-oP3bB1NmFXgAVSwtAAhq1TeP');

  await wait(20000);

  await page.addStyleTag({path: 'style.css'});
  // Get size of lego-report (report size)

  const mainEl = await page.$('lego-report');
  const bbox = await mainEl.boundingBox();


  // 4. Take screenshot
  await page.screenshot({
    path: 'example.png',
    clip: {
      x: bbox.x,
      y: bbox.y,
      width: Math.min(bbox.width, page.viewport().width),
      height: Math.min(bbox.height, page.viewport().height),
    },
  });

  await browser.close();
})();
