import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  BookOpen,
  CalendarDays,
  FolderOpen,
  Loader2,
  LogOut,
  Plus,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AddTaskDialog } from "./components/AddTaskDialog";
import { AuthPage } from "./components/AuthPage";
import { TaskCard } from "./components/TaskCard";
import { useInternetIdentity } from "./hooks/useInternetIdentity";
import {
  DEFAULT_CATEGORIES,
  useAddCustomCategory,
  useDeleteCustomCategory,
  useGetCallerUserProfile,
  useGetCustomCategories,
  useGetTasks,
} from "./hooks/useQueries";

const NAV_TABS = DEFAULT_CATEGORIES;

export default function App() {
  const { identity, clear, isInitializing } = useInternetIdentity();
  const { data: userProfile, isLoading: profileLoading } =
    useGetCallerUserProfile();

  const [activeTab, setActiveTab] = useState("ALL TASKS");
  const [selectedDate, setSelectedDate] = useState("");
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");

  const { data: customCategories = [], isLoading: catLoading } =
    useGetCustomCategories();
  const addCustomCategory = useAddCustomCategory();
  const deleteCustomCategory = useDeleteCustomCategory();

  const allCategories = [...NAV_TABS, ...customCategories];
  const tabsForDisplay = [...NAV_TABS, ...customCategories];

  const { data: tasks = [], isLoading: tasksLoading } = useGetTasks(
    activeTab,
    selectedDate,
  );

  const activeCount = tasks.length;

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newCatName.trim().toUpperCase();
    if (!name) return;
    if (allCategories.includes(name)) {
      toast.error("Category already exists");
      return;
    }
    addCustomCategory.mutate(name, {
      onSuccess: () => {
        setNewCatOpen(false);
        setNewCatName("");
        setActiveTab(name);
      },
    });
  };

  const handleDeleteCategory = (cat: string) => {
    deleteCustomCategory.mutate(cat, {
      onSuccess: () => {
        if (activeTab === cat) setActiveTab("ALL TASKS");
      },
    });
  };

  // --- Auth gates ---
  if (isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const isAnonymous = !identity || identity.getPrincipal().isAnonymous();

  if (isAnonymous || (!profileLoading && userProfile === null)) {
    return (
      <>
        <AuthPage />
        <Toaster position="bottom-right" richColors />
      </>
    );
  }

  if (profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!userProfile) {
    return (
      <>
        <AuthPage />
        <Toaster position="bottom-right" richColors />
      </>
    );
  }

  // --- Authenticated app ---
  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background flex flex-col">
        {/* Header */}
        <header className="bg-card border-b border-border sticky top-0 z-30 shadow-xs">
          <div className="flex items-center gap-3 px-6 h-16">
            <div className="flex items-center gap-2.5 flex-1">
              <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
                <BookOpen className="h-4 w-4 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-base font-bold text-foreground leading-tight">
                  Daily Task Organiser
                </h1>
                <p className="text-xs text-muted-foreground leading-tight">
                  Your Personal Work Diary
                </p>
              </div>
            </div>

            {/* User area */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-full bg-accent flex items-center justify-center">
                  <User className="h-3.5 w-3.5 text-accent-foreground" />
                </div>
                <span className="text-sm font-medium text-foreground hidden sm:block">
                  {userProfile.name}
                </span>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => clear()}
                    className="gap-1.5 text-muted-foreground hover:text-destructive"
                    data-ocid="header.secondary_button"
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="hidden sm:inline">Sign Out</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Sign out</TooltipContent>
              </Tooltip>
            </div>
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <aside className="hidden lg:flex flex-col w-60 bg-card border-r border-border shrink-0 overflow-y-auto">
            <div className="p-4 pt-6">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2 mb-2">
                Categories
              </p>
              <nav className="flex flex-col gap-0.5">
                {tabsForDisplay.map((cat) => {
                  const isDefault = NAV_TABS.includes(cat);
                  return (
                    <div key={cat} className="flex items-center group">
                      <button
                        type="button"
                        onClick={() => setActiveTab(cat)}
                        className={`flex-1 text-left text-sm px-3 py-2 rounded-md transition-colors font-medium ${
                          activeTab === cat
                            ? "bg-accent text-accent-foreground font-semibold"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                        data-ocid="nav.link"
                      >
                        {cat}
                      </button>
                      {!isDefault && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat)}
                          className="opacity-0 group-hover:opacity-100 mr-1 p-1 rounded hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-opacity"
                          data-ocid="nav.delete_button"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </nav>

              {/* Add category button in sidebar */}
              <Dialog open={newCatOpen} onOpenChange={setNewCatOpen}>
                <DialogTrigger asChild>
                  <button
                    type="button"
                    className="mt-2 flex items-center gap-2 text-sm text-muted-foreground hover:text-primary px-3 py-2 rounded-md hover:bg-accent w-full transition-colors"
                    data-ocid="nav.open_modal_button"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Category
                  </button>
                </DialogTrigger>
                <DialogContent data-ocid="nav.modal">
                  <DialogHeader>
                    <DialogTitle>New Category</DialogTitle>
                  </DialogHeader>
                  <form
                    onSubmit={handleAddCategory}
                    className="flex flex-col gap-4 mt-2"
                  >
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="cat-name">Category Name</Label>
                      <Input
                        id="cat-name"
                        placeholder="e.g. IN PROGRESS"
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        autoFocus
                        data-ocid="nav.input"
                      />
                    </div>
                    <DialogFooter>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setNewCatOpen(false)}
                        data-ocid="nav.cancel_button"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={
                          !newCatName.trim() || addCustomCategory.isPending
                        }
                        data-ocid="nav.submit_button"
                      >
                        {addCustomCategory.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Create"
                        )}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="mt-auto p-4 border-t border-border">
              <p className="text-xs text-muted-foreground text-center">
                © {new Date().getFullYear()}.{" "}
                <a
                  href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                >
                  Built with caffeine.ai
                </a>
              </p>
            </div>
          </aside>

          {/* Main content */}
          <main className="flex-1 overflow-y-auto min-w-0">
            {/* Tab bar */}
            <div className="bg-card border-b border-border sticky top-0 z-20">
              <ScrollArea className="w-full" type="scroll">
                <div className="flex items-center gap-0 px-4 min-w-max">
                  {tabsForDisplay.map((cat) => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => setActiveTab(cat)}
                      className={`relative flex items-center gap-1.5 px-4 py-3.5 text-xs font-semibold uppercase tracking-wide transition-colors whitespace-nowrap ${
                        activeTab === cat
                          ? "text-primary border-b-2 border-primary"
                          : "text-muted-foreground hover:text-foreground border-b-2 border-transparent"
                      }`}
                      data-ocid="tasks.tab"
                    >
                      {cat}
                      {activeTab === cat && (
                        <Badge
                          variant="secondary"
                          className="text-[10px] h-4 px-1.5 min-w-[18px] flex items-center justify-center bg-primary/10 text-primary border-0 font-bold"
                        >
                          {tasksLoading ? "\u2026" : activeCount}
                        </Badge>
                      )}
                    </button>
                  ))}
                  {/* + tab for new category */}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => setNewCatOpen(true)}
                        className="flex items-center px-3 py-3.5 text-muted-foreground hover:text-primary transition-colors border-b-2 border-transparent"
                        data-ocid="tasks.open_modal_button"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>Add custom category</TooltipContent>
                  </Tooltip>
                </div>
              </ScrollArea>
            </div>

            {/*
              =====================================================
              FILTER + ACTION BAR — always rendered, never inside
              any conditional block (tasks.length, loading, etc.)
              =====================================================
            */}
            <div className="flex items-center gap-3 px-6 py-3 bg-card border-b border-border flex-wrap sticky top-[57px] z-10">
              <CalendarDays className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-sm font-medium text-muted-foreground shrink-0">
                Filter by Date:
              </span>
              <div className="relative">
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="h-8 text-sm w-auto"
                  data-ocid="tasks.input"
                />
              </div>
              {selectedDate && (
                <>
                  <span className="text-xs text-muted-foreground">
                    Showing tasks for{" "}
                    <span className="font-semibold text-foreground">
                      {selectedDate}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedDate("")}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors"
                    data-ocid="tasks.secondary_button"
                  >
                    <X className="h-3.5 w-3.5" />
                    Clear
                  </button>
                </>
              )}
              {/* Add New Task button — ALWAYS visible */}
              <div className="ml-auto shrink-0">
                <AddTaskDialog
                  allCategories={allCategories}
                  defaultCategory={activeTab}
                />
              </div>
            </div>

            {/* Task grid */}
            <div className="p-6">
              {tasksLoading || catLoading ? (
                <div
                  className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                  data-ocid="tasks.loading_state"
                >
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <Skeleton key={i} className="h-36 rounded-lg" />
                  ))}
                </div>
              ) : tasks.length === 0 ? (
                <div
                  className="flex flex-col items-center justify-center py-20 text-center"
                  data-ocid="tasks.empty_state"
                >
                  <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                    <FolderOpen className="h-7 w-7 text-muted-foreground" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground mb-1">
                    No tasks here yet
                  </h3>
                  <p className="text-sm text-muted-foreground max-w-xs">
                    {selectedDate
                      ? `No tasks found for ${selectedDate} in the ${activeTab} category.`
                      : `Nothing in ${activeTab} yet. Add your first task to get started.`}
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                  {tasks.map((task, idx) => (
                    <TaskCard
                      key={task.id.toString()}
                      task={task}
                      allCategories={allCategories}
                      index={idx}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Footer (mobile only since sidebar has it) */}
            <footer className="lg:hidden px-6 py-4 border-t border-border text-center">
              <p className="text-xs text-muted-foreground">
                © {new Date().getFullYear()}.{" "}
                <a
                  href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                >
                  Built with caffeine.ai
                </a>
              </p>
            </footer>
          </main>
        </div>
      </div>
      <Toaster position="bottom-right" richColors />
    </TooltipProvider>
  );
}
