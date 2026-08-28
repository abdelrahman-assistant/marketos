// Next.js 16 / undici types make `Response.json()` return `Promise<unknown>`,
// which breaks existing code that reads properties off the parsed body.
// Restore the previous `any` behavior for JSON parsing across the project.
interface Body {
  json(): Promise<any>;
}
