import type { PublicImage } from "@/features/news/model";
import type { ContentPageResult, PageQuery } from "@/features/public-content/pagination";
import type { ActivityMediaItemDto } from "@/features/public-content/phase6-contracts";

export type PublicEvent = {
  slug: string;
  title: string;
  summary?: string;
  description?: string;
  startsAt?: string;
  thumbnail?: PublicImage;
  media?: readonly ActivityMediaItemDto[];
};

export interface EventRepository {
  list(query?: PageQuery): Promise<readonly PublicEvent[]>;
  listPage?(query?: PageQuery): Promise<ContentPageResult<PublicEvent>>;
  find(slug: string): Promise<PublicEvent | undefined>;
}
