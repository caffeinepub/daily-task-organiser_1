import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { TaskEntry, UserProfile } from "../backend.d";
import { useActor } from "./useActor";

export type { TaskEntry, UserProfile };

export const DEFAULT_CATEGORIES = [
  "ALL TASKS",
  "PENDING",
  "COMPLETED",
  "IMPORTANT",
  "URGENT",
];

export function useGetCallerUserProfile() {
  const { actor, isFetching } = useActor();
  return useQuery<UserProfile | null>({
    queryKey: ["userProfile"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSaveCallerUserProfile() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (profile: {
      name: string;
      mobile: string;
      email: string;
      company: string;
      role: string;
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["userProfile"] });
    },
    onError: () => toast.error("Failed to save profile"),
  });
}

export function useLinkEmailProfile() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      email,
      passwordHash,
    }: { email: string; passwordHash: string }) => {
      if (!actor) throw new Error("No actor");
      const result = await actor.linkEmailProfile(email, passwordHash);
      if ("err" in result) throw new Error(result.err);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["userProfile"] });
    },
    onError: (err: Error) =>
      toast.error(err.message || "Failed to link profile"),
  });
}

export function useGetTasks(category: string, date: string) {
  const { actor, isFetching } = useActor();
  return useQuery<TaskEntry[]>({
    queryKey: ["tasks", category, date],
    queryFn: async () => {
      if (!actor) return [];
      const filter: { category?: string; date?: string } = {};
      if (category && category !== "ALL TASKS") filter.category = category;
      if (date) filter.date = date;
      return actor.getTasks(filter);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetCustomCategories() {
  const { actor, isFetching } = useActor();
  return useQuery<string[]>({
    queryKey: ["customCategories"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getCustomCategories();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateTask() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      title: string;
      description: string;
      date: string;
      category: string;
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.createTask(
        args.title,
        args.description,
        args.date,
        args.category,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      toast.success("Task created successfully");
    },
    onError: () => toast.error("Failed to create task"),
  });
}

export function useUpdateTask() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      id: bigint;
      title: string;
      description: string;
      date: string;
      category: string;
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.updateTask(
        args.id,
        args.title,
        args.description,
        args.date,
        args.category,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      toast.success("Task updated");
    },
    onError: () => toast.error("Failed to update task"),
  });
}

export function useDeleteTask() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (taskId: bigint) => {
      if (!actor) throw new Error("No actor");
      return actor.deleteTask(taskId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      toast.success("Task deleted");
    },
    onError: () => toast.error("Failed to delete task"),
  });
}

export function useToggleDone() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (taskId: bigint) => {
      if (!actor) throw new Error("No actor");
      return actor.toggleDone(taskId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: () => toast.error("Failed to toggle task"),
  });
}

export function useMoveTask() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { task: TaskEntry; newCategory: string }) => {
      if (!actor) throw new Error("No actor");
      return actor.updateTask(
        args.task.id,
        args.task.title,
        args.task.description,
        args.task.date,
        args.newCategory,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      toast.success("Task moved");
    },
    onError: () => toast.error("Failed to move task"),
  });
}

export function useAddCustomCategory() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      if (!actor) throw new Error("No actor");
      return actor.addCustomCategory(name);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customCategories"] });
      toast.success("Category added");
    },
    onError: () => toast.error("Failed to add category"),
  });
}

export function useDeleteCustomCategory() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      if (!actor) throw new Error("No actor");
      return actor.deleteCustomCategory(name);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customCategories"] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
      toast.success("Category removed");
    },
    onError: () => toast.error("Failed to remove category"),
  });
}
