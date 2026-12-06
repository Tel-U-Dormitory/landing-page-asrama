import "server-only";
import type { SeniorResidentRepository } from "./model";

// No alternate data source: public profile API is not implemented yet.
export const seniorResidents: SeniorResidentRepository = {
  async buildings() { return []; },
  async list() { return []; },
};
