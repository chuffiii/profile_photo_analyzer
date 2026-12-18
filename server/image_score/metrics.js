import sharp from "sharp";

export async function getMetrics(buf) {
  const meta = await sharp(buf).metadata();
  const swap = meta.orientation >= 5; // rotated phone photos
  const width = swap ? meta.height : meta.width;
  const height = swap ? meta.width : meta.height;

  const { data, info } = await sharp(buf) //load the image from the buffer
    .rotate().resize(512, 512, { fit: "inside" })
    .greyscale().raw().toBuffer({ resolveWithObject: true }); //toBuffer=return processed image as Buffer

  const n = data.length;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += data[i];
  }
  const brightness = sum / n; //brightness pf the image

  let varSum = 0;
  for (let i = 0; i < n; i++) {
    varSum += (data[i] - brightness) ** 2;
  }
  const contrast = Math.sqrt(varSum / n); //contrast of the image

  // sharpness and blurness of the image
  const { width: w, height: h } = info;
  const lap = [];
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      lap.push(4 * data[i] - data[i - 1] - data[i + 1] - data[i - w] - data[i + w]);
    }
  const lm = lap.reduce((a, b) => a + b, 0) / lap.length;
  const blur = lap.reduce((a, b) => a + (b - lm) ** 2, 0) / lap.length;

  return { width, height, brightness, contrast, blur, aspect: width / height };
}