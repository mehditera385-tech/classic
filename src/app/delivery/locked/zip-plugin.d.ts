declare module 'archiver-zip-encrypted' {
  const plugin: new (options:{password:string;encryptionMethod:'aes256';store:boolean}) => object;
  export default plugin;
}
