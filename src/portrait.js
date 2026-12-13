export async function portrait(file) {
  if (!file || file.size > 15000000 || !file.type.startsWith("image/"))
    throw Error();
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 320;
    const size = Math.min(img.width, img.height);
    canvas
      .getContext("2d")
      .drawImage(
        img,
        (img.width - size) / 2,
        (img.height - size) / 2,
        size,
        size,
        0,
        0,
        320,
        320,
      );
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}
