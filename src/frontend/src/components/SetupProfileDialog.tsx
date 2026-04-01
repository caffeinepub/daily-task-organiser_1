import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { useSaveCallerUserProfile } from "../hooks/useQueries";

export function SetupProfileDialog() {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const save = useSaveCallerUserProfile();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    save.mutate({ name: trimmed, mobile, email, company, role });
  };

  return (
    <Dialog open modal>
      <DialogContent
        className="sm:max-w-sm"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        data-ocid="profile.dialog"
      >
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-primary-foreground" />
            </div>
            <DialogTitle className="text-lg">
              Welcome! Let's set up your profile
            </DialogTitle>
          </div>
        </DialogHeader>

        <p className="text-sm text-muted-foreground -mt-1">
          Tell us a bit about yourself to personalise your experience.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="profile-name">Full Name</Label>
            <Input
              id="profile-name"
              placeholder="e.g. Alex Johnson"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              required
              data-ocid="profile.input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="profile-mobile">Mobile Number</Label>
            <Input
              id="profile-mobile"
              placeholder="+91 98765 43210"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              data-ocid="profile.input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="profile-email">Email</Label>
            <Input
              id="profile-email"
              type="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              data-ocid="profile.input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="profile-company">Company</Label>
            <Input
              id="profile-company"
              placeholder="Acme Corp"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              data-ocid="profile.input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="profile-role">Role</Label>
            <Input
              id="profile-role"
              placeholder="e.g. Manager"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              data-ocid="profile.input"
            />
          </div>
          <Button
            type="submit"
            disabled={!name.trim() || save.isPending}
            className="w-full gap-2"
            data-ocid="profile.submit_button"
          >
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {save.isPending ? "Saving…" : "Get Started"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
