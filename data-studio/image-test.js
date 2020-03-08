var fs = require('fs');
var PImage = require('pureimage');

async function createLogo(colors) {
  const img = await PImage.decodePNGFromStream(fs.createReadStream("logo.png"));
  const ctx = img.getContext('2d');

  const originalData = ctx.getImageData(0, 0, img.width, img.height).data;
  console.log(originalData);


  const grad = ctx.createLinearGradient(0,0,20,20)
  grad.addColorStop(0,'#515BD4')
  grad.addColorStop(1,'blue')
  ctx.fillStyle = grad
  ctx.fillRect(0,0,20,20)

  return PImage.encodePNGToStream(img, fs.createWriteStream('out.png'));
}

createLogo(['#C92228'])
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1)
  });
