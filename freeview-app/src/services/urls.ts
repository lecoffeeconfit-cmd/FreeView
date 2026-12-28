// Directory URLs are untrusted input. Never hand arbitrary protocols or credentials to the OS.
export function isHttpUrl(value:unknown):value is string {
  if(typeof value!=='string')return false;
  try {const url=new URL(value);return (url.protocol==='https:'||url.protocol==='http:')&&Boolean(url.hostname)&&!url.username&&!url.password;}
  catch{return false;}
}
