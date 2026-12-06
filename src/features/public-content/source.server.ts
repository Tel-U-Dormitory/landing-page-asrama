import "server-only";
import type { EventRepository } from "@/features/events/model";
import { createCmsRepositories } from "./cms-client";

// No alternate data source: public event API is not implemented yet.
export const events: EventRepository = {
  async list() { return []; },
  async find() { return undefined; },
};
export const { news, announcements, achievements } = createCmsRepositories(() => process.env.CMS_API_BASE_URL);
