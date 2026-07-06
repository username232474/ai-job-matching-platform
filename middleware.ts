/**
 * Next.js middleware entrypoint.
 * All request interception logic lives in proxy.ts — this file simply
 * wires it into the Next.js runtime, which requires the file to be
 * named "middleware.ts" at the project root.
 */
export { proxy as default, config } from './proxy';
