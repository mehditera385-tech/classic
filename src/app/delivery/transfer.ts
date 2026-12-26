// Small enough to fit within typical proxy response-size limits. Use the same
// non-secret filenames on both sides, without importing a server-only module.
export const partBytes = 384 * 1024;
export const transferType = (filename:string) => filename.endsWith('.zip') ? 'application/zip' : 'text/html';
export const privateFilename = 'classic-door-ready.zip';
export const receiptName = 'ADMIN-KEY.txt';
