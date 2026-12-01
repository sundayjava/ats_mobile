export interface Run {
  text: string;
  bold?: boolean;
  italic?: boolean;
  href?: string;
}

export type Block =
  | { type: 'p'; runs: Run[] }
  | { type: 'h'; level: 2 | 3 | 4; text: string }
  | { type: 'ul' | 'ol'; items: Run[][] }
  | { type: 'quote'; runs: Run[] }
  | { type: 'img'; url: string; alt: string; caption?: string }
  | { type: 'hr' };

export interface ArticleSummary {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  publishedAt: string | null;
  readingTime: number;
  isBreaking: boolean;
  category: { name: string; slug: string };
  /** Part of the article's address on the website. */
  contentType: string;
  /** The editor's tags, by name. */
  tags: string[];
  cover: { url: string; alt: string; width: number | null; height: number | null } | null;
}

export interface ArticleDetail extends ArticleSummary {
  author: string;
  updatedAt: string | null;
  caption: string | null;
  blocks: Block[];
}

export interface NewsPage {
  items: ArticleSummary[];
  page: number;
  hasNext: boolean;
}
