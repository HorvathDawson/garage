import { loadPostBody, type PostBody } from './cars';
import { retryImport } from './retryImport';

export type { Status, PostKind, PostMeta } from './frontmatter';

export interface BlogPost extends PostBody {
  slug: string;
}

const cache = new Map<string, Promise<BlogPost | undefined>>();
const ready = new Map<string, BlogPost>();

/** The post if it is already here, so a page can show it in its first paint. */
export const readyPost = (car: string, slug: string): BlogPost | undefined => ready.get(`${car}/${slug}`);

/**
 * Load one post (cached). Undefined if the car has no such post. Rejects if
 * it can't be downloaded; the next call tries again.
 */
export function loadPost(car: string, slug: string): Promise<BlogPost | undefined> {
  const key = `${car}/${slug}`;
  let p = cache.get(key);
  if (!p) {
    p = loadPostBody(car, slug)
      ? retryImport(() => loadPostBody(car, slug)!).then((body) => {
        const post = { ...body, slug };
        ready.set(key, post);
        return post;
      })
      : Promise.resolve(undefined);
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}
