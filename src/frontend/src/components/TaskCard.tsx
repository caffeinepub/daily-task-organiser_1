import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar, ChevronDown, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import type { TaskEntry } from "../hooks/useQueries";
import { useDeleteTask, useMoveTask, useToggleDone } from "../hooks/useQueries";

interface TaskCardProps {
  task: TaskEntry;
  allCategories: string[];
  index: number;
}

function getCategoryStyle(category: string): string {
  const cat = category.toUpperCase();
  if (cat === "URGENT")
    return "bg-[oklch(0.95_0.05_60)] text-[oklch(0.51_0.17_40)] border border-[oklch(0.88_0.06_60)]";
  if (cat === "IMPORTANT")
    return "bg-[oklch(0.97_0.07_90)] text-[oklch(0.5_0.14_65)] border border-[oklch(0.9_0.07_90)]";
  if (cat === "COMPLETED")
    return "bg-[oklch(0.96_0.06_145)] text-[oklch(0.47_0.14_145)] border border-[oklch(0.88_0.06_145)]";
  if (cat === "PENDING")
    return "bg-[oklch(0.93_0.04_20)] text-[oklch(0.44_0.18_25)] border border-[oklch(0.88_0.04_20)]";
  return "bg-accent text-accent-foreground border border-border";
}

export function TaskCard({ task, allCategories, index }: TaskCardProps) {
  const toggleDone = useToggleDone();
  const deleteTask = useDeleteTask();
  const moveTask = useMoveTask();
  const [expanded, setExpanded] = useState(false);

  const otherCategories = allCategories.filter(
    (c) => c !== "ALL TASKS" && c !== task.category,
  );

  const handleMove = (newCategory: string) => {
    moveTask.mutate({ task, newCategory });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: index * 0.04 }}
      className="bg-card rounded-lg shadow-card border border-border p-4 flex flex-col gap-3 group"
      data-ocid={`task.item.${index + 1}`}
    >
      {/* Header row */}
      <div className="flex items-start gap-3">
        <Checkbox
          checked={task.done}
          onCheckedChange={() => toggleDone.mutate(task.id)}
          className="mt-0.5 shrink-0"
          data-ocid={`task.checkbox.${index + 1}`}
        />
        <div className="flex-1 min-w-0">
          <button
            type="button"
            className={`w-full text-left text-sm font-semibold leading-snug ${
              task.done
                ? "line-through text-muted-foreground"
                : "text-foreground"
            }`}
            onClick={() => setExpanded((e) => !e)}
          >
            {task.title}
          </button>
          {task.description && (
            <p
              className={`text-xs text-muted-foreground mt-1 leading-relaxed ${
                expanded ? "" : "line-clamp-2"
              }`}
            >
              {task.description}
            </p>
          )}
          {task.description && task.description.length > 80 && (
            <button
              type="button"
              className="text-xs text-primary mt-1 hover:underline flex items-center gap-0.5"
              onClick={() => setExpanded((e) => !e)}
            >
              {expanded ? "Show less" : "Show more"}
              <ChevronDown
                className={`h-3 w-3 transition-transform ${expanded ? "rotate-180" : ""}`}
              />
            </button>
          )}
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
              data-ocid={`task.delete_button.${index + 1}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent data-ocid="task.dialog">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Task?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete &ldquo;{task.title}&rdquo;. This
                action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-ocid="task.cancel_button">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => deleteTask.mutate(task.id)}
                data-ocid="task.confirm_button"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* Footer row */}
      <div className="flex items-center gap-2 flex-wrap">
        {task.date && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full border border-border">
            <Calendar className="h-3 w-3" />
            {task.date}
          </span>
        )}
        {task.category && task.category !== "ALL TASKS" && (
          <span
            className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full ${getCategoryStyle(task.category)}`}
          >
            {task.category}
          </span>
        )}
        <div className="ml-auto flex items-center gap-1">
          {otherCategories.length > 0 && (
            <Select onValueChange={handleMove}>
              <SelectTrigger
                className="h-7 text-xs border-dashed min-w-[110px] max-w-[140px] bg-transparent"
                data-ocid={`task.select.${index + 1}`}
              >
                <SelectValue placeholder="Move to…" />
              </SelectTrigger>
              <SelectContent>
                {otherCategories.map((cat) => (
                  <SelectItem key={cat} value={cat} className="text-xs">
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>
    </motion.div>
  );
}
