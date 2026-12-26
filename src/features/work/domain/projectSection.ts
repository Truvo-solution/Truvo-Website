import { z } from 'zod';
export const projectSectionSettingsSchema = z
  .object({ enabled: z.boolean(), revision: z.number().int().min(0).max(2147483646) })
  .strict();
export type ProjectSectionSettings = z.infer<typeof projectSectionSettingsSchema>;
export interface ProjectSectionSettingsReader {
  read(): Promise<ProjectSectionSettings>;
}
export interface ProjectSectionSettingsGateway extends ProjectSectionSettingsReader {
  save(settings: ProjectSectionSettings): Promise<ProjectSectionSettings>;
}
