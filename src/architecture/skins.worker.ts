/** Opens the pictures of tools/build-skins.mjs and sorts their seven squares into the two arrays the shader reads. */
export interface SkinOrder { files: string[]; side: number; channels: number }
const MAKE = 'willReadFrequently';

self.onmessage = async ({ data: { files, side, channels } }: MessageEvent<SkinOrder>) => {
  const cell = side * side * 4, tone = new Uint8Array(cell * files.length), form = new Uint8Array(cell * files.length);
  await Promise.all(files.map(async (file, layer) => {
    const answer = await fetch(file);
    if (!answer.ok) throw new Error(`${file}: ${answer.status}`);
    const picture = await createImageBitmap(await answer.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const canvas = new OffscreenCanvas(side, side), paper = canvas.getContext('2d', { [MAKE]: true }) as OffscreenCanvasRenderingContext2D, square = picture.width;
    for (let c = 0; c < channels; c++) {
      paper.drawImage(picture, 0, c * square, square, square, 0, 0, side, side);
      const seen = paper.getImageData(0, 0, side, side).data, to = c < 4 ? tone : form, at = layer * cell + (c & 3);
      // The picture starts at its top, a texture at its bottom.
      for (let y = 0; y < side; y++) for (let x = 0, from = (side - 1 - y) * side * 4, into = at + y * side * 4; x < side; x++) to[into + x * 4] = seen[from + x * 4];
    }
    picture.close();
  }));
  (self as unknown as Worker).postMessage({ tone, form }, [tone.buffer, form.buffer]);
};
