var fs = require('fs');
var PImage = require('pureimage');

async function createLogo(colors) {
  const img = await PImage.decodePNGFromStream(fs.createReadStream("logo.png"));
  const ctx = img.getContext('2d');

  const originalData = ctx.getImageData(0, 0, img.width, img.height).data;
  console.log(originalData);

  const w = img.width / colors.length;
  colors.forEach((color, i) => {
    ctx.fillStyle = color;
    const h = 5;
    ctx.fillRect(i * w, img.height - h, w, h);
  });


  return PImage.encodePNGToStream(img, fs.createWriteStream('out.png'));
}

createLogo(['#C92228'])
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1)
  });
