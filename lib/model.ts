import { z } from "zod";
export const skills = ["api", "ui", "data", "security"] as const;
export const input = z
  .object({
    title: z
      .string()
      .trim()
      .refine(
        (value) => Array.from(value).length >= 3,
        "Enter at least 3 characters.",
      )
      .refine(
        (value) => Array.from(value).length <= 120,
        "Use at most 120 characters.",
      )
      .refine(
        (value) => !value.includes(String.fromCharCode(0)),
        "Remove null characters.",
      ),
    priority: z.number().int().min(1).max(3),
    skill: z.enum(skills),
    effortPoints: z.number().int().min(1).max(5),
  })
  .strict();
export type Input = z.infer<typeof input>;
export type Agent = {
  id: string;
  name: string;
  skills: string[];
  capacityPoints: number;
};
export type Ticket = Input & {
  id: string;
  createdAt: string;
  assignedAgentId: string | null;
  unassignedReason: "no_matching_skill" | "no_capacity" | null;
};

export type Snapshot = {
  agents: (Agent & { usedCapacity: number; remainingCapacity: number })[];
  requests: (Ticket & { assignedAgent: Agent | null })[];
};
export type AssignmentResult = {
  newlyAssignedCount: number;
  newlyAssignedIds: string[];
  unassignedIds: string[];
  unassigned: Record<string, NonNullable<Ticket["unassignedReason"]>>;
};
