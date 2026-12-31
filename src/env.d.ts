/// <reference types="astro/client" />

declare const __LAST_COMMIT_HASH__: string;
declare const __LAST_COMMIT_AUTHOR__: string;

type Runtime = import('@astrojs/cloudflare').Runtime<Env>;

declare namespace App {
  interface Locals extends Runtime {
    otherLocals: {
      visitor_counter: KVNamespace;
    };
  }
}
