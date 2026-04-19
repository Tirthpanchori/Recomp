export async function compressImage(file, maxWidthPx = 800, qualityJpeg = 0.82) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, maxWidthPx / img.width);
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          resolve(blob);
        }, 
        'image/jpeg', 
        qualityJpeg
      );
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

// Convert File/Blob to Base64 String 
export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      // FileReader gives string like "data:image/jpeg;base64,/9j/4AAQSk..."
      // We just need the base64 part.
      const base64String = reader.result.split(',')[1];
      resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
